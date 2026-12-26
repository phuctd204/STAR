import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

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

  release() {
    this.controls.unlock();
    this.keys.clear();
  }

  update(dt: number) {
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
