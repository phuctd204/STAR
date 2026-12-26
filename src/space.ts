import * as Phaser from 'phaser';
import { INGREDIENTS, PLANETS, SHIP_MODULES, canReach, capacity, maxFuel, type PlanetId } from './game.ts';
import { tally, type Hud } from './hud.ts';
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
/** How far from a distant planet its hazard reaches. */
const HAZARD_RADIUS = 520;

export class SpaceScene extends TripScene {
  private ship!: Phaser.GameObjects.Image;
  private velocity = new Phaser.Math.Vector2();
  private meteors: { sprite: Phaser.GameObjects.Image; vx: number; vy: number }[] = [];
  private wrecks: { sprite: Phaser.GameObjects.Image; id: number }[] = [];
  private from?: PlanetId;
  private safeUntil = 0;
  private belts: Phaser.GameObjects.Container[] = [];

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
      this.add.image(x, y, `planet-${planet.id}`);
      this.add.text(x, y + 185, planet.name, { fontFamily: '"Baloo 2", system-ui, sans-serif', fontSize: '20px', color: '#fff6e0' }).setOrigin(0.5);
    }
    this.belts = PLANETS.filter((p) => !canReach(this.context.state, p.id)).map((p) => this.hazard(p.id));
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

  /** Draws what stands between the ship and a planet it is not yet fitted for. */
  private hazard(planet: PlanetId) {
    const { x, y } = PLANET_SPOTS[planet];
    const ring = this.add.container(x, y);
    if (planet === 'wind') {
      for (let i = 0; i < 90; i++) {
        const angle = (i / 90) * Math.PI * 2;
        const radius = HAZARD_RADIUS - 60 + ((i * 37) % 70);
        ring.add(this.add.image(Math.cos(angle) * radius, Math.sin(angle) * radius, 'meteor').setScale(0.35 + ((i * 13) % 10) / 20).setRotation(i));
      }
    } else if (planet === 'night') {
      for (let i = 0; i < 46; i++) {
        const angle = (i / 46) * Math.PI * 2;
        const radius = HAZARD_RADIUS - 90 + ((i * 53) % 80);
        ring.add(this.add.circle(Math.cos(angle) * radius, Math.sin(angle) * radius, 70 + ((i * 29) % 40), 0x6a4a9a, 0.22));
      }
    } else {
      for (let i = 0; i < 4; i++) ring.add(this.add.circle(0, 0, HAZARD_RADIUS - i * 28).setStrokeStyle(16, i % 2 ? 0xffb03a : 0xe8561f, 0.4 - i * 0.07));
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2;
        ring.add(this.add.circle(Math.cos(angle) * HAZARD_RADIUS, Math.sin(angle) * HAZARD_RADIUS, 8 + (i % 4) * 4, 0xffc04a, 0.8));
      }
    }
    return ring;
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
    if (canReach(this.context.state, planet.id)) this.context.land(planet.id);
  }

  status(): Hud {
    const { state, trip } = this.context;
    const bearing = (name: string, color: number, x: number, y: number, blocked: boolean) => ({
      name,
      color,
      blocked,
      // Rounded so the read-out is not rebuilt on every frame.
      angle: Math.round(Phaser.Math.Angle.Between(this.ship.x, this.ship.y, x, y) * 10) / 10,
      distance: Math.round(Phaser.Math.Distance.Between(this.ship.x, this.ship.y, x, y) / 10),
    });
    return {
      chips: [
        { icon: 'fuel', label: 'Nhiên liệu', value: `${Math.ceil(state.fuel)}`, fill: state.fuel / maxFuel(state), tone: 'power' },
        { icon: 'bag', label: 'Túi mẫu', value: `${trip.cargo.length}/${capacity(state)}` },
        { icon: 'coin', label: 'Xu', value: `${state.money}`, tone: 'coin' },
      ],
      items: tally(trip.cargo),
      bearings: [
        bearing('Trạm', 0xe6edf3, STATION.x, STATION.y, false),
        ...PLANETS.map((p) => bearing(p.name, p.color, PLANET_SPOTS[p.id].x, PLANET_SPOTS[p.id].y, !canReach(state, p.id))),
      ],
    };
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

    for (const belt of this.belts) belt.rotation += dt * 0.05;
    // Without the right module the hazard throws the ship back out.
    PLANETS.forEach((planet, i) => {
      if (canReach(state, planet.id)) return;
      const { x, y } = PLANET_SPOTS[planet.id];
      const away = new Phaser.Math.Vector2(this.ship.x - x, this.ship.y - y);
      if (away.length() >= HAZARD_RADIUS) return;
      this.velocity.copy(away.setLength(260));
      state.fuel = Math.max(0, state.fuel - 6 * dt);
      this.cameras.main.shake(100, 0.004);
      const module = SHIP_MODULES[i - 1];
      this.warn(`${module.hazard}: cần ${module.name} để đi tiếp`, time);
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
    const open = INGREDIENTS.map((_, i) => i).filter((i) => !INGREDIENTS[i].rare && canReach(state, INGREDIENTS[i].planet));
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
