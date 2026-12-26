// The 2D half of the game. Loaded on demand so the station appears sooner.
import * as Phaser from 'phaser';
import type { PlanetId } from './game.ts';
import { PlanetScene } from './planet.ts';
import { SpaceScene } from './space.ts';
import type { Start, TripContext, TripScene } from './trip.ts';

export class Trips {
  private game = new Phaser.Game({
    parent: 'trip',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  });
  private booted = false;
  private pending: (() => void) | null = null;
  private current: 'space' | 'planet' = 'space';
  private running = false;
  private paused = false;

  constructor(private context: TripContext) {
    this.game.events.once(Phaser.Core.Events.READY, () => {
      this.game.scene.add('space', SpaceScene);
      this.game.scene.add('planet', PlanetScene);
      this.booted = true;
      if (this.pending) this.pending();
      else this.game.loop.sleep();
    });
  }

  show(key: 'space' | 'planet', planet?: PlanetId) {
    this.running = true;
    const start = () => {
      this.game.loop.wake();
      this.paused = false;
      this.game.scene.stop('space');
      this.game.scene.stop('planet');
      this.current = key;
      this.game.scene.start(key, { context: this.context, planet } satisfies Start);
    };
    if (this.booted) start();
    else this.pending = start;
  }

  stop() {
    this.running = false;
    this.pending = null;
    if (!this.booted) return;
    this.game.scene.stop('space');
    this.game.scene.stop('planet');
    // Phaser applies the stop on its next step, so sleep only after that.
    window.setTimeout(() => {
      if (!this.running) this.game.loop.sleep();
    }, 100);
  }

  /** Freezes the 2D world while a panel is open. */
  setPaused(paused: boolean) {
    if (!this.booted || !this.running || paused === this.paused) return;
    this.paused = paused;
    if (paused) this.game.loop.sleep();
    else this.game.loop.wake();
  }

  /** The scene in play, once Phaser has started it. */
  active(): TripScene | null {
    if (!this.booted || !this.running || !this.game.scene.isActive(this.current)) return null;
    return this.game.scene.getScene(this.current) as TripScene;
  }
}
