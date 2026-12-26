// From stove to customer: the conveyor through the wall and the packing table in the serving bay.
import * as THREE from 'three';
import { glow, workshop } from './furniture.ts';
import { dishModel, parcelModel } from './models.ts';
import type { Recipe } from './recipes.ts';

const BELT_X = 2.2;
const BELT_FROM = 7.1;
const BELT_TO = 9.15;
const BOX = new THREE.Vector3(3.05, 1.03, 9.15);
/** Seconds a dish spends riding from the stove to the table. */
const RIDE = 4;

export type PackStep = 'placed' | 'closed' | 'sealed';

export class Line {
  private dish = new THREE.Group();
  private box = new THREE.Group();
  private flaps: THREE.Group[] = [];
  private slats: THREE.Mesh[] = [];
  private lamp: THREE.MeshBasicMaterial;
  private recipe: Recipe | null = null;
  private packed = false;
  private ride = 1;
  private step = 0;
  private time = 0;
  private started = false;

  constructor(scene: THREE.Scene) {
    const w = workshop(scene, 0, 0);
    const steel = 0x8d99a6;
    const dark = 0x2a313c;
    const length = BELT_TO - BELT_FROM + 0.3;
    const middle = (BELT_FROM + BELT_TO) / 2;

    // Belt, side rails and legs.
    w.box(0.6, 0.08, length, dark, BELT_X, 0.95, middle);
    for (const side of [-1, 1]) w.round(0.07, 0.14, length, steel, BELT_X + side * 0.34, 0.98, middle, 0.02);
    for (const z of [BELT_FROM, 7.7, 8.4]) for (const side of [-1, 1]) w.tube(0.035, 0.92, steel, BELT_X + side * 0.28, 0.46, z);
    for (const z of [BELT_FROM - 0.14, BELT_TO + 0.14]) w.tube(0.08, 0.66, steel, BELT_X, 0.95, z).rotation.z = Math.PI / 2;
    for (let i = 0; i < 14; i++) this.slats.push(w.box(0.56, 0.012, 0.045, 0x55606c, BELT_X, 0.996, BELT_FROM + (i / 14) * length));

    // Hatch through the wall, with rubber strips, on both faces.
    for (const [z, out] of [[7.88, -1], [8.12, 1]]) {
      w.box(0.78, 0.62, 0.02, 0x05070c, BELT_X, 1.3, z);
      for (const side of [-1, 1]) w.box(0.1, 0.76, 0.09, 0xb96f45, BELT_X + side * 0.44, 1.32, z + out * 0.03);
      w.box(0.98, 0.1, 0.09, 0xb96f45, BELT_X, 1.66, z + out * 0.03);
      for (let i = 0; i < 6; i++) w.box(0.1, 0.24, 0.015, 0x3a4a5a, BELT_X - 0.3 + i * 0.12, 1.5, z + out * 0.04);
    }

    // Packing table with flat boxes, a paper roll and a tape gun.
    w.round(1.55, 0.09, 0.8, 0xb48d62, 3.3, 0.95, 9.15, 0.03);
    for (const x of [2.65, 3.98]) for (const z of [8.87, 9.43]) w.tube(0.04, 0.92, dark, x, 0.46, z);
    w.box(1.4, 0.05, 0.6, 0x6b5a48, 3.3, 0.35, 9.15);
    for (let i = 0; i < 5; i++) w.box(0.5, 0.035, 0.42, i % 2 ? 0xbd8f61 : 0xd2a679, 3.0, 0.4 + i * 0.04, 9.15);
    w.tube(0.14, 0.5, 0xf3ead2, 3.75, 1.12, 8.9).rotation.z = Math.PI / 2;
    for (const x of [3.46, 4.04]) w.box(0.03, 0.22, 0.1, dark, x, 1.08, 8.9);
    w.tube(0.09, 0.07, 0xf2b84b, 3.82, 1.08, 9.36).rotation.z = Math.PI / 2;
    w.box(0.2, 0.05, 0.07, 0xd0483a, 3.72, 1.02, 9.36);
    // A lamp that turns green when there is something to pack.
    w.tube(0.015, 0.6, dark, 2.62, 1.3, 8.86);
    this.lamp = glow(0x55606c);
    w.ball(0.07, this.lamp, 2.62, 1.63, 8.86);

    // The open box being filled.
    this.box.position.copy(BOX);
    w.box(0.56, 0.04, 0.46, 0xbd8f61, 0, 0.0, 0, this.box);
    for (const [x, z, width, depth] of [[0, -0.23, 0.56, 0.02], [0, 0.23, 0.56, 0.02], [-0.28, 0, 0.02, 0.46], [0.28, 0, 0.02, 0.46]]) {
      w.box(width, 0.26, depth, 0xd2a679, x, 0.14, z, this.box);
    }
    for (const side of [-1, 1]) {
      const hinge = new THREE.Group();
      hinge.position.set(0, 0.27, side * 0.23);
      w.box(0.56, 0.015, 0.23, 0xc9995f, 0, 0, -side * 0.115, hinge);
      this.box.add(hinge);
      this.flaps.push(hinge);
    }
    scene.add(this.box, this.dish);
    this.box.visible = false;
  }

