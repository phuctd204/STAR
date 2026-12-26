import * as Phaser from 'phaser';
import { INGREDIENTS, PLANETS, capacity, isUnlocked, maxFuel, type PlanetId } from './game.ts';
import { makeTextures } from './textures.ts';
import { TripScene, type Start } from './trip.ts';

const WORLD = { width: 4200, height: 3200 };
export const STATION = { x: 2100, y: 1600 };
export const PLANET_SPOTS: Record<PlanetId, { x: number; y: number }> = {
  ocean: { x: 3050, y: 1250 },
  wind: { x: 850, y: 850 },
  night: { x: 1500, y: 2750 },
  ember: { x: 650, y: 2850 },
};
const ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];

export class SpaceScene extends TripScene {
  private ship!: Phaser.GameObjects.Image;
  private velocity = new Phaser.Math.Vector2();
  private meteors: { sprite: Phaser.GameObjects.Image; vx: number; vy: number }[] = [];
  private wrecks: { sprite: Phaser.GameObjects.Image; id: number }[] = [];
  private from?: PlanetId;
  private safeUntil = 0;

  constructor() {
    super('space');
  }

  init(data: Start) {
    super.init(data);
    this.from = data.planet;
  }

  create() {
    makeTextures(this);
    this.fitZoom();
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height).setBackgroundColor(0x05070f);
    const random = new Phaser.Math.RandomDataGenerator(['star-space']);
    for (let i = 0; i < 600; i++) {
      this.add.image(random.between(0, WORLD.width), random.between(0, WORLD.height), 'star').setAlpha(random.realInRange(0.2, 0.9));
    }
    this.add.image(STATION.x, STATION.y, 'station');
    this.add.text(STATION.x, STATION.y + 150, 'Trạm STAR', { fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: '#e6edf3' }).setOrigin(0.5);
    for (const planet of PLANETS) {
      const { x, y } = PLANET_SPOTS[planet.id];
      const open = isUnlocked(this.context.state, planet.id);
      this.add.image(x, y, `planet-${planet.id}`).setAlpha(open ? 1 : 0.35);
      this.add.text(x, y + 185, open ? planet.name : `${planet.name} (chưa mở)`, { fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: '#e6edf3' }).setOrigin(0.5);
    }

    this.meteors = Array.from({ length: 34 }, () => {
      let x = 0;
      let y = 0;
      do {
        x = random.between(0, WORLD.width);
        y = random.between(0, WORLD.height);
      } while (Phaser.Math.Distance.Between(x, y, STATION.x, STATION.y) < 500);
      const sprite = this.add.image(x, y, 'meteor').setScale(random.realInRange(0.6, 1.3));
      return { sprite, vx: random.between(-60, 60), vy: random.between(-60, 60) };
    });
    this.wrecks = [
      [3600, 2500],
      [400, 2300],
      [2400, 300],
      [1200, 1700],
    ]
      .map(([x, y], id) => ({ x, y, id }))
      .filter(({ id }) => !this.context.state.salvaged.includes(id))
      .map(({ x, y, id }) => ({ sprite: this.add.image(x, y, 'wreck'), id }));

