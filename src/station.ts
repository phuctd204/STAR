import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { SPECIES } from './game.ts';

const HALF_ROOM = 7;
const EYE_HEIGHT = 1.7;
const SPEED = 4;
const REACH = 2.4;

export interface Spot {
  id: 'airlock' | 'lab' | 'kitchen' | 'counter';
  label: string;
  position: THREE.Vector3;
}

export class Station {
  private renderer = new THREE.WebGLRenderer({ antialias: true });
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(70, 1, 0.1, 100);
  private controls: PointerLockControls;
  private keys = new Set<string>();
  private spots: Spot[] = [];
  private customer = new THREE.Group();
  private skin = new THREE.MeshLambertMaterial();
  private nextSpecies = 0;
  private reaction = 0;
  private floating = false;

  constructor(parent: HTMLElement) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    parent.appendChild(this.renderer.domElement);
    this.controls = new PointerLockControls(this.camera, this.renderer.domElement);
    this.renderer.domElement.addEventListener('click', () => this.controls.lock());
    this.camera.position.set(0, EYE_HEIGHT, 3);
    this.build();
    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  private build() {
    this.scene.background = new THREE.Color(0x05080c);
    this.scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x39424e, 2));
    const lamp = new THREE.PointLight(0xffe2b8, 30);
    lamp.position.set(0, 3, 0);
    this.scene.add(lamp);

    const size = HALF_ROOM * 2;
    this.box(size, 0.2, size, 0x3a4450, 0, -0.1, 0);
    this.box(size, 4, 0.2, 0x56616e, 0, 2, -HALF_ROOM);
    this.box(size, 4, 0.2, 0x56616e, 0, 2, HALF_ROOM);
    this.box(0.2, 4, size, 0x4c5764, -HALF_ROOM, 2, 0);
    this.box(0.2, 4, size, 0x4c5764, HALF_ROOM, 2, 0);

    this.spot('airlock', 'Cửa khoang đổ bộ', 0x4fa3c7, 1.8, 2.8, 0.3, 0, 1.4, -6.8);
    this.spot('lab', 'Bàn phân tích', 0x7d8fe0, 1.2, 1, 2.6, -5.8, 0.5, 0);
    this.spot('kitchen', 'Bếp', 0xc9784f, 1.2, 1, 2.6, 5.8, 0.5, -2);
    this.spot('counter', 'Quầy phục vụ', 0x9c7a55, 4, 1.1, 0.8, 1.5, 0.55, 5);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.7, 4, 12), this.skin);
    body.position.y = 0.7;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), this.skin);
    head.position.y = 1.65;
    const eye = new THREE.MeshBasicMaterial({ color: 0x10151b });
    this.customer.add(body, head);
    for (const x of [-0.12, 0.12]) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eye);
      ball.position.set(x, 1.7, -0.29);
      this.customer.add(ball);
    }
    this.customer.position.set(1.5, 0, 6);
    this.scene.add(this.customer);
  }

  setCustomer(species: number) {
    this.nextSpecies = species;
    this.reaction = 0;
    this.floating = false;
    this.customer.position.y = 0;
    this.customer.scale.setScalar(species === 0 ? 0.9 : 1.1);
    this.skin.color.setHex(SPECIES[species].color);
  }

  /** Shows how the last dish went down, then lets the next customer in. */
  react(mishap: boolean, served: number, next: number) {
    this.nextSpecies = next;
    this.reaction = 2.5;
    // Species 0 turns purple after a bad dish, species 1 floats to the ceiling.
    this.floating = mishap && served === 1;
    if (mishap && served === 0) this.skin.color.setHex(0x9b5fd0);
  }

  private box(w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
  }

  private spot(id: Spot['id'], label: string, color: number, w: number, h: number, d: number, x: number, y: number, z: number) {
    this.box(w, h, d, color, x, y, z);
    this.spots.push({ id, label, position: new THREE.Vector3(x, EYE_HEIGHT, z) });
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

  /** Turns the player to look at the customer. */
  faceCustomer() {
    this.camera.lookAt(this.customer.position.x, 1.3, this.customer.position.z);
  }

  release() {
    this.controls.unlock();
    this.keys.clear();
  }

  update(dt: number, canMove: boolean) {
    if (this.reaction > 0) {
      this.reaction -= dt;
      if (this.floating) this.customer.position.y += dt * 0.7;
      if (this.reaction <= 0) this.setCustomer(this.nextSpecies);
    }
    if (!canMove) this.keys.clear();
    const axis = (plus: string, minus: string) => Number(this.keys.has(plus)) - Number(this.keys.has(minus));
    const forward = axis('KeyW', 'KeyS');
    const right = axis('KeyD', 'KeyA');
    const length = Math.hypot(forward, right);
    if (length > 0) {
      this.controls.moveForward((forward / length) * SPEED * dt);
      this.controls.moveRight((right / length) * SPEED * dt);
      const limit = HALF_ROOM - 0.6;
      const p = this.camera.position;
      p.x = THREE.MathUtils.clamp(p.x, -limit, limit);
      p.z = THREE.MathUtils.clamp(p.z, -limit, limit);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
