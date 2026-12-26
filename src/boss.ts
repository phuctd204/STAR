import * as Phaser from 'phaser';
import { animate, type Animated } from './art.ts';
import type { PlanetId } from './game.ts';

type Phase = 'idle' | 'warn' | 'dash' | 'tired';

const DURATION: Record<Phase, number> = { idle: 1800, warn: 700, dash: 700, tired: 1900 };
const DASH_SPEED = 520;
export const BOSS_HEALTH = 3;

/**
 * A guardian that charges, then tires. Only a pulse during the tired window wears it down,
 * so the fight is about dodging and timing rather than damage.
 */
export class Boss {
  health = BOSS_HEALTH;
  private sprite: Phaser.GameObjects.Image;
  private phase: Phase = 'idle';
  private until = 0;
  private heading = new Phaser.Math.Vector2();
  private hitAt = 0;

  constructor(
    scene: Phaser.Scene,
    private planet: PlanetId,
    private home: { x: number; y: number },
  ) {
    this.sprite = scene.add.image(home.x, home.y, `boss-${planet}0`);
  }

  get position() {
    return { x: this.sprite.x, y: this.sprite.y };
  }

  get tired() {
    return this.phase === 'tired';
  }

  /** Whether the player is inside the guardian's territory. */
  engaged(player: { x: number; y: number }) {
    return Phaser.Math.Distance.Between(player.x, player.y, this.home.x, this.home.y) < 700;
  }

  private enter(phase: Phase, time: number) {
    this.phase = phase;
    this.until = time + DURATION[phase];
  }

  /** Moves the guardian. Returns true when it hits the player this frame. */
  update(time: number, dt: number, player: { x: number; y: number }): boolean {
    const { sprite } = this;
    animate(sprite, `boss-${this.planet}` as Animated, time);
    const engaged = this.engaged(player);
    if (time >= this.until) {
      if (this.phase === 'idle' && engaged) this.enter('warn', time);
      else if (this.phase === 'warn') {
        this.heading.set(player.x - sprite.x, player.y - sprite.y).normalize();
        this.enter('dash', time);
      } else if (this.phase === 'dash') this.enter('tired', time);
      else this.enter('idle', time);
    }

    if (this.phase === 'dash') {
      sprite.x += this.heading.x * DASH_SPEED * dt;
      sprite.y += this.heading.y * DASH_SPEED * dt;
    } else if (this.phase === 'idle') {
      // Drift toward the player while inside the territory, otherwise back home.
      const target = engaged ? player : this.home;
      const step = new Phaser.Math.Vector2(target.x - sprite.x, target.y - 60 - sprite.y);
      if (step.length() > 180 || !engaged) {
        step.limit(110 * dt);
        sprite.x += step.x;
        sprite.y += step.y;
      }
    }
    if (this.phase !== 'dash') sprite.setFlipX(player.x < sprite.x);

    if (this.phase === 'warn') sprite.setTint(0xff7b7b);
    else if (this.phase === 'tired') sprite.setTint(0x8fa8c8);
    else sprite.clearTint();

    const touching = Phaser.Math.Distance.Between(sprite.x, sprite.y, player.x, player.y) < 72;
    if (touching && this.phase !== 'tired' && time > this.hitAt) {
      this.hitAt = time + 1600;
      return true;
    }
    return false;
  }

  /** Applies a pulse fired at the given point. */
  pulse(at: { x: number; y: number }, time: number): 'miss' | 'resisted' | 'hurt' | 'down' {
    if (Phaser.Math.Distance.Between(at.x, at.y, this.sprite.x, this.sprite.y) > 340) return 'miss';
    if (this.phase !== 'tired') return 'resisted';
    this.health--;
    if (this.health <= 0) {
      this.sprite.destroy();
      return 'down';
    }
    this.enter('idle', time);
    return 'hurt';
  }
}
