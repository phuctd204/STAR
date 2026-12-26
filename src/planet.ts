import * as Phaser from 'phaser';
import { animate, type Animated } from './art.ts';
import { BOSS_HEALTH, Boss } from './boss.ts';
import { INGREDIENTS, PLANETS, capacity, defeatBoss, maxHealth, maxOxygen, pulseCooldown, rareOf, type PlanetId } from './game.ts';
import { tally, type Chip, type Hud } from './hud.ts';
import { Scenery } from './scenery.ts';
import { makeTextures } from './textures.ts';
import { TripScene, type Start } from './trip.ts';
import { Volcano } from './volcano.ts';

interface Circle {
  x: number;
  y: number;
  r: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

type CreatureKind = 'hunter' | 'spiker' | 'moth' | 'lurker' | 'drake';

interface Creature {
  sprite: Phaser.GameObjects.Image;
  kind: CreatureKind;
  home: Phaser.Math.Vector2;
  restUntil: number;
}

interface Item {
  sprite: Phaser.GameObjects.Image;
  kind: number;
  readyAt: number;
}

const SIZES: Record<PlanetId, { width: number; height: number }> = {
  ocean: { width: 3200, height: 2400 },
  wind: { width: 4600, height: 1500 },
  night: { width: 4000, height: 1600 },
  ember: { width: 4600, height: 1500 },
};
const LAIRS: Record<PlanetId, { x: number; y: number }> = {
  ocean: { x: 450, y: 2100 },
  wind: { x: 4300, y: 1050 },
  night: { x: 3700, y: 1150 },
  ember: { x: 4300, y: 1050 },
};
const LAND_COLORS = {
  wind: { sky: [0x6d86a8, 0xd9b98a], ground: 0x8a6a48, top: 0xb7955f },
  night: { sky: [0x0d0b1c, 0x1c1730], ground: 0x2d2742, top: 0x463d63 },
  ember: { sky: [0x22090f, 0x8a3320], ground: 0x3a2320, top: 0x7a3b2a },
};
/** How far the walker sinks into the ground before falling counts as lost. */
const PIT_DEPTH = 120;

export class PlanetScene extends TripScene {
  private planet: PlanetId = 'ocean';
  private player!: Phaser.GameObjects.Image;
  private pad = new Phaser.Math.Vector2();
  private circles: Circle[] = [];
  private boxes: Box[] = [];
  private items: Item[] = [];
  private creatures: Creature[] = [];
  private velocity = new Phaser.Math.Vector2();
  private grounded = false;
  private oxygen = 0;
  private wind = 0;
  private lampOn = true;
  private battery = 100;
  private shade?: Phaser.GameObjects.Image;
  private over = false;
  private scenery!: Scenery;
  private volcano?: Volcano;
  private boss?: Boss;
  private pulseReadyAt = 0;

  constructor() {
    super('planet');
  }

  init(data: Start) {
    super.init(data);
    this.planet = data.planet!;
  }

  private get size() {
    return SIZES[this.planet];
  }

  create() {
    makeTextures(this);
    const { width, height } = this.size;
    this.circles = [];
    this.boxes = [];
    this.items = [];
    this.creatures = [];
    this.velocity.set(0, 0);
    this.oxygen = maxOxygen(this.context.state);
    this.battery = 100;
    this.lampOn = true;
    this.wind = 0;
    this.over = false;
    this.shade = undefined;
    this.volcano = undefined;
    this.boss = undefined;
    this.pulseReadyAt = 0;
    this.cameras.main.setBounds(0, 0, width, height);
    this.fitZoom();

    // A fixed seed per planet keeps each map the same on every visit.
    const random = new Phaser.Math.RandomDataGenerator([`star-${this.planet}`]);
    this.scenery = new Scenery(this, this.planet, width, height);
    if (this.planet === 'ocean') this.buildOcean(random);
    else this.buildLand(random);
    this.add.image(this.pad.x, this.pad.y, 'ship');
    // A sleeping guardian does not come back until the next day.
    if (!this.context.state.bossDown.includes(this.planet)) this.boss = new Boss(this, this.planet, LAIRS[this.planet]);
    const swimming = this.planet === 'ocean';
    // On land the pad sits 45 above the ground and the walker is 46 tall, so +22 stands on it.
    this.player = this.add.image(this.pad.x, this.pad.y + (swimming ? 100 : 22), swimming ? 'diver0' : 'walker0');
    if (this.planet === 'night') this.shade = this.add.image(this.player.x, this.player.y, 'lamp-on').setScale(6).setDepth(10);
    this.scenery.foreground();
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.makeKeys();
  }

