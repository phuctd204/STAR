import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Bay, type OrderCard } from './bay.ts';
import type { Mishap } from './game.ts';
import { decorModel } from './models.ts';
import type { Recipe } from './recipes.ts';
import { ceilingMaterial, dressRoom, floorMaterial, wallMaterial } from './room.ts';
import { settings } from './settings.ts';

const HALF_ROOM = 8;
const EYE_HEIGHT = 1.7;
const SPEED = 4.5;
const REACH = 2.6;
/** Furniture the player cannot walk through, as centre and half size on the floor. */
const SOLIDS = [
  [-6.8, -2, 0.85, 1.6],
  [6.8, -2, 0.85, 1.6],
  [-6.6, 4, 0.95, 0.95],
  [6.8, 4, 0.95, 1.5],
];

/** The floor the player may stand on: the main room, the doorway and the near side of the bay. */
function walkable(x: number, z: number) {
  const room = Math.abs(x) <= 7.4 && z <= 7.4 && z >= (Math.abs(x) < 1.6 ? -6.7 : -7.4);
  const doorway = Math.abs(x) <= 0.85 && z >= 7.2 && z <= 8.9;
  const bay = Math.abs(x) <= 5.4 && z >= 8.6 && z <= 10.7;
  return room || doorway || bay;
}

export type SpotId = 'airlock' | 'lab' | 'kitchen' | 'counter' | 'generator' | 'bunk' | 'board';

export interface Spot {
  id: SpotId;
  label: string;
  position: THREE.Vector3;
}

