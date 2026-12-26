import * as Phaser from 'phaser';
import { INGREDIENTS } from './game.ts';

const WORLD = { width: 3200, height: 2400 };
const SHIP = { x: WORLD.width / 2, y: 90 };
const SPEED = 260;
const DIVER_RADIUS = 18;
const SEABED = WORLD.height - 40;

/** Depth band of each ingredient, in the order of INGREDIENTS. */
const BANDS: [number, number][] = [
  [300, 1000],
  [1400, 2100],
  [1000, 1700],
  [1700, 2300],
  [500, 1300],
];
const CAVES = [
  { x: 650, y: 1500, opening: -Math.PI / 2, kind: 3 },
  { x: 2500, y: 1950, opening: Math.PI, kind: 1 },
];

interface Rock {
  x: number;
  y: number;
  r: number;
}

interface Hunter {
  sprite: Phaser.GameObjects.Image;
  home: Phaser.Math.Vector2;
  restUntil: number;
}

export class DiveScene extends Phaser.Scene {
  maxOxygen = 60;
  capacity = 8;
  oxygen = 60;
  /** Ingredient indexes in pickup order. */
  bag: number[] = [];
  warning = '';
  private warningUntil = 0;
  private diver!: Phaser.GameObjects.Image;
  private items: { sprite: Phaser.GameObjects.Image; kind: number; readyAt: number }[] = [];
  private rocks: Rock[] = [];
  private hunters: Hunter[] = [];
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;

  constructor() {
    super('dive');
  }

  get depth() {
    return Math.max(0, Math.round((this.diver.y - SHIP.y) / 10));
  }

  get atShip() {
    return Phaser.Math.Distance.Between(this.diver.x, this.diver.y, SHIP.x, SHIP.y) < 140;
  }

  create() {
    this.oxygen = this.maxOxygen;
    this.bag = [];
    this.warning = '';
    this.makeTextures();
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height).setBackgroundColor(0x1a4a68);

    const water = this.add.graphics();
    water.fillGradientStyle(0x1f5878, 0x1f5878, 0x050d18, 0x050d18, 1);
    water.fillRect(0, 0, WORLD.width, WORLD.height);

    // A fixed seed keeps the map the same on every dive.
    const random = new Phaser.Math.RandomDataGenerator(['star-ocean']);
    this.buildTerrain(random);
    this.scatterItems(random);
    this.add.image(SHIP.x, SHIP.y, 'ship');

    this.hunters = [
      [1000, 1850],
      [2100, 1600],
      [1700, 2150],
    ].map(([x, y]) => ({ sprite: this.add.image(x, y, 'hunter'), home: new Phaser.Math.Vector2(x, y), restUntil: 0 }));