  private addItem(kind: number, x: number, y: number, readyAt = 0) {
    this.items.push({ kind, readyAt, sprite: this.add.image(x, y, `item${kind}`) });
  }

  private addCreature(kind: CreatureKind, x: number, y: number) {
    this.creatures.push({ kind, sprite: this.add.image(x, y, `${kind}0`), home: new Phaser.Math.Vector2(x, y), restUntil: 0 });
  }

  private backdrop(top: number, bottom: number) {
    const sky = this.add.graphics();
    sky.fillGradientStyle(top, top, bottom, bottom, 1);
    sky.fillRect(0, 0, this.size.width, this.size.height);
  }

  private buildOcean(random: Phaser.Math.RandomDataGenerator) {
    const { width, height } = this.size;
    const seabed = height - 40;
    this.pad.set(width / 2, 90);
    this.backdrop(0x1f5878, 0x050d18);
    this.scenery.background(random);

    const caves = [
      { x: 650, y: 1500, opening: -Math.PI / 2, kind: 3 },
      { x: 2500, y: 1950, opening: Math.PI, kind: 1 },
    ];
    for (const cave of caves) {
      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2;
        if (Math.abs(Phaser.Math.Angle.Wrap(angle - cave.opening)) < 0.55) continue;
        this.circles.push({ x: cave.x + Math.cos(angle) * 210, y: cave.y + Math.sin(angle) * 210, r: 46 });
      }
    }
    while (this.circles.length < 80) {
      const rock = { x: random.between(60, width - 60), y: random.between(450, height - 60), r: random.between(30, 85) };
      if (caves.every((c) => Phaser.Math.Distance.Between(c.x, c.y, rock.x, rock.y) > 340)) this.circles.push(rock);
    }
    const g = this.add.graphics();
    for (const { x, y, r } of this.circles) {
      g.fillStyle(0x2b3842).fillCircle(x, y, r);
      g.fillStyle(0x394955).fillCircle(x - r * 0.18, y - r * 0.2, r * 0.66);
    }
    g.fillStyle(0x241f1b).fillRect(0, seabed, width, height - seabed);

    // Depth band of each ocean ingredient.
    const bands = [[300, 1000], [1400, 2100], [1000, 1700], [1700, 2300], [500, 1300]];
    bands.forEach(([top, bottom], kind) => {
      for (let placed = 0; placed < 10; ) {
        const x = random.between(80, width - 80);
        const y = random.between(top, bottom);
        if (this.circles.some((r) => Phaser.Math.Distance.Between(r.x, r.y, x, y) < r.r + 24)) continue;
        this.addItem(kind, x, y);
        placed++;
      }
    });
    for (const cave of caves) for (const dx of [-60, 0, 60]) this.addItem(cave.kind, cave.x + dx, cave.y + 40);
    for (const [x, y] of [[1000, 1850], [2100, 1600], [1700, 2150]]) this.addCreature('hunter', x, y);
  }