export class Station {
  private renderer = new THREE.WebGLRenderer({ antialias: true });
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(70, 1, 0.1, 200);
  private controls: PointerLockControls;
  private keys = new Set<string>();
  private spots: Spot[] = [];
  private bay!: Bay;
  private decor = new Map<string, THREE.Group>();
  private steam: THREE.Mesh[] = [];
  private hologram!: THREE.Mesh;
  private core!: THREE.Mesh;
  private corePower = new THREE.PointLight(0x7fd8ff, 4, 8);
  private time = 0;
  private animateRoom: (time: number) => void = () => {};
  private marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xffd25e, depthTest: false, transparent: true }));
  private markerHeight = new Map<SpotId, number>();
  private goal: SpotId | null = null;

  constructor(parent: HTMLElement) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    parent.appendChild(this.renderer.domElement);
    this.controls = new PointerLockControls(this.camera, this.renderer.domElement);
    if (window.matchMedia('(pointer: coarse)').matches) this.enableTouchLook();
    else this.renderer.domElement.addEventListener('click', () => this.controls.lock());
    this.camera.position.set(0, EYE_HEIGHT, 1);
    this.build();
    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  /** Phones have no pointer lock, so dragging the view turns the head. */
  private enableTouchLook() {
    const view = this.renderer.domElement;
    const angle = new THREE.Euler(0, 0, 0, 'YXZ');
    let last: { id: number; x: number; y: number } | null = null;
    view.style.touchAction = 'none';
    view.addEventListener('pointerdown', (e) => (last = { id: e.pointerId, x: e.clientX, y: e.clientY }));
    view.addEventListener('pointermove', (e) => {
      if (last?.id !== e.pointerId) return;
      angle.setFromQuaternion(this.camera.quaternion);
      angle.y += (e.clientX - last.x) * 0.006 * settings.look;
      angle.x = THREE.MathUtils.clamp(angle.x + (e.clientY - last.y) * 0.004 * settings.look, -1.2, 1.2);
      this.camera.quaternion.setFromEuler(angle);
      last = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    for (const end of ['pointerup', 'pointercancel']) view.addEventListener(end, () => (last = null));
  }

  private add(geometry: THREE.BufferGeometry, color: number | THREE.Material, x: number, y: number, z: number) {
    const material = typeof color === 'number' ? new THREE.MeshLambertMaterial({ color }) : color;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    return mesh;
  }

  private box(w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }

  private cylinder(radius: number, height: number, color: number, x: number, y: number, z: number) {
    return this.add(new THREE.CylinderGeometry(radius, radius, height, 16), color, x, y, z);
  }

  private glow(color: number) {
    return new THREE.MeshBasicMaterial({ color });
  }

  private label(text: string, x: number, y: number, z: number) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const context = canvas.getContext('2d')!;
    context.font = '700 46px system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    // An outline keeps the words readable on any wall without a box behind them.
    context.lineJoin = 'round';
    context.lineWidth = 9;
    context.strokeStyle = '#05070fd9';
    context.strokeText(text, 256, 48);
    context.fillStyle = '#fff6e0';
    context.fillText(text, 256, 48);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture }));
    sprite.scale.set(2, 0.375, 1);
    sprite.position.set(x, y, z);
    this.scene.add(sprite);
  }

  private spot(id: SpotId, label: string, x: number, z: number, height: number) {
    this.spots.push({ id, label, position: new THREE.Vector3(x, EYE_HEIGHT, z) });
    this.label(label, x, height, z);
    this.markerHeight.set(id, height + 0.4);
  }

  private build() {
    this.scene.background = new THREE.Color(0x05070f);
    this.scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x39424e, 1.7));
    for (const [x, z] of [[-4, -3], [4, -3], [0, 4]]) {
      const lamp = new THREE.PointLight(0xffe2b8, 16);
      lamp.position.set(x, 3.4, z);
      this.scene.add(lamp);
      this.add(new THREE.BoxGeometry(1.4, 0.06, 0.4), this.glow(0xfff0d6), x, 3.97, z);
    }

    const size = HALF_ROOM * 2;
    this.add(new THREE.BoxGeometry(size, 0.2, size), floorMaterial(), 0, -0.1, 0);
    this.add(new THREE.BoxGeometry(size, 0.2, size), ceilingMaterial(), 0, 4.1, 0);
    const walls = wallMaterial('#667384');
    const sides = wallMaterial('#5b6776');
    for (const side of [-1, 1]) {
      // Turned instead of built thin along x, so the wall texture runs the right way.
      this.add(new THREE.BoxGeometry(size, 4, 0.2), sides, side * HALF_ROOM, 2, 0).rotation.y = Math.PI / 2;
      this.cylinder(0.12, size, 0x6b7785, side * 7.7, 3.6, 0).rotation.x = Math.PI / 2;
      for (const x of [-7.8, 7.8]) this.box(0.4, 4, 0.4, 0x6b7785, x, 2, side * 7.8);
    }
    this.add(new THREE.BoxGeometry(size, 4, 0.2), walls, 0, 2, -HALF_ROOM);
    // The wall behind has a doorway through to the serving bay.
    for (const x of [-4.6, 4.6]) this.add(new THREE.BoxGeometry(6.8, 4, 0.2), walls, x, 2, HALF_ROOM);
    this.box(2.4, 1, 0.2, 0x56616e, 0, 3.5, HALF_ROOM);
    for (const x of [-1.3, 1.3]) this.box(0.25, 3, 0.4, 0xb96f45, x, 1.5, HALF_ROOM);
    this.box(2.85, 0.2, 0.4, 0xb96f45, 0, 3.05, HALF_ROOM);
    this.label('Khoang phục vụ', 0, 3.45, 7.65);
    this.bay = new Bay(this.scene);    this.animateRoom = dressRoom(this.scene);
    this.marker.renderOrder = 10;
    this.marker.visible = false;
    this.scene.add(this.marker);

    // Airlock.
    this.box(2.2, 3.1, 0.2, 0x8d99a6, 0, 1.55, -7.85);
    this.box(1.8, 2.8, 0.1, 0x3f89aa, 0, 1.4, -7.72);
    this.box(0.04, 2.8, 0.02, 0x1d3f50, 0, 1.4, -7.66);
    this.add(new THREE.CircleGeometry(0.16, 24), this.glow(0x8ee6a8), 1.35, 1.6, -7.74);
    this.spot('airlock', 'Cửa khoang', 0, -7, 3.4);

    // Analysis table with a turning sample.
    this.box(1.3, 0.12, 2.8, 0x8d99a6, -6.8, 0.95, -2);
    for (const dz of [-1.2, 1.2]) this.box(1.1, 0.9, 0.16, 0x56616e, -6.8, 0.45, -2 + dz);
    this.hologram = this.add(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0x8fa4ff, wireframe: true }), -6.8, 1.55, -2);
    for (const dz of [-0.9, 0.8]) {
      this.cylinder(0.14, 0.4, 0x7d8fe0, -6.8, 1.2, -2 + dz);
      this.cylinder(0.08, 0.1, 0xdfe6ee, -6.8, 1.45, -2 + dz);
    }
    this.spot('lab', 'Bàn phân tích', -6.8, -2, 2.4);

    // Kitchen: stove, pot, steam and shelves.
    this.box(1.3, 1, 2.8, 0xa85f3c, 6.8, 0.5, -2);
    this.box(1.35, 0.08, 2.85, 0x2f3b48, 6.8, 1.04, -2);
    this.cylinder(0.42, 0.5, 0x8d99a6, 6.8, 1.33, -2.5);
    this.add(new THREE.CircleGeometry(0.38, 24), this.glow(0xd9a066), 6.8, 1.59, -2.5).rotation.x = -Math.PI / 2;
    this.add(new THREE.CircleGeometry(0.3, 24), this.glow(0xff8a4c), 6.8, 1.085, -1.2).rotation.x = -Math.PI / 2;
    const jars = [0x8ee6a8, 0xd9a066, 0xdfe8f0, 0xf08a8a, 0xc9a2f0, 0x9fbf5a];
    for (const y of [1.9, 2.5]) {
      this.box(0.4, 0.06, 2.6, 0x6b5a48, 7.7, y, -2);
      jars.forEach((color, i) => this.cylinder(0.11, 0.3, color, 7.7, y + 0.18, -3 + i * 0.4));
    }
    const vapor = new THREE.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.18 });
    this.steam = [0, 1, 2].map((i) => this.add(new THREE.SphereGeometry(0.16, 10, 8), vapor, 6.8, 1.8 + i * 0.3, -2.5));
    this.spot('kitchen', 'Bếp', 6.8, -2, 3);

    // Generator with a glowing core.
    this.cylinder(0.75, 0.4, 0x56616e, -6.6, 0.2, 4);
    this.cylinder(0.75, 0.3, 0x56616e, -6.6, 2.35, 4);
    this.core = this.add(new THREE.CylinderGeometry(0.42, 0.42, 1.8, 16), this.glow(0x7fd8ff), -6.6, 1.3, 4);
    this.corePower.position.set(-5.8, 1.4, 4);
    this.scene.add(this.corePower);
    this.spot('generator', 'Máy phát', -6.6, 4, 3);

    // Bunk.
    this.box(1.5, 0.45, 2.6, 0x6b5a48, 6.8, 0.23, 4);
    this.box(1.4, 0.22, 2.5, 0x52708c, 6.8, 0.56, 4);
    this.box(1.1, 0.18, 0.55, 0xdfe6ee, 6.8, 0.74, 4.85);
    this.spot('bunk', 'Giường nghỉ', 6.8, 4, 1.9);

    // Bulletin board with the day's order and decorations for sale.
    this.box(0.1, 1.5, 2.2, 0x6b5a48, -7.84, 1.9, 1.2);
    for (const [y, z, c] of [[2.2, 0.6, 0xdfe6ee], [1.7, 1.1, 0xf2b84b], [2.1, 1.7, 0x8ee6a8], [1.5, 1.8, 0xdfe6ee]]) this.box(0.02, 0.4, 0.34, c, -7.77, y, z);
    this.spot('board', 'Bảng tin', -7.4, 1.2, 3);

    this.spots.push({ id: 'counter', label: 'Quầy phục vụ', position: new THREE.Vector3(0, EYE_HEIGHT, 11) });
    this.label('Quầy phục vụ', 0, 3.05, 12.3);
    this.markerHeight.set('counter', 3.45);
  }

  /** The species still to be served today, the one at the counter first. */
  setQueue(queue: number[]) {
    this.bay.setQueue(queue);
  }

  setOrder(order: OrderCard | null) {
    this.bay.setOrder(order);
  }

  /** Puts the cooked dish on the counter, or clears it. */
  setDish(recipe: Recipe | null) {
    this.bay.setDish(recipe);
  }

  /** The customer leaves, with the dish if they took it, and the next ship moves up. */
  send(mishap: Mishap | null, takesDish: boolean, queue: number[]) {
    this.bay.send(mishap, takesDish, queue);
  }
  /** Shows every decoration the player owns. */
  setDecor(owned: string[]) {
    for (const [id, model] of this.decor) model.visible = owned.includes(id);
    for (const id of owned) {
      if (this.decor.has(id)) continue;
      const model = decorModel(id);
      this.decor.set(id, model);
      this.scene.add(model);
    }
  }

  /** Turns the player to look across the counter. */
  faceCustomer() {
    this.camera.lookAt(this.bay.focus);
  }
  /** Floats a marker over the place the current task needs. */
  setGoal(id: SpotId | null) {
    this.goal = id;
    const spot = this.spots.find((s) => s.id === id);
    this.marker.visible = spot !== undefined;
    if (spot) this.marker.position.set(spot.position.x, this.markerHeight.get(spot.id)!, spot.position.z);
  }

  /** The core dims as station energy runs out. */
  setEnergy(energy: number) {
    const level = 0.15 + (energy / 100) * 0.85;
    (this.core.material as THREE.MeshBasicMaterial).color.setHex(0x7fd8ff).multiplyScalar(level);
    this.corePower.intensity = 6 * level;
  }

  private resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /** The closest interactive spot within reach, if any. */
  nearby(): Spot | undefined {
    const p = this.camera.position;
    return this.spots
      .filter((s) => s.position.distanceTo(p) < REACH)
      .sort((a, b) => a.position.distanceTo(p) - b.position.distanceTo(p))[0];
  }

  release() {
    this.controls.unlock();
    this.keys.clear();
  }

  update(dt: number, canMove: boolean) {
    this.time += dt;
    this.animateRoom(this.time);
    this.controls.pointerSpeed = settings.look;
    if (this.goal) {
      this.marker.rotation.y += dt * 2;
      this.marker.position.y = this.markerHeight.get(this.goal)! + Math.sin(this.time * 3) * 0.08;
    }
    this.bay.update(dt, this.camera.position);
    this.hologram.rotation.y += dt;
    this.hologram.rotation.x += dt * 0.4;
    this.steam.forEach((puff, i) => {
      puff.position.y = 1.7 + ((this.time * 0.4 + i / 3) % 1) * 1.1;
    });
    if (!canMove) this.keys.clear();
    const axis = (plus: string, minus: string) => Number(this.keys.has(plus)) - Number(this.keys.has(minus));
    const forward = axis('KeyW', 'KeyS');
    const right = axis('KeyD', 'KeyA');
    const length = Math.hypot(forward, right);
    if (length > 0) {
      const p = this.camera.position;
      const { x, z } = p;
      this.controls.moveForward((forward / length) * SPEED * dt);
      this.controls.moveRight((right / length) * SPEED * dt);
      // Slide along whichever direction is still open.
      if (!walkable(p.x, p.z)) {
        if (walkable(p.x, z)) p.z = z;
        else if (walkable(x, p.z)) p.x = x;
        else p.set(x, p.y, z);
      }      for (const [x, z, halfW, halfD] of SOLIDS) {
        const dx = p.x - x;
        const dz = p.z - z;
        const overX = halfW - Math.abs(dx);
        const overZ = halfD - Math.abs(dz);
        if (overX <= 0 || overZ <= 0) continue;
        // Leave by the nearer side so the player slides along the furniture.
        if (overX < overZ) p.x += Math.sign(dx) * overX;
        else p.z += Math.sign(dz) * overZ;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
