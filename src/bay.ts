// The serving bay: a counter that faces open space, the order screen, and customers who arrive by ship.
import * as THREE from 'three';
import { SPECIES, type Mishap } from './game.ts';
import { dishArt } from './icons.ts';
import { customerModel, dishModel } from './models.ts';
import type { Recipe } from './recipes.ts';
import { ceilingMaterial, floorMaterial, wallMaterial } from './room.ts';

/** Where the bay's far wall and window are. */
const BACK = 16;
const HATCH_X = -4;
const COUNTER_Z = 12.5;
/** Positive x is on the player's left when they face the window. */
const SCREEN_X = 1.45;
const WALK_SPEED = 2.6;

const DOOR = new THREE.Vector3(HATCH_X, 0, BACK - 0.4);
const TURN = new THREE.Vector3(HATCH_X + 0.6, 0, 13.8);
const SPOT = new THREE.Vector3(0, 0, 13.4);
/** Where ships wait, first in line first. */
const BERTHS = [new THREE.Vector3(HATCH_X, 1.3, BACK + 1.9), new THREE.Vector3(0.6, 2, BACK + 4.5), new THREE.Vector3(5, 2.5, BACK + 7)];

export interface OrderCard {
  recipe: Recipe;
  price: number;
  customer: string;
  ingredients: string[];
}

export interface Waiting {
  /** Species of everyone still to be served today, the one at the counter first. */
  queue: number[];
}

type Phase = 'none' | 'docking' | 'entering' | 'waiting' | 'reacting' | 'leaving';

function ship(color: number) {
  const g = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material | number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, typeof material === 'number' ? new THREE.MeshLambertMaterial({ color: material }) : material);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  add(new THREE.CapsuleGeometry(0.55, 1.4, 6, 16), color, 0, 0, 0).rotation.z = Math.PI / 2;
  add(new THREE.SphereGeometry(0.38, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9fd8ff }), 0.75, 0.15, -0.28);
  for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.7, 0.08, 0.7), 0x6b7785, -0.7, side * 0.55, 0);
  add(new THREE.ConeGeometry(0.28, 0.6, 12), new THREE.MeshBasicMaterial({ color: 0xffb03a }), -1.55, 0, 0).rotation.z = Math.PI / 2;
  return g;
}

export class Bay {
  private customer = new THREE.Group();
  private skin = new THREE.MeshLambertMaterial();
  private counterDish = new THREE.Group();
  private takeaway = new THREE.Group();
  private fleet: { model: THREE.Group; species: number }[] = [];
  private departing: THREE.Group[] = [];
  private door: THREE.Mesh;
  private screen = document.createElement('canvas');
  private screenTexture = new THREE.CanvasTexture(this.screen);
  private phase: Phase = 'none';
  private timer = 0;
  private path: THREE.Vector3[] = [];
  private mishap: Mishap | null = null;
  private queue: number[] = [];
  private shown: string | null = null;
  private card: OrderCard | null = null;
  private dish: Recipe | null = null;
  private time = 0;

  constructor(private scene: THREE.Scene) {
    this.door = this.build();
    // The screen is painted on a canvas, so repaint it once the game's font has arrived.
    void document.fonts.load('600 40px "Baloo 2"').then(() => this.draw(this.card));
    this.customer.visible = false;
    this.counterDish.position.set(0.6, 1.16, COUNTER_Z - 0.25);
    this.counterDish.scale.setScalar(0.7);
    scene.add(this.customer, this.counterDish);
  }

  private add(geometry: THREE.BufferGeometry, color: number | THREE.Material, x: number, y: number, z: number) {
    const material = typeof color === 'number' ? new THREE.MeshLambertMaterial({ color }) : color;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    return mesh;
  }