  /** Ground with pits, ledges above it, and the planet's ingredients on both. */
  private buildLand(random: Phaser.Math.RandomDataGenerator) {
    const { width, height } = this.size;
    const windy = this.planet === 'wind';
    const colors = LAND_COLORS[this.planet as keyof typeof LAND_COLORS];
    const floor = height - 200;
    this.pad.set(220, floor - 45);
    this.backdrop(colors.sky[0], colors.sky[1]);
    this.scenery.background(random);
    if (this.planet === 'ember') {
      this.add.rectangle(0, floor + PIT_DEPTH - 20, width, height - floor, 0xe8561f).setOrigin(0);
      this.add.rectangle(0, floor + PIT_DEPTH - 20, width, 10, 0xffc04a).setOrigin(0);
    }
    const perches: Box[] = [];
    for (let x = 0; x < width; ) {
      const w = x === 0 ? 700 : random.between(260, 520);
      const ground = { x, y: floor, w: Math.min(w, width - x), h: height - floor };
      this.boxes.push(ground);
      if (x > 0) perches.push(ground);
      // Pits are wider where gravity is weak, and every one can be jumped.
      x += w + (windy ? random.between(150, 290) : random.between(90, 150));
    }
    const rise = windy ? 260 : 150;
    for (let x = 620; x < width - 300; x += random.between(300, 440)) {
      const low = { x, y: floor - random.between(rise - 50, rise), w: random.between(150, 250), h: 26 };
      const high = { x: x + random.between(40, 160), y: low.y - random.between(rise - 50, rise), w: random.between(120, 200), h: 26 };
      this.boxes.push(low, high);
      perches.push(low, high);
    }
    const g = this.add.graphics();
    for (const { x, y, w, h } of this.boxes) {
      g.fillStyle(colors.ground).fillRect(x, y, w, h);
      g.fillStyle(colors.top).fillRect(x, y, w, 10);
    }

    const kinds = INGREDIENTS.map((_, i) => i).filter((i) => INGREDIENTS[i].planet === this.planet && !INGREDIENTS[i].rare);
    for (let i = 0; i < 33; i++) {
      const perch = random.pick(perches);
      this.addItem(kinds[i % kinds.length], random.between(perch.x + 20, perch.x + perch.w - 20), perch.y - 18);
    }
    if (windy) {
      for (let x = 900; x < width; x += 620) this.addCreature('spiker', x, floor - random.between(150, 520));
    } else if (this.planet === 'ember') {
      this.volcano = new Volcano(this, floor, this.boxes.filter((b) => b.h > 40));
      for (let x = 1300; x < width; x += 850) this.addCreature('drake', x, floor - random.between(220, 520));
    } else {
      for (let x = 1100; x < width; x += 700) this.addCreature('moth', x, floor - random.between(250, 600));
      for (let x = 1500; x < width; x += 1000) this.addCreature('lurker', x, floor - 24);
    }
  }

  private atShip() {
    return Phaser.Math.Distance.Between(this.player.x, this.player.y, this.pad.x, this.pad.y) < 140;
  }

  press(code: string) {
    if (this.over) return;
    if (code === 'KeyR') this.pulse();
    else if (code === 'KeyE' && this.atShip()) this.context.leave(this.planet);
    else if (code === 'KeyQ') {
      const kind = this.context.trip.cargo.pop();
      if (kind !== undefined) this.addItem(kind, this.player.x, this.player.y, this.time.now + 2000);
    } else if (code === 'KeyF' && this.planet === 'night' && this.battery > 0) {
      this.lampOn = !this.lampOn;
      this.context.sound('ui');
    }
  }

