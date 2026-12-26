import * as Phaser from 'phaser';
import type { PlanetId, State } from './game.ts';
import type { Sound } from './audio.ts';
import type { Hud } from './hud.ts';

/** What the player is carrying between undocking and docking. */
export interface Trip {
  cargo: number[];
  health: number;
}

export interface TripContext {
  state: State;
  trip: Trip;
  land(planet: PlanetId): void;
  leave(planet: PlanetId): void;
  dock(): void;
  /** The trip ended badly: part of the cargo is lost. */
  fail(reason: string): void;
  save(): void;
  sound(name: Sound): void;
}

export interface Start {
  context: TripContext;
  planet?: PlanetId;
}

/** A 2D scene the player is controlling. */
export abstract class TripScene extends Phaser.Scene {
  protected context!: TripContext;
  protected warning = '';
  private warningUntil = 0;
  private keys!: Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'SPACE', Phaser.Input.Keyboard.Key>;

  init(data: Start) {
    this.context = data.context;
    this.warning = '';
    this.warningUntil = 0;
  }

  /** Zooms out on small screens so enough of the map stays visible. */
  protected fitZoom() {
    this.cameras.main.setZoom(Phaser.Math.Clamp(this.scale.height / 700, 0.55, 1));
  }

  protected makeKeys() {
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE') as typeof this.keys;
    this.input.keyboard!.resetKeys();
  }

  /** Movement keys as -1, 0 or 1 on each axis. */
  protected axis() {
    const { keys } = this;
    return {
      x: Number(keys.D.isDown || keys.RIGHT.isDown) - Number(keys.A.isDown || keys.LEFT.isDown),
      y: Number(keys.S.isDown || keys.DOWN.isDown) - Number(keys.W.isDown || keys.UP.isDown),
      jump: keys.W.isDown || keys.UP.isDown || keys.SPACE.isDown,
    };
  }

  protected warn(text: string, time = this.time.now) {
    this.warning = text;
    this.warningUntil = time + 1800;
  }

  protected fadeWarning(time: number) {
    if (time > this.warningUntil) this.warning = '';
  }

  abstract status(): Hud;
  abstract hint(): string;
  abstract press(code: string): void;
}
