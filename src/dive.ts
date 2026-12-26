import * as Phaser from 'phaser';
import { INGREDIENTS } from './ingredients';

const WORLD = { width: 3200, height: 2400 };
const SHIP = { x: WORLD.width / 2, y: 80 };
const MAX_OXYGEN = 60;
const SPEED = 260;

export class DiveScene extends Phaser.Scene {
  oxygen = MAX_OXYGEN;
  bag: number[] = INGREDIENTS.map(() => 0);
  private diver!: Phaser.GameObjects.Rectangle;
  private items: { shape: Phaser.GameObjects.Arc; kind: number }[] = [];
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;

  constructor() {
    super('dive');
  }

  create() {
    this.oxygen = MAX_OXYGEN;
    this.bag = INGREDIENTS.map(() => 0);
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height).setBackgroundColor(0x0c2a40);

    // Darker bands show depth.
    for (let i = 1; i < 4; i++) {
      this.add.rectangle(0, (WORLD.height / 4) * i, WORLD.width, WORLD.height / 4, 0x000000, i * 0.18).setOrigin(0);
    }
    this.add.rectangle(SHIP.x, SHIP.y, 180, 60, 0xc7d0d9);

    this.items = Array.from({ length: 60 }, (_, i) => {
      const kind = i % INGREDIENTS.length;
      const x = Phaser.Math.Between(80, WORLD.width - 80);
      const y = Phaser.Math.Between(320, WORLD.height - 80);
      return { kind, shape: this.add.circle(x, y, 10, INGREDIENTS[kind].color) };
    });

    this.diver = this.add.rectangle(SHIP.x, SHIP.y + 90, 26, 36, 0xf2b84b);
    this.cameras.main.startFollow(this.diver, true, 0.12, 0.12);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as typeof this.wasd;
  }

  get atShip() {
    return Phaser.Math.Distance.Between(this.diver.x, this.diver.y, SHIP.x, SHIP.y) < 130;
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000;
    const { cursors, wasd } = this;
    const move = new Phaser.Math.Vector2(
      Number(cursors.right.isDown || wasd.D.isDown) - Number(cursors.left.isDown || wasd.A.isDown),
      Number(cursors.down.isDown || wasd.S.isDown) - Number(cursors.up.isDown || wasd.W.isDown),
    ).normalize();
    this.diver.x = Phaser.Math.Clamp(this.diver.x + move.x * SPEED * dt, 20, WORLD.width - 20);
    this.diver.y = Phaser.Math.Clamp(this.diver.y + move.y * SPEED * dt, 20, WORLD.height - 20);

    this.oxygen = this.atShip ? MAX_OXYGEN : Math.max(0, this.oxygen - dt);

    this.items = this.items.filter(({ shape, kind }) => {
      if (Phaser.Math.Distance.Between(shape.x, shape.y, this.diver.x, this.diver.y) > 30) return true;
      this.bag[kind]++;
      shape.destroy();
      return false;
    });
  }
}