  /** Stuns and pushes away every creature close by, and wears down a tired guardian. */
  private pulse() {
    const time = this.time.now;
    if (time < this.pulseReadyAt) return;
    this.pulseReadyAt = time + pulseCooldown(this.context.state) * 1000;
    const { x, y } = this.player;
    const ring = this.add.circle(x, y, 40).setStrokeStyle(5, 0xbfe6ff).setDepth(11);
    this.tweens.add({ targets: ring, scale: 6.5, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
    for (const creature of this.creatures) {
      const { sprite } = creature;
      const distance = Phaser.Math.Distance.Between(x, y, sprite.x, sprite.y);
      if (distance > 260) continue;
      creature.restUntil = time + 4000;
      sprite.setTint(0x7fbfff);
      sprite.x += ((sprite.x - x) / (distance || 1)) * 90;
      sprite.y += ((sprite.y - y) / (distance || 1)) * 90;
    }
    this.context.sound('pulse');
    this.strikeBoss(time);
  }

  private strikeBoss(time: number) {
    if (!this.boss) return;
    const result = this.boss.pulse(this.player, time);
    if (result === 'resisted') this.warn('Xung bật ra. Đợi nó lao xong và đuối sức', time);
    if (result === 'hurt') {
      // A clean hit recharges quickly so the fight keeps moving.
      this.pulseReadyAt = time + 2500;
      this.cameras.main.shake(250, 0.01);
      this.warn('Trúng rồi', time);
    }
    if (result === 'down') {
      this.boss = undefined;
      const { state, trip } = this.context;
      const prize = rareOf(this.planet);
      defeatBoss(state, this.planet);
      this.context.save();
      this.context.sound('good');
      if (trip.cargo.length < capacity(state)) trip.cargo.push(prize);
      else this.addItem(prize, this.player.x, this.player.y, time + 1500);
      this.warn(`Nó ngủ thiếp đi, để lại ${INGREDIENTS[prize].name}`, time);
    }
  }

  status(): Hud {
    const { state, trip } = this.context;
    const wait = Math.ceil((this.pulseReadyAt - this.time.now) / 1000);
    const chips: Chip[] = [
      { icon: 'heart', label: 'Máu', value: `${Math.ceil(trip.health)}`, fill: trip.health / maxHealth(state), tone: 'bad' },
      { icon: 'air', label: 'Dưỡng khí', value: `${Math.ceil(this.oxygen)}`, fill: this.oxygen / maxOxygen(state), tone: 'air' },
      { icon: 'pulse', label: 'Xung đuổi thú (R)', value: wait > 0 ? `${wait}s` : 'R' },
      { icon: 'bag', label: 'Túi mẫu', value: `${trip.cargo.length}/${capacity(state)}` },
    ];
    if (this.planet === 'ocean') chips.push({ icon: 'depth', label: 'Độ sâu', value: `${Math.max(0, Math.round((this.player.y - this.pad.y) / 10))} m` });
    if (this.planet === 'night') chips.push({ icon: 'lamp', label: 'Pin đèn', value: `${Math.ceil(this.battery)}`, fill: this.battery / 100, tone: 'power' });
    if (this.volcano) chips.push({ icon: 'heat', label: 'Nhiệt', value: `${Math.ceil(this.volcano.heat)}`, fill: this.volcano.heat / 100, tone: 'bad' });
    return {
      title: PLANETS.find((p) => p.id === this.planet)!.name,
      chips,
      boss: this.boss?.engaged(this.player) ? { health: this.boss.health, max: BOSS_HEALTH } : undefined,
      items: tally(trip.cargo),
    };
  }
  hint() {
    if (this.warning) return this.warning;
    if (this.boss?.tired && this.boss.engaged(this.player)) return 'Nó đuối sức, phát xung ngay (R)';
    if (this.boss?.engaged(this.player)) return 'Né cú lao, đợi nó đuối sức rồi phát xung (R)';
    if (this.wind) return 'Gió mạnh';
    if (this.atShip()) return 'E: rời hành tinh';
    if (this.planet === 'ocean') return 'WASD để bơi, Q để bỏ món vừa nhặt';
    if (this.planet === 'night') return 'A, D để đi, W để nhảy, F tắt mở đèn, Q bỏ món';
    if (this.planet === 'ember') return 'W nhảy qua dung nham, đứng vào hơi lạnh để hạ nhiệt';
    return 'A, D để đi, W để nhảy, Q để bỏ món vừa nhặt';
  }

  update(time: number, delta: number) {
    if (this.over) return;
    const dt = Math.min(delta, 50) / 1000;
    if (this.planet === 'ocean') this.swim(dt, time);
    else this.walk(dt, time);

    // Air runs out faster deeper in the ocean: up to 2.5 times at the bottom.
    const drain = this.planet === 'ocean' ? 1 + (this.player.y / this.size.height) * 1.5 : 1;
    this.oxygen = this.atShip() ? maxOxygen(this.context.state) : Math.max(0, this.oxygen - drain * dt);

    for (const creature of this.creatures) this.move(creature, time, dt);
    if (this.boss?.update(time, dt, this.player)) this.hurt(25, 'Bị trùm húc, mất 25 máu', time);
    if (this.volcano) {
      const { damage, burned } = this.volcano.update(time, dt, this.player, this.atShip());
      if (burned) this.hurt(damage, 'Trúng mạch lửa, mất 18 máu', time);
      else this.context.trip.health = Math.max(0, this.context.trip.health - damage);
      if (this.volcano.heat >= 100) this.warn('Quá nóng, tìm hơi lạnh', time);
    }
    this.scenery.update(time, dt);
    this.collect(time);
    this.light(dt);
    this.fadeWarning(time);

    if (this.context.trip.health <= 0) this.end('Bộ đồ hỏng, tàu cứu hộ đưa bạn về');
    else if (this.oxygen <= 0) this.end('Hết dưỡng khí, tàu cứu hộ đưa bạn về');
  }

  private end(reason: string) {
    this.over = true;
    this.context.fail(reason);
  }

  private swim(dt: number, time: number) {
    const { x, y } = this.axis();
    const move = new Phaser.Math.Vector2(x, y).normalize();
    this.player.x += move.x * 260 * dt;
    this.player.y += move.y * 260 * dt;
    if (x) this.player.setFlipX(x < 0);
    this.player.rotation = Phaser.Math.Linear(this.player.rotation, move.y * 0.5 * (this.player.flipX ? -1 : 1), 0.12);
    // The legs keep treading water slowly when still.
    animate(this.player, 'diver', x || y ? time : time / 3);
    this.collideCircles(this.player, 18);
    this.player.y = Math.min(this.player.y, this.size.height - 58);
  }

  private collideCircles(body: { x: number; y: number }, radius: number) {
    for (const rock of this.circles) {
      const dx = body.x - rock.x;
      const dy = body.y - rock.y;
      const distance = Math.hypot(dx, dy) || 1;
      const overlap = rock.r + radius - distance;
      if (overlap <= 0) continue;
      body.x += (dx / distance) * overlap;
      body.y += (dy / distance) * overlap;
    }
    body.x = Phaser.Math.Clamp(body.x, radius, this.size.width - radius);
    body.y = Phaser.Math.Clamp(body.y, radius, this.size.height - radius);
  }

  private walk(dt: number, time: number) {
    const windy = this.planet === 'wind';
    const { x, jump } = this.axis();
    const { player, velocity } = this;

    // Gusts come and go every few seconds and blow in alternating directions.
    this.wind = 0;
    if (windy && time % 9000 > 6000) {
      this.wind = Math.floor(time / 9000) % 2 ? 130 : -130;
    }
    // Wind only catches a walker who is off the ground.
    velocity.x = x * 250 + (this.grounded ? 0 : this.wind);
    velocity.y = Math.min(700, velocity.y + (windy ? 560 : 1300) * dt);
    if (jump && this.grounded) velocity.y = windy ? -580 : -650;
    if (x) player.setFlipX(x < 0);

    const halfW = 12;
    const halfH = 23;
    const overlaps = (b: Box) => player.x + halfW > b.x && player.x - halfW < b.x + b.w && player.y + halfH > b.y && player.y - halfH < b.y + b.h;

    player.x = Phaser.Math.Clamp(player.x + velocity.x * dt, halfW, this.size.width - halfW);
    for (const box of this.boxes) {
      // Thin ledges can be jumped through; only the ground is a wall.
      if (box.h < 40 || !overlaps(box)) continue;
      player.x = velocity.x > 0 ? box.x - halfW : box.x + box.w + halfW;
    }

    const feet = player.y + halfH;
    player.y += velocity.y * dt;
    this.grounded = false;
    if (velocity.y >= 0) {
      for (const box of this.boxes) {
        const within = player.x + halfW > box.x && player.x - halfW < box.x + box.w;
        if (!within || feet > box.y + 1 || player.y + halfH < box.y) continue;
        player.y = box.y - halfH;
        velocity.y = 0;
        this.grounded = true;
      }
    }
    player.y = Math.max(halfH, player.y);

    if (!this.grounded) player.setTexture('walker-jump');
    else if (x) animate(player, 'walker', time);
    else player.setTexture('walker1');

    if (player.y > this.size.height - 200 + PIT_DEPTH) {
      this.hurt(30, 'Rơi xuống vực, mất 30 máu', time);
      player.setPosition(this.pad.x, this.pad.y);
      velocity.set(0, 0);
    }
  }

  private hurt(amount: number, text: string, time: number) {
    this.context.trip.health = Math.max(0, this.context.trip.health - amount);
    this.cameras.main.shake(200, 0.008);
    this.context.sound('hurt');
    this.warn(text, time);
  }

  private move(creature: Creature, time: number, dt: number) {
    const { sprite, home, kind } = creature;
    const { player } = this;
    // A stunned creature hangs still until it recovers.
    if (time <= creature.restUntil) return;
    sprite.clearTint();
    animate(sprite, kind as Animated, time + home.x);
    const distance = Phaser.Math.Distance.Between(sprite.x, sprite.y, player.x, player.y);
    const leashed = Phaser.Math.Distance.Between(sprite.x, sprite.y, home.x, home.y) < 600;
    // Moths chase the lamp; lurkers only dare to move in the dark.
    const notices: Record<CreatureKind, boolean> = {
      hunter: distance < 320,
      drake: distance < 340,
      moth: this.lampOn && distance < 420,
      lurker: !this.lampOn && distance < 380,
      spiker: false,
    };
    const chasing = leashed && notices[kind];

    const wander: Record<CreatureKind, { x: number; y: number }> = {
      hunter: { x: home.x + Math.sin(time / 1800) * 220, y: home.y + Math.sin(time / 900) * 40 },
      spiker: { x: home.x + Math.sin(time / 1500 + home.x) * 180, y: home.y + Math.cos(time / 1100 + home.x) * 120 },
      drake: { x: home.x + Math.sin(time / 1700 + home.x) * 240, y: home.y + Math.sin(time / 600) * 50 },
      moth: { x: home.x + Math.sin(time / 1300) * 90, y: home.y + Math.sin(time / 700) * 60 },
      lurker: home,
    };
    const target = chasing ? player : wander[kind];

    const step = new Phaser.Math.Vector2(target.x - sprite.x, target.y - sprite.y);
    if (step.length() > 4) {
      const speed = chasing ? (kind === 'hunter' ? 190 : 170) : 90;
      step.normalize().scale(speed * dt);
      sprite.x += step.x;
      sprite.y += step.y;
      sprite.setFlipX(step.x < 0);
      if (kind === 'hunter') this.collideCircles(sprite, 26);
    }
    if (distance < (kind === 'hunter' ? 46 : 34)) {
      creature.restUntil = time + 3000;
      if (kind === 'hunter') {
        this.oxygen = Math.max(0, this.oxygen - 12);
        this.hurt(20, 'Bị cắn, mất 20 máu và 12 dưỡng khí', time);
      } else this.hurt(20, kind === 'spiker' ? 'Đâm phải gai, mất 20 máu' : 'Bị tấn công, mất 20 máu', time);
    }
  }

  private collect(time: number) {
    const { trip, state } = this.context;
    this.items = this.items.filter(({ sprite, kind, readyAt }) => {
      if (time < readyAt || Phaser.Math.Distance.Between(sprite.x, sprite.y, this.player.x, this.player.y) > 34) return true;
      if (trip.cargo.length >= capacity(state)) {
        this.warn('Khoang đầy, bấm Q để bỏ món vừa nhặt', time);
        return true;
      }
      trip.cargo.push(kind);
      this.context.sound('pickup');
      sprite.destroy();
      return false;
    });
  }

  private light(dt: number) {
    if (!this.shade) return;
    this.battery = this.atShip() ? 100 : Math.max(0, this.battery - (this.lampOn ? 1.4 * dt : 0));
    if (this.battery <= 0) this.lampOn = false;
    this.shade.setPosition(this.player.x, this.player.y).setTexture(this.lampOn ? 'lamp-on' : 'lamp-off');
  }
}