    this.diver = this.add.image(SHIP.x, SHIP.y + 100, 'diver');
    this.cameras.main.startFollow(this.diver, true, 0.12, 0.12);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as typeof this.wasd;
  }

  /** Puts the last picked item back in the water. */
  drop() {
    const kind = this.bag.pop();
    if (kind === undefined) return;
    this.addItem(kind, this.diver.x, this.diver.y, this.time.now + 2000);
  }

  private makeTextures() {
    if (this.textures.exists('diver')) return;
    const draw = (key: string, width: number, height: number, paint: (g: Phaser.GameObjects.Graphics) => void) => {
      const g = this.make.graphics({}, false);
      paint(g);
      g.generateTexture(key, width, height);
      g.destroy();
    };

    // All creatures face right.
    draw('diver', 52, 36, (g) => {
      g.fillStyle(0x6b7785).fillRoundedRect(12, 4, 20, 10, 4);
      g.fillStyle(0x2f3b48).fillTriangle(0, 12, 12, 20, 0, 30);
      g.fillStyle(0xf2b84b).fillRoundedRect(9, 12, 28, 15, 7);
      g.fillStyle(0xdfe6ee).fillCircle(39, 17, 11);
      g.fillStyle(0x1b3a52).fillCircle(42, 17, 6);
    });
    draw('hunter', 120, 60, (g) => {
      g.fillStyle(0x5b3b52).fillTriangle(0, 8, 34, 30, 0, 52);
      g.fillEllipse(66, 30, 84, 42);
      g.fillStyle(0x3d2637).fillTriangle(50, 12, 72, 0, 80, 12);
      g.fillStyle(0xf2e9d8);
      for (let x = 86; x < 106; x += 7) g.fillTriangle(x, 36, x + 3, 46, x + 6, 36);
      g.fillStyle(0xffd25e).fillCircle(90, 22, 6);
      g.fillStyle(0x14080f).fillCircle(92, 22, 3);
    });
    draw('ship', 220, 90, (g) => {
      g.fillStyle(0x8d99a6).fillRoundedRect(10, 16, 200, 52, 26);
      g.fillStyle(0x6b7785).fillRect(92, 68, 36, 20);
      g.fillStyle(0xbfe0ee);
      for (const x of [62, 110, 158]) g.fillCircle(x, 42, 11);
    });

    const [weed, mushroom, salt, iron, bubble] = INGREDIENTS.map((item) => item.color);
    draw('item0', 32, 32, (g) => {
      g.lineStyle(4, weed).lineBetween(16, 30, 10, 6).lineBetween(16, 30, 22, 8).lineBetween(16, 30, 16, 14);
      g.fillStyle(weed).fillCircle(10, 6, 4).fillCircle(22, 8, 4).fillCircle(16, 13, 3);
    });
    draw('item1', 32, 32, (g) => {
      g.fillStyle(0xe9dcc6).fillRect(13, 15, 6, 14);
      g.fillStyle(mushroom).slice(16, 17, 14, Math.PI, 0).fillPath();
    });
    draw('item2', 32, 32, (g) => {
      g.fillStyle(salt).fillTriangle(16, 2, 9, 28, 23, 28);
      g.fillTriangle(6, 12, 2, 28, 12, 28).fillTriangle(26, 10, 19, 28, 30, 28);
    });
    draw('item3', 32, 32, (g) => {
      g.lineStyle(5, iron).lineBetween(8, 30, 14, 4).lineBetween(16, 30, 24, 6).lineBetween(22, 30, 28, 18);
    });
    draw('item4', 32, 32, (g) => {
      g.fillStyle(bubble).fillCircle(12, 20, 10).fillCircle(22, 10, 7);
      g.fillStyle(0xffffff, 0.7).fillCircle(9, 16, 3).fillCircle(20, 8, 2);
    });
  }

  private buildTerrain(random: Phaser.Math.RandomDataGenerator) {
    this.rocks = [];
    for (const cave of CAVES) {
      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2;
        if (Math.abs(Phaser.Math.Angle.Wrap(angle - cave.opening)) < 0.55) continue;
        this.rocks.push({ x: cave.x + Math.cos(angle) * 210, y: cave.y + Math.sin(angle) * 210, r: 46 });
      }
    }
    while (this.rocks.length < 80) {
      const rock = { x: random.between(60, WORLD.width - 60), y: random.between(450, WORLD.height - 60), r: random.between(30, 85) };
      if (CAVES.every((c) => Phaser.Math.Distance.Between(c.x, c.y, rock.x, rock.y) > 340)) this.rocks.push(rock);
    }

    const g = this.add.graphics();
    for (const { x, y, r } of this.rocks) {
      g.fillStyle(0x2b3842).fillCircle(x, y, r);
      g.fillStyle(0x394955).fillCircle(x - r * 0.18, y - r * 0.2, r * 0.66);
    }
    g.fillStyle(0x241f1b);
    g.fillRect(0, SEABED, WORLD.width, WORLD.height - SEABED);
  }

  private scatterItems(random: Phaser.Math.RandomDataGenerator) {
    this.items = [];
    BANDS.forEach(([top, bottom], kind) => {
      for (let placed = 0; placed < 10; ) {
        const x = random.between(80, WORLD.width - 80);
        const y = random.between(top, bottom);
        if (this.rocks.some((r) => Phaser.Math.Distance.Between(r.x, r.y, x, y) < r.r + 24)) continue;
        this.addItem(kind, x, y, 0);
        placed++;
      }
    });
    for (const cave of CAVES) {
      for (const dx of [-60, 0, 60]) this.addItem(cave.kind, cave.x + dx, cave.y + 40, 0);
    }
  }

  private addItem(kind: number, x: number, y: number, readyAt: number) {
    this.items.push({ kind, readyAt, sprite: this.add.image(x, y, `item${kind}`) });
  }

  /** Keeps a moving body out of rocks and inside the map. */
  private collide(body: { x: number; y: number }, radius: number) {
    for (const rock of this.rocks) {
      const dx = body.x - rock.x;
      const dy = body.y - rock.y;
      const distance = Math.hypot(dx, dy) || 1;
      const overlap = rock.r + radius - distance;
      if (overlap <= 0) continue;
      body.x += (dx / distance) * overlap;
      body.y += (dy / distance) * overlap;
    }
    body.x = Phaser.Math.Clamp(body.x, radius, WORLD.width - radius);
    body.y = Phaser.Math.Clamp(body.y, radius, SEABED - radius);
  }

  update(time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000;
    const { cursors, wasd, diver } = this;
    const move = new Phaser.Math.Vector2(
      Number(cursors.right.isDown || wasd.D.isDown) - Number(cursors.left.isDown || wasd.A.isDown),
      Number(cursors.down.isDown || wasd.S.isDown) - Number(cursors.up.isDown || wasd.W.isDown),
    ).normalize();
    diver.x += move.x * SPEED * dt;
    diver.y += move.y * SPEED * dt;
    if (move.x) diver.setFlipX(move.x < 0);
    this.collide(diver, DIVER_RADIUS);

    // Air runs out faster the deeper you are: up to 2.5 times at the bottom.
    const drain = 1 + (diver.y / WORLD.height) * 1.5;
    this.oxygen = this.atShip ? this.maxOxygen : Math.max(0, this.oxygen - drain * dt);

    for (const hunter of this.hunters) this.hunt(hunter, time, dt);

    this.items = this.items.filter(({ sprite, kind, readyAt }) => {
      if (time < readyAt || Phaser.Math.Distance.Between(sprite.x, sprite.y, diver.x, diver.y) > 34) return true;
      if (this.bag.length >= this.capacity) {
        this.warn('Túi đầy, bấm Q để bỏ món vừa nhặt', time);
        return true;
      }
      this.bag.push(kind);
      sprite.destroy();
      return false;
    });

    if (time > this.warningUntil) this.warning = '';
  }

  private warn(text: string, time: number) {
    this.warning = text;
    this.warningUntil = time + 1500;
  }

  private hunt(hunter: Hunter, time: number, dt: number) {
    const { sprite, home } = hunter;
    const toDiver = Phaser.Math.Distance.Between(sprite.x, sprite.y, this.diver.x, this.diver.y);
    const leashed = Phaser.Math.Distance.Between(sprite.x, sprite.y, home.x, home.y) < 600;
    const chasing = time > hunter.restUntil && toDiver < 320 && leashed;
    const target = chasing
      ? this.diver
      : { x: home.x + Math.sin(time / 1800) * 220, y: home.y + Math.sin(time / 900) * 40 };
    const step = new Phaser.Math.Vector2(target.x - sprite.x, target.y - sprite.y);
    if (step.length() > 4) {
      step.normalize().scale((chasing ? 190 : 90) * dt);
      sprite.x += step.x;
      sprite.y += step.y;
      sprite.setFlipX(step.x < 0);
      this.collide(sprite, 26);
    }
    if (time > hunter.restUntil && toDiver < 46) {
      this.oxygen = Math.max(0, this.oxygen - 12);
      hunter.restUntil = time + 3000;
      this.cameras.main.shake(200, 0.008);
      this.warn('Bị cắn, mất 12 dưỡng khí', time);
    }
  }
}