    const start = this.from ? PLANET_SPOTS[this.from] : STATION;
    this.ship = this.add.image(start.x, start.y + 40, 'shuttle').setRotation(-Math.PI / 2);
    this.velocity.set(0, 0);
    this.cameras.main.startFollow(this.ship, true, 0.1, 0.1);
    this.makeKeys();
  }

  private nearPlanet() {
    return PLANETS.find((p) => Phaser.Math.Distance.Between(this.ship.x, this.ship.y, PLANET_SPOTS[p.id].x, PLANET_SPOTS[p.id].y) < 210);
  }

  private nearStation() {
    return Phaser.Math.Distance.Between(this.ship.x, this.ship.y, STATION.x, STATION.y) < 170;
  }

  press(code: string) {
    if (code !== 'KeyE') return;
    if (this.nearStation()) return this.context.dock();
    const planet = this.nearPlanet();
    if (!planet) return;
    if (isUnlocked(this.context.state, planet.id)) this.context.land(planet.id);
    else this.warn(`${planet.name} chưa mở. Phục vụ đủ ${planet.unlockAt} khách để biết đường đáp.`);
  }

  status() {
    const { state, trip } = this.context;
    const bearing = (name: string, x: number, y: number) => {
      const angle = Phaser.Math.Angle.Between(this.ship.x, this.ship.y, x, y);
      const arrow = ARROWS[(Math.round(angle / (Math.PI / 4)) + 8) % 8];
      return `${arrow} ${name} ${Math.round(Phaser.Math.Distance.Between(this.ship.x, this.ship.y, x, y) / 10)}`;
    };
    return [
      `Nhiên liệu: ${Math.ceil(state.fuel)}/${maxFuel(state)}`,
      `Khoang: ${trip.cargo.length}/${capacity(state)}`,
      bearing('Trạm', STATION.x, STATION.y),
      ...PLANETS.filter((p) => isUnlocked(state, p.id)).map((p) => bearing(p.name, PLANET_SPOTS[p.id].x, PLANET_SPOTS[p.id].y)),
    ].join('\n');
  }

  hint() {
    if (this.warning) return this.warning;
    if (this.nearStation()) return 'E: cập bến trạm';
    const planet = this.nearPlanet();
    if (planet) return `E: đáp xuống ${planet.name}. ${planet.rule}`;
    return 'WASD để lái. Bay gần xác tàu để thu hồi';
  }

  update(time: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000;
    const { state } = this.context;
    const { x, y } = this.axis();
    if (x || y) {
      const thrust = new Phaser.Math.Vector2(x, y).normalize().scale(620 * dt);
      this.velocity.add(thrust);
      this.ship.setRotation(thrust.angle());
      state.fuel = Math.max(0, state.fuel - 3.5 * dt);
    }
    this.velocity.scale(Math.pow(0.45, dt)).limit(420);
    this.ship.x = Phaser.Math.Clamp(this.ship.x + this.velocity.x * dt, 30, WORLD.width - 30);
    this.ship.y = Phaser.Math.Clamp(this.ship.y + this.velocity.y * dt, 30, WORLD.height - 30);

    for (const meteor of this.meteors) {
      const { sprite } = meteor;
      sprite.x = Phaser.Math.Wrap(sprite.x + meteor.vx * dt, 0, WORLD.width);
      sprite.y = Phaser.Math.Wrap(sprite.y + meteor.vy * dt, 0, WORLD.height);
      sprite.rotation += dt * 0.4;
      if (time > this.safeUntil && Phaser.Math.Distance.Between(sprite.x, sprite.y, this.ship.x, this.ship.y) < 30 * sprite.scale + 18) {
        state.fuel = Math.max(0, state.fuel - 10);
        this.safeUntil = time + 1500;
        this.velocity.set(this.ship.x - sprite.x, this.ship.y - sprite.y).setLength(300);
        this.cameras.main.shake(200, 0.01);
        this.context.sound('hurt');
        this.warn('Đụng thiên thạch, rò 10 nhiên liệu', time);
      }
    }

    this.wrecks = this.wrecks.filter(({ sprite, id }) => {
      if (Phaser.Math.Distance.Between(sprite.x, sprite.y, this.ship.x, this.ship.y) > 50) return true;
      this.salvage(id, time);
      sprite.destroy();
      return false;
    });

    this.fadeWarning(time);
    if (state.fuel <= 0) this.context.fail('Cạn nhiên liệu, trạm phải kéo tàu về');
  }

  private salvage(id: number, time: number) {
    const { state, trip } = this.context;
    state.salvaged.push(id);
    state.money += 12;
    state.fuel = Math.min(maxFuel(state), state.fuel + 15);
    let found = '';
    const open = INGREDIENTS.map((_, i) => i).filter((i) => !INGREDIENTS[i].rare && isUnlocked(state, INGREDIENTS[i].planet));
    if (trip.cargo.length < capacity(state)) {
      const kind = Phaser.Math.RND.pick(open);
      trip.cargo.push(kind);
      found = `, 1 ${INGREDIENTS[kind].name}`;
    }
    this.context.save();
    this.context.sound('coin');
    this.warn(`Thu hồi xác tàu: 12 xu, 15 nhiên liệu${found}`, time);
  }
}