  /** Follows the saved state: which dish is waiting, and whether it is already boxed. */
  set(recipe: Recipe | null, packed: boolean) {
    const fresh = recipe !== null && this.recipe === null && !packed;
    // Only a dish cooked while playing rides the belt; one from a save is already there.
    if (fresh) {
      this.ride = this.started ? 0 : 1;
      this.step = 0;
      this.dish.clear();
      const model = dishModel(recipe);
      model.scale.setScalar(0.72);
      this.dish.add(model);
      this.dish.position.set(BELT_X, 1.0, BELT_FROM);
      this.flaps.forEach((flap) => (flap.rotation.x = 0));
    }
    this.started = true;
    this.recipe = recipe;
    this.packed = packed;
  }

  /** The finished parcel, for the player to carry. */
  parcel(): THREE.Group | null {
    return this.recipe && this.packed ? parcelModel(this.recipe) : null;
  }

  get waiting() {
    return this.recipe !== null && !this.packed;
  }

  get arrived() {
    return this.ride >= 1;
  }

  /** What the next press at the table would do. */
  prompt(): string {
    if (!this.waiting) return 'Bàn đóng gói';
    if (!this.arrived) return 'Chờ món trên băng chuyền';
    return ['Đặt món vào hộp', 'Đậy nắp hộp', 'Dán tem niêm phong'][this.step];
  }

  press(): PackStep | null {
    if (!this.waiting || !this.arrived) return null;
    const done = (['placed', 'closed', 'sealed'] as const)[this.step];
    this.step = Math.min(this.step + 1, 2);
    return done;
  }

  update(dt: number) {
    this.time += dt;
    const moving = this.waiting && !this.arrived;
    if (moving) {
      this.ride = Math.min(1, this.ride + dt / RIDE);
      for (const slat of this.slats) slat.position.z = BELT_FROM + ((slat.position.z - BELT_FROM + dt * 0.55) % (BELT_TO - BELT_FROM + 0.3));
    }
    this.lamp.color.setHex(this.waiting && this.arrived && Math.sin(this.time * 6) > -0.4 ? 0x8ee6a8 : 0x55606c);

    this.dish.visible = this.waiting && this.step < 2;
    this.box.visible = this.waiting && this.arrived;
    if (!this.waiting) return;
    if (!this.arrived) {
      this.dish.position.set(BELT_X, 1.0, BELT_FROM + (BELT_TO - BELT_FROM) * this.ride);
      return;
    }
    // The dish waits at the end of the belt, then hops into the box.
    const target = this.step === 0 ? new THREE.Vector3(BELT_X + 0.1, 1.0, BELT_TO) : new THREE.Vector3(BOX.x, BOX.y + 0.02, BOX.z);
    this.dish.position.lerp(target, 1 - Math.pow(0.002, dt));
    if (this.step >= 1 && this.dish.position.distanceTo(target) > 0.08) this.dish.position.y += dt * 1.6;
    const closed = this.step === 2 ? 1 : 0;
    this.flaps.forEach((flap, i) => (flap.rotation.x = THREE.MathUtils.lerp(flap.rotation.x, (i === 0 ? -1 : 1) * (closed ? 0 : 2.2), 1 - Math.pow(0.002, dt))));
  }
}
