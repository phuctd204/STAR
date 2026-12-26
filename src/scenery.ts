import * as Phaser from 'phaser';
import type { PlanetId } from './game.ts';

interface Mote {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  sway: number;
}

const MOTES: Record<PlanetId, { color: number; vx: number; vy: number; alpha: number; scale: number }> = {
  ocean: { color: 0xbfe6f5, vx: 0, vy: -34, alpha: 0.35, scale: 1 },
  wind: { color: 0xf6ead0, vx: 60, vy: 8, alpha: 0.6, scale: 0.8 },
  night: { color: 0xc9ffb0, vx: 4, vy: -6, alpha: 0.8, scale: 0.6 },
  ember: { color: 0xffa04a, vx: 8, vy: -55, alpha: 0.8, scale: 0.8 },
};

/** Background shapes and drifting particles. Purely decorative: nothing here affects play. */
export class Scenery {
  private motes: Mote[] = [];
  private fish: { image: Phaser.GameObjects.Image; speed: number }[] = [];

  constructor(
    private scene: Phaser.Scene,
    private planet: PlanetId,
    private width: number,
    private height: number,
  ) {}

  /** Call before the terrain so these sit behind it. */
  background(random: Phaser.Math.RandomDataGenerator) {
    const { scene, width, height, planet } = this;
    if (planet === 'ocean') {
      const g = scene.add.graphics();
      for (let x = 40; x < width; x += random.between(50, 140)) {
        const tall = random.between(50, 170);
        g.lineStyle(7, random.pick([0x1f5a4a, 0x2b6b52, 0x3b4f6b]), 0.9);
        g.lineBetween(x, height - 40, x + random.between(-24, 24), height - 40 - tall);
      }
      for (let i = 0; i < 46; i++) {
        const image = scene.add.image(random.between(0, width), random.between(250, height - 200), 'fish');
        image.setAlpha(0.45).setScale(random.realInRange(0.5, 1.2)).setTint(random.pick([0x9fd0e8, 0xf2c48a, 0xb9e3b0]));
        const speed = random.pick([-1, 1]) * random.between(25, 70);
        this.fish.push({ image: image.setFlipX(speed < 0), speed });
      }
      return;
    }
    // Two layers of hills that move slower than the ground.
    const colors = { wind: [0x8f8f9e, 0xa98b6c], night: [0x151228, 0x1e1a36], ember: [0x3d141a, 0x572019] }[planet];
    colors.forEach((color, layer) => {
      const g = scene.add.graphics().setScrollFactor(0.25 + layer * 0.25, 1);
      g.fillStyle(color);
      for (let x = -200; x < width; x += random.between(180, 340)) {
        const half = random.between(160, 320);
        const peak = random.between(160, 420) - layer * 80;
        g.fillTriangle(x - half, height - 150, x, height - 200 - peak, x + half, height - 150);
      }
    });
    if (planet === 'night') {
      for (let i = 0; i < 160; i++) {
        scene.add.image(random.between(0, width), random.between(0, height - 500), 'star').setScrollFactor(0.15, 1).setAlpha(0.6);
      }
    }
  }

  /** Call after the terrain so particles float in front of it. */
  foreground() {
    const style = MOTES[this.planet];
    const view = this.scene.scale;
    this.motes = Array.from({ length: 60 }, () => {
      const image = this.scene.add.image(Phaser.Math.Between(0, view.width), Phaser.Math.Between(0, view.height), 'mote');
      image.setTint(style.color).setAlpha(style.alpha).setScale(style.scale * Phaser.Math.FloatBetween(0.4, 1.3));
      return { image, vx: style.vx, vy: style.vy, sway: Phaser.Math.FloatBetween(0, 6) };
    });
  }

  update(time: number, dt: number) {
    const view = this.scene.cameras.main.worldView;
    for (const mote of this.motes) {
      const { image } = mote;
      image.x += (mote.vx + Math.sin(time / 600 + mote.sway) * 14) * dt;
      image.y += mote.vy * dt;
      // Wrap around the camera so a few particles cover the whole map.
      if (view.width) {
        image.x = view.x + Phaser.Math.Wrap(image.x - view.x, 0, view.width);
        image.y = view.y + Phaser.Math.Wrap(image.y - view.y, 0, view.height);
      }
    }
    for (const { image, speed } of this.fish) {
      image.x = Phaser.Math.Wrap(image.x + speed * dt, 0, this.width);
      image.y += Math.sin(time / 500 + image.x / 90) * 8 * dt;
    }
  }
}