  private box(w: number, h: number, d: number, color: number | THREE.Material, x: number, y: number, z: number) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }

  private build() {
    const middle = (8 + BACK) / 2;
    const depth = BACK - 8;
    this.box(12, 0.2, depth, floorMaterial(), 0, -0.1, middle);
    this.box(12, 0.2, depth, ceilingMaterial(), 0, 4.1, middle);
    const sides = wallMaterial('#5b6776');
    for (const x of [-6, 6]) this.box(depth, 4, 0.2, sides, x, 2, middle).rotation.y = Math.PI / 2;
    // The far wall is mostly window: a low sill, a header and two ends.
    this.box(12, 0.85, 0.25, 0x56616e, 0, 0.42, BACK);
    this.box(12, 0.7, 0.25, 0x56616e, 0, 3.65, BACK);
    for (const x of [-5.6, 5.6]) this.box(0.8, 2.5, 0.25, 0x56616e, x, 2, BACK);
    for (const x of [-2.6, 1, 3.6]) this.box(0.1, 2.5, 0.15, 0x8d99a6, x, 2, BACK);

    // Hatch where customers come aboard.
    for (const dx of [-0.9, 0.9]) this.box(0.25, 3, 0.45, 0x8d99a6, HATCH_X + dx, 1.5, BACK);
    this.box(2.05, 0.25, 0.45, 0x8d99a6, HATCH_X, 3.05, BACK);
    const door = this.box(1.55, 2.9, 0.12, 0x3f89aa, HATCH_X, 1.45, BACK);

    // Open space beyond the glass.
    const stars = Array.from({ length: 700 }, () => new THREE.Vector3((Math.random() - 0.5) * 90, (Math.random() - 0.5) * 45, BACK + 14 + Math.random() * 30));
    this.scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(stars), new THREE.PointsMaterial({ color: 0xdfe8f0, size: 0.12 })));
    this.add(new THREE.SphereGeometry(6, 40, 28), 0x2f7fb0, 15, -3, BACK + 30);
    this.add(new THREE.TorusGeometry(9, 0.25, 8, 64), 0xcfe6ff, 15, -3, BACK + 30).rotation.x = 1.25;
    this.add(new THREE.SphereGeometry(2, 28, 20), 0xc99a5b, -17, 7, BACK + 34);

    // Counter with stools and lamps.
    this.box(6, 1.05, 0.8, 0x7a5f43, 0, 0.53, COUNTER_Z);
    this.box(6.2, 0.1, 1, 0xb48d62, 0, 1.11, COUNTER_Z);
    for (let x = -2.75; x <= 2.75; x += 0.5) this.box(0.06, 0.9, 0.03, 0x5a4630, x, 0.52, COUNTER_Z - 0.41);
    for (const x of [-1.8, 1.8]) {
      this.add(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 4), 0x2f3b48, x, 3.6, COUNTER_Z);
      this.add(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true), new THREE.MeshLambertMaterial({ color: 0xb96f45, side: THREE.DoubleSide }), x, 3.15, COUNTER_Z);
      this.add(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0d6 }), x, 3.07, COUNTER_Z);
    }
    for (const [x, z] of [[0, 10], [0, 14]]) {
      const lamp = new THREE.PointLight(0xffe2b8, 14);
      lamp.position.set(x, 3.3, z);
      this.scene.add(lamp);
    }

    // The order screen, on an arm at the end of the counter.
    this.screen.width = 512;
    this.screen.height = 400;
    this.screenTexture.colorSpace = THREE.SRGBColorSpace;
    // The arm stops at the bottom edge of the screen so it never crosses the text.
    this.box(0.08, 0.55, 0.08, 0x2f3b48, SCREEN_X, 1.15, COUNTER_Z + 0.3);
    const monitor = new THREE.Group();
    monitor.position.set(SCREEN_X, 1.86, COUNTER_Z + 0.3);
    monitor.scale.setScalar(0.74);
    // Faces the player, turned a little toward the middle of the counter.
    monitor.rotation.y = Math.PI + 0.3;
    monitor.add(new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.21, 0.08), new THREE.MeshLambertMaterial({ color: 0x2f3b48 })));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.11), new THREE.MeshBasicMaterial({ map: this.screenTexture }));
    face.position.z = 0.05;
    monitor.add(face);
    this.scene.add(monitor);
    this.draw(null);
    return door;
  }

  private draw(card: OrderCard | null) {
    const c = this.screen.getContext('2d')!;
    const frame = () => {
      c.fillStyle = '#08130f';
      c.fillRect(0, 0, 512, 400);
      c.strokeStyle = '#8ee6a8';
      c.lineWidth = 6;
      c.strokeRect(10, 10, 492, 380);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
    };
    const write = (text: string, y: number, size: number, color: string) => {
      c.font = `600 ${size}px "Baloo 2", system-ui, sans-serif`;
      c.fillStyle = color;
      c.fillText(text, 256, y, 460);
    };
    frame();
    if (!card) {
      write('Hết khách hôm nay', 200, 40, '#8ee6a8');
      this.screenTexture.needsUpdate = true;
      return;
    }
    const paint = (picture?: HTMLImageElement) => {
      frame();
      write(card.customer, 44, 28, '#9fbfb0');
      if (picture) c.drawImage(picture, 176, 66, 160, 160);
      write(card.recipe.name, 250, 44, '#ffffff');
      write(card.ingredients.join(' · '), 298, 24, '#9fbfb0');
      // Same coin symbol as the HUD, then the amount.
      write(String(card.price), 350, 50, '#ffd25e');
      const coin = 256 - c.measureText(String(card.price)).width / 2 - 30;
      c.strokeStyle = '#ffd25e';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(coin, 350, 17, 0, Math.PI * 2);
      c.moveTo(coin, 359);
      c.lineTo(coin, 342);
      c.moveTo(coin - 7, 349);
      c.lineTo(coin, 342);
      c.lineTo(coin + 7, 349);
      c.stroke();
      this.screenTexture.needsUpdate = true;
    };
    paint();
    const picture = new Image();
    // A later order may have replaced this one while the picture loaded.
    picture.onload = () => this.shown === card.recipe.id + card.customer && paint(picture);
    picture.src = `data:image/svg+xml,${encodeURIComponent(dishArt(card.recipe))}`;
  }

  setOrder(card: OrderCard | null) {
    const key = card ? card.recipe.id + card.customer : '';
    if (key === this.shown) return;
    this.shown = key;
    this.card = card;
    this.draw(card);
  }

  setDish(recipe: Recipe | null) {
    this.dish = recipe;
    this.counterDish.clear();
    if (recipe) this.counterDish.add(dishModel(recipe));
  }

  /** Lines the ships up to match who is still to come. Called at the start and after each day. */
  setQueue(queue: number[]) {
    this.queue = [...queue];
    if (this.phase === 'reacting' || this.phase === 'leaving') return;
    if (this.fleet[0]?.species === queue[0] && this.fleet.length === queue.length) return;
    for (const { model } of this.fleet) this.scene.remove(model);
    this.fleet = [];
    this.fill();
    this.customer.visible = false;
    this.phase = queue.length ? 'docking' : 'none';
    this.timer = 1;
  }

  private fill() {
    for (let i = this.fleet.length; i < Math.min(this.queue.length, BERTHS.length); i++) {
      const species = this.queue[i];
      const model = ship(SPECIES[species].color);
      model.position.copy(BERTHS[i]).add(new THREE.Vector3(14, 2, 6));
      this.scene.add(model);
      this.fleet.push({ model, species });
    }
  }

  /** The customer at the counter takes their parcel, or reacts to what they were given, then goes. */
  send(mishap: Mishap | null, takesDish: boolean, queue: number[]) {
    this.queue = [...queue];
    this.mishap = mishap;
    if (!this.customer.visible) {
      this.walkIn();
      this.customer.position.copy(SPOT);
    }
    this.takeaway.clear();
    if (takesDish && this.dish) {
      const bowl = dishModel(this.dish);
      bowl.scale.setScalar(0.7);
      this.takeaway.add(bowl);
    }
    if (mishap === 'purple') this.skin.color.setHex(0x9b5fd0);
    if (mishap === 'shrink') this.customer.scale.multiplyScalar(0.5);
    if (mishap === 'grow') this.customer.scale.multiplyScalar(1.5);
    this.phase = 'reacting';
    this.timer = mishap ? 2.5 : 1;
  }

  private walkIn() {
    const species = this.queue[0];
    this.customer.clear();
    this.takeaway.clear();
    this.customer.add(customerModel(species, this.skin), this.takeaway);
    this.takeaway.position.set(0, 0.95, -0.55);
    this.customer.scale.setScalar(species === 0 ? 0.9 : 1);
    this.customer.position.copy(DOOR);
    this.customer.rotation.set(0, 0, 0);
    this.customer.visible = true;
    this.path = [TURN, SPOT];
    this.phase = 'entering';
  }

  private walk(dt: number): boolean {
    const target = this.path[0];
    if (!target) return true;
    const step = target.clone().sub(this.customer.position).setY(0);
    const distance = step.length();
    if (distance < WALK_SPEED * dt) {
      this.customer.position.set(target.x, 0, target.z);
      this.path.shift();
    } else {
      step.multiplyScalar((WALK_SPEED * dt) / distance);
      this.customer.position.add(step);
      // Models face -z, so turn their back to where they came from.
      this.customer.rotation.y = Math.atan2(-step.x, -step.z);
      this.customer.position.y = Math.abs(Math.sin(this.time * 9)) * 0.08;
    }
    return this.path.length === 0;
  }

  /** Where to look to see whoever is at the counter. */
  get focus() {
    return new THREE.Vector3(SPOT.x - 0.2, 1.55, SPOT.z);
  }

  update(dt: number, viewer: THREE.Vector3) {
    this.time += dt;
    this.timer -= dt;
    this.fleet.forEach(({ model }, i) => {
      const berth = BERTHS[i].clone();
      berth.y += Math.sin(this.time * 1.3 + i * 2) * 0.1;
      model.position.lerp(berth, 1 - Math.pow(0.12, dt));
    });
    for (const model of this.departing) model.position.x -= dt * 7;
    this.departing = this.departing.filter((model) => {
      if (model.position.x > -24) return true;
      this.scene.remove(model);
      return false;
    });
    const boarding = (this.phase === 'entering' || this.phase === 'leaving') && this.customer.position.z > 13.9;
    this.door.position.y = THREE.MathUtils.lerp(this.door.position.y, boarding ? 4.2 : 1.45, 1 - Math.pow(0.01, dt));

    if (this.phase === 'docking' && this.timer <= 0) this.walkIn();
    else if (this.phase === 'entering' && this.walk(dt)) this.phase = 'waiting';
    else if (this.phase === 'waiting') {
      this.customer.rotation.y = Math.atan2(this.customer.position.x - viewer.x, this.customer.position.z - viewer.z);
      this.customer.position.y = Math.sin(this.time * 2.2) * 0.02;
    } else if (this.phase === 'reacting') {
      if (this.mishap === 'float') this.customer.position.y += dt * 0.5;
      if (this.mishap === 'spin') this.customer.rotation.y += dt * 14;
      if (this.timer <= 0) {
        this.customer.position.y = 0;
        this.path = [TURN, DOOR];
        this.phase = 'leaving';
      }
    } else if (this.phase === 'leaving' && this.walk(dt)) {
      this.customer.visible = false;
      const gone = this.fleet.shift();
      if (gone) this.departing.push(gone.model);
      this.fill();
      this.phase = this.queue.length ? 'docking' : 'none';
      this.timer = 1.6;
    }
  }
}
