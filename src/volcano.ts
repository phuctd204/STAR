import * as Phaser from 'phaser';

const CYCLE = 4200;
const ERUPTION = 1300;
const HEIGHT = 230;

/** Heat, steam vents and fire geysers of the volcanic planet. */
export class Volcano {
  heat = 0;
  private geysers: { x: number; offset: number; flame: Phaser.GameObjects.Rectangle; hitAt: number }[] = [];
  private vents: number[] = [];

  constructor(
    scene: Phaser.Scene,
    private floor: number,
    grounds: { x: number; w: number }[],
  ) {
    // Skip the landing ground; alternate geysers and cooling vents after it.
    grounds.slice(1).forEach((ground, i) => {
      const x = ground.x + ground.w / 2;
      if (i % 3 === 2) {
        this.vents.push(x);
        scene.add.ellipse(x, floor, 120, 22, 0x9fd8ff, 0.9);
        scene.add.ellipse(x, floor - 26, 70, 46, 0xcdeeff, 0.3);
      } else {
        scene.add.ellipse(x, floor, 54, 14, 0x1c0f0c);
        const flame = scene.add.rectangle(x, floor, 34, HEIGHT, 0xff8a3d, 0.85).setOrigin(0.5, 1).setVisible(false);
        this.geysers.push({ x, offset: i * 900, flame, hitAt: 0 });
      }
    });
  }

  /** Returns the damage taken this frame and whether to announce it. */
  update(time: number, dt: number, player: { x: number; y: number }, atShip: boolean) {
    const cooling = atShip || this.vents.some((x) => Math.abs(player.x - x) < 70 && player.y > this.floor - 120);
    this.heat = Phaser.Math.Clamp(this.heat + (cooling ? -45 : 2.6) * dt, 0, 100);
    let damage = this.heat >= 100 ? 6 * dt : 0;
    let burned = false;
    for (const geyser of this.geysers) {
      const phase = (time + geyser.offset) % CYCLE;
      const erupting = phase < ERUPTION;
      const warming = phase > CYCLE - 800;
      geyser.flame.setVisible(erupting || warming);
      geyser.flame.scaleY = erupting ? 1 : 0.04;
      const hit = erupting && Math.abs(player.x - geyser.x) < 28 && player.y > this.floor - HEIGHT;
      if (hit && time > geyser.hitAt) {
        geyser.hitAt = time + ERUPTION;
        damage += 18;
        burned = true;
      }
    }
    return { damage, burned };
  }
}
