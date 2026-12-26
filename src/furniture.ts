// The big pieces of station furniture. Each is built facing +z and then turned to its wall.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DRINKS, INGREDIENTS, type Pot } from './game.ts';
import { hex } from './icons.ts';

/** A small toolkit for placing shapes inside one group. */
export function workshop(scene: THREE.Scene, x: number, z: number, turn = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = turn;
  scene.add(group);
  const materials = new Map<number, THREE.MeshLambertMaterial>();
  const add = (geometry: THREE.BufferGeometry, color: number | THREE.Material, px: number, py: number, pz: number, parent: THREE.Object3D = group) => {
    let material = color;
    if (typeof material === 'number') {
      if (!materials.has(material)) materials.set(material, new THREE.MeshLambertMaterial({ color: material }));
      material = materials.get(material)!;
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(px, py, pz);
    parent.add(mesh);
    return mesh;
  };
  return {
    group,
    add,
    box: (w: number, h: number, d: number, color: number | THREE.Material, px: number, py: number, pz: number, parent?: THREE.Object3D) =>
      add(new THREE.BoxGeometry(w, h, d), color, px, py, pz, parent),
    round: (w: number, h: number, d: number, color: number | THREE.Material, px: number, py: number, pz: number, radius = 0.06) =>
      add(new RoundedBoxGeometry(w, h, d, 3, radius), color, px, py, pz),
    tube: (r: number, h: number, color: number | THREE.Material, px: number, py: number, pz: number, sides = 20, parent?: THREE.Object3D) =>
      add(new THREE.CylinderGeometry(r, r, h, sides), color, px, py, pz, parent),
    ball: (r: number, color: number | THREE.Material, px: number, py: number, pz: number, parent?: THREE.Object3D) =>
      add(new THREE.SphereGeometry(r, 18, 12), color, px, py, pz, parent),
  };
}

export const glow = (color: number) => new THREE.MeshBasicMaterial({ color });

/** A flat picture, painted on a canvas that can be repainted later. */
export function painted(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { context: canvas.getContext('2d')!, texture, material: new THREE.MeshBasicMaterial({ map: texture }) };
}

/** The galley on the south wall: stove, wok, soup pot, hood and shelves. */
export function kitchen(scene: THREE.Scene) {
  const k = workshop(scene, 4.1, 7.35, Math.PI);
  const brass = 0xd9a441;
  const steel = 0x3a4452;

  k.round(3, 0.82, 0.95, 0xb4553a, 0, 0.53, 0, 0.12);
  k.box(2.8, 0.14, 0.8, 0x2a313c, 0, 0.07, 0);
  for (const x of [-0.95, 0, 0.95]) {
    k.round(0.82, 0.6, 0.05, 0xc96a48, x, 0.5, 0.48, 0.02);
    k.tube(0.022, 0.4, brass, x, 0.7, 0.54).rotation.z = Math.PI / 2;
  }
  k.round(3.16, 0.1, 1.06, steel, 0, 0.99, 0, 0.04);
  k.tube(0.028, 3.1, brass, 0, 0.92, 0.57).rotation.z = Math.PI / 2;

  // Tiles behind the stove.
  const tiles = painted(512, 192);
  const c = tiles.context;
  c.fillStyle = '#2b3a40';
  c.fillRect(0, 0, 512, 192);
  for (let row = 0; row < 6; row++) {
    for (let col = -1; col < 11; col++) {
      c.fillStyle = (row * 7 + col * 3) % 5 === 0 ? '#e8b46a' : (row + col) % 2 ? '#e9dfc6' : '#dccfb0';
      c.fillRect(col * 52 + (row % 2) * 26 + 2, row * 32 + 2, 48, 28);
    }
  }
  k.add(new THREE.PlaneGeometry(3.2, 1.2), tiles.material, 0, 1.64, -0.52);
  k.box(3.3, 0.08, 0.1, brass, 0, 2.27, -0.5);

  // Burners.
  const flames: THREE.Mesh[] = [];
  for (const x of [-0.8, 0.15]) {
    k.tube(0.34, 0.04, 0x1d222a, x, 1.06, 0);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      flames.push(k.add(new THREE.ConeGeometry(0.035, 0.13, 6), glow(i % 3 ? 0x6fc7ff : 0xffb03a), x + Math.cos(a) * 0.24, 1.12, Math.sin(a) * 0.24));
    }
  }
  // Wok with a wooden handle, and food tossing in it.
  const bowl = new THREE.SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38);
  k.add(bowl, new THREE.MeshLambertMaterial({ color: 0x555f6e, side: THREE.DoubleSide }), -0.8, 1.55, 0);
  k.tube(0.045, 0.42, 0x7a5233, -1.27, 1.34, 0.04).rotation.z = Math.PI / 2 - 0.2;
  const tossed = [0x8ee6a8, 0xf08a8a, 0xf2d35e, 0xd9a066, 0xdfe8f0].map((color, i) => k.ball(0.055, color, -0.95 + i * 0.075, 1.22, (i % 2) * 0.1 - 0.05));
  // Soup pot with its lid ajar.
  k.tube(0.3, 0.36, 0xc7ced8, 0.15, 1.3, 0);
  k.tube(0.32, 0.03, brass, 0.15, 1.48, 0);
  for (const side of [-1, 1]) k.add(new THREE.TorusGeometry(0.07, 0.018, 8, 16, Math.PI), brass, 0.15 + side * 0.31, 1.38, 0).rotation.z = -side * (Math.PI / 2);
  const lid = k.tube(0.31, 0.04, 0x9aa5b4, 0.24, 1.56, -0.04);
  lid.rotation.z = -0.22;
  k.ball(0.05, 0x2a313c, 0.25, 1.62, -0.04);
  const vapor = new THREE.MeshBasicMaterial({ color: 0xeef3f8, transparent: true, opacity: 0.16, depthWrite: false });
  const steam = [0, 1, 2, 3].map(() => k.ball(0.14, vapor, 0.05, 1.7, 0));

  // Cutting board, vegetables and a cleaver.
  k.round(0.72, 0.06, 0.55, 0xc99a5b, 1.05, 1.07, 0.1, 0.02);
  for (let i = 0; i < 7; i++) k.ball(0.05, [0x8ee6a8, 0xd9a066, 0xf08a8a][i % 3], 0.82 + (i % 4) * 0.09, 1.13, -0.02 + Math.floor(i / 4) * 0.11);
  k.box(0.2, 0.015, 0.14, 0xdfe6ee, 1.22, 1.11, 0.18).rotation.y = 0.5;
  k.box(0.16, 0.03, 0.04, 0x5a4630, 1.36, 1.12, 0.1).rotation.y = 0.5;

  // Bell-shaped brass hood.
  const bell = [new THREE.Vector2(0.95, 0), new THREE.Vector2(0.9, 0.08), new THREE.Vector2(0.5, 0.3), new THREE.Vector2(0.24, 0.6), new THREE.Vector2(0.18, 0.7)];
  const hood = k.add(new THREE.LatheGeometry(bell, 28), new THREE.MeshPhongMaterial({ color: brass, shininess: 60, side: THREE.DoubleSide }), -0.32, 2.45, -0.02);
  hood.scale.z = 0.56;
  k.tube(0.17, 0.9, 0x8d99a6, -0.32, 3.55, -0.02);
  k.add(new THREE.TorusGeometry(0.95, 0.03, 8, 40), 0x8f6a2a, -0.32, 2.46, -0.02).rotation.x = Math.PI / 2;

  // Shelf of corked jars and hanging ladles.
  k.box(0.9, 0.06, 0.34, 0x6b4a32, 1.15, 2.45, -0.35);
  [0x8ee6a8, 0xd9a066, 0xf08a8a, 0xc9a2f0].forEach((color, i) => {
    k.tube(0.09, 0.22, color, 0.84 + i * 0.21, 2.59, -0.35);
    k.tube(0.07, 0.06, 0x8a6a45, 0.84 + i * 0.21, 2.73, -0.35);
  });
  k.tube(0.015, 0.9, 0x2a313c, 1.1, 2.12, -0.44).rotation.z = Math.PI / 2;
  for (const x of [0.8, 1.1, 1.4]) {
    k.tube(0.012, 0.36, 0xc7ced8, x, 1.93, -0.43);
    k.ball(0.07, 0xc7ced8, x, 1.72, -0.43).scale.z = 0.6;
  }

  const light = new THREE.PointLight(0xffb870, 4, 4);
  light.position.set(-0.3, 2.2, 0.3);
  k.group.add(light);

  return (time: number) => {
    flames.forEach((f, i) => (f.scale.y = 0.85 + Math.sin(time * 17 + i * 2.1) * 0.35));
    tossed.forEach((bit, i) => (bit.position.y = 1.22 + Math.max(0, Math.sin(time * 5 + i)) * 0.12));
    steam.forEach((puff, i) => {
      const t = (time * 0.35 + i / 4) % 1;
      puff.position.set(0.12 + Math.sin(time + i) * 0.08, 1.65 + t * 0.75, 0);
      puff.scale.setScalar(0.6 + t);
    });
  };
}

/** The research console: a glass specimen dome between two desks, under three screens. */
export function analyzer(scene: THREE.Scene) {
  const a = workshop(scene, -6.8, -2, Math.PI / 2);
  const shell = 0xdfe5ee;
  const dark = 0x2c3442;
  const cyan = 0x6fe3ff;

  a.tube(0.62, 0.18, dark, 0, 0.09, 0, 6);
  a.tube(0.32, 0.7, 0x8d99a6, 0, 0.52, 0, 6);
  a.tube(0.66, 0.16, shell, 0, 0.93, 0, 24);
  a.add(new THREE.TorusGeometry(0.6, 0.025, 8, 48), glow(cyan), 0, 1.02, 0).rotation.x = Math.PI / 2;
  const glass = new THREE.MeshPhongMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.18, shininess: 120, depthWrite: false });
  a.add(new THREE.SphereGeometry(0.52, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 1.4, 0);
  a.add(new THREE.CylinderGeometry(0.52, 0.52, 0.4, 32, 1, true), glass, 0, 1.2, 0);
  a.ball(0.06, dark, 0, 1.94, 0);
  const specimen = a.add(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0x9fb4ff, wireframe: true }), 0, 1.42, 0);
  const core = a.ball(0.09, glow(0xbff4ff), 0, 1.42, 0);
  const rings = [0.36, 0.43].map((r) => a.add(new THREE.TorusGeometry(r, 0.012, 8, 40), glow(cyan), 0, 1.42, 0));

  const desks = [-1.08, 1.08];
  const readouts = desks.map((x) => {
    a.round(0.82, 0.86, 0.72, shell, x, 0.43, -0.12, 0.1);
    a.box(0.66, 0.1, 0.02, 0xf2b84b, x, 0.55, 0.25);
    a.round(0.86, 0.08, 0.78, dark, x, 0.9, -0.12, 0.03);
    const screen = painted(256, 160);
    const panel = a.add(new THREE.PlaneGeometry(0.56, 0.34), screen.material, x, 1.0, 0.04);
    panel.rotation.x = -Math.PI / 2 + 0.45;
    return screen;
  });
  // Test tubes on the left desk.
  a.box(0.6, 0.06, 0.14, 0x8a6a45, -1.08, 0.98, -0.36);
  [0x8ee6a8, 0xf08a8a, 0xc9a2f0, 0xf2d35e, 0x7fd8ff].forEach((color, i) => {
    a.tube(0.032, 0.16 + (i % 3) * 0.04, color, -1.32 + i * 0.12, 1.08 + (i % 3) * 0.02, -0.36);
    a.tube(0.042, 0.3, glass, -1.32 + i * 0.12, 1.13, -0.36);
  });
  // A jointed arm on the right desk, holding a probe over the dome.
  a.tube(0.09, 0.1, dark, 1.3, 0.98, -0.34);
  const arm = new THREE.Group();
  arm.position.set(1.3, 1.02, -0.34);
  a.group.add(arm);
  a.tube(0.035, 0.7, 0x8d99a6, 0, 0.35, 0, 10, arm);
  a.ball(0.06, 0xf2b84b, 0, 0.7, 0, arm);
  const fore = a.tube(0.028, 0.62, 0x8d99a6, -0.27, 0.8, 0.09, 10, arm);
  fore.rotation.z = 1.2;
  a.add(new THREE.ConeGeometry(0.04, 0.16, 10), 0xf2b84b, -0.57, 0.83, 0.18, arm).rotation.z = Math.PI;

  // Screens on the wall.
  const wall = painted(512, 256);
  for (const [x, w, h, y] of [[0, 1.5, 0.8, 2.45], [-1.14, 0.62, 0.55, 2.2], [1.14, 0.62, 0.55, 2.2]]) {
    a.round(w + 0.12, h + 0.12, 0.07, dark, x, y, -1.06, 0.03);
    a.add(new THREE.PlaneGeometry(w, h), x === 0 ? wall.material : readouts[x < 0 ? 0 : 1].material, x, y, -1.02);
  }
  const light = new THREE.PointLight(cyan, 3, 3.5);
  light.position.set(0, 1.7, 0.2);
  a.group.add(light);

  let drawn = -1;
  return (time: number) => {
    specimen.rotation.set(time * 0.4, time, 0);
    core.scale.setScalar(0.8 + Math.sin(time * 4) * 0.2);
    rings[0].rotation.set(time * 0.9, time * 0.5, 0);
    rings[1].rotation.set(-time * 0.6, 0, time * 0.8);
    arm.rotation.y = Math.sin(time * 0.6) * 0.35;
    // Canvas uploads are costly, so the screens refresh a few times a second.
    const tick = Math.floor(time * 8);
    if (tick === drawn) return;
    drawn = tick;
    const w = wall.context;
    w.fillStyle = '#06141c';
    w.fillRect(0, 0, 512, 256);
    w.strokeStyle = '#12404f';
    w.lineWidth = 2;
    for (let x = 32; x < 512; x += 48) w.strokeRect(x, 0, 0.5, 256);
    w.strokeStyle = '#8ee6a8';
    w.lineWidth = 4;
    w.beginPath();
    for (let x = 0; x <= 512; x += 8) w.lineTo(x, 80 + Math.sin(x * 0.04 + time * 3) * 34 * Math.sin(x * 0.011 + time));
    w.stroke();
    for (let i = 0; i < 14; i++) {
      const height = 20 + Math.abs(Math.sin(time * 1.4 + i * 0.7)) * 80;
      w.fillStyle = i % 5 === 0 ? '#f2b84b' : '#6fe3ff';
      w.fillRect(24 + i * 34, 236 - height, 22, height);
    }
    wall.texture.needsUpdate = true;
    readouts.forEach((screen, side) => {
      const s = screen.context;
      s.fillStyle = '#071820';
      s.fillRect(0, 0, 256, 160);
      s.strokeStyle = '#6fe3ff';
      s.lineWidth = 5;
      for (let r = 20; r <= 60; r += 20) {
        s.beginPath();
        s.arc(side ? 80 : 176, 80, r, time * (side ? 1 : -1) + r, time * (side ? 1 : -1) + r + 4.2);
        s.stroke();
      }
      s.fillStyle = '#8ee6a8';
      for (let i = 0; i < 5; i++) s.fillRect(side ? 160 : 16, 28 + i * 24, 30 + ((i * 29 + tick * 3) % 50), 9);
      screen.texture.needsUpdate = true;
    });
  };
}

/** The coin symbol from the HUD, drawn on a canvas with its amount centred on x. */
export function coinAmount(c: CanvasRenderingContext2D, amount: number, x: number, y: number, size: number, color: string) {
  c.font = `700 ${size}px "Baloo 2", system-ui, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  const r = size * 0.34;
  const width = c.measureText(String(amount)).width;
  c.fillText(String(amount), x + r + 4, y);
  const cx = x - width / 2 - 6;
  c.strokeStyle = color;
  c.lineWidth = Math.max(3, size * 0.08);
  c.beginPath();
  c.arc(cx, y, r, 0, Math.PI * 2);
  c.moveTo(cx, y + r * 0.55);
  c.lineTo(cx, y - r * 0.5);
  c.moveTo(cx - r * 0.4, y - r * 0.1);
  c.lineTo(cx, y - r * 0.5);
  c.lineTo(cx + r * 0.4, y - r * 0.1);
  c.stroke();
}

export interface Notice {
  /** Colour of the ingredient today's delivery asks for. */
  color: number;
  item: string;
  count: number;
  reward: number;
  done: boolean;
  special: string;
  stars: number;
}

/** A cork board in a roofed wooden frame, with the day's notices pinned to it. */
export function noticeBoard(scene: THREE.Scene) {
  const b = workshop(scene, -7.86, 1.2, Math.PI / 2);
  const wood = 0x8a5a36;
  const cork = painted(768, 544);
  b.add(new THREE.PlaneGeometry(2.2, 1.56), cork.material, 0, 1.85, 0.05);
  for (const y of [1.0, 2.7]) b.round(2.46, 0.14, 0.14, wood, 0, y, 0.07, 0.05);
  for (const x of [-1.17, 1.17]) {
    b.round(0.14, 1.84, 0.14, wood, x, 1.85, 0.07, 0.05);
    b.tube(0.05, 1, wood, x, 0.5, 0.07);
    b.ball(0.08, 0xd9a441, x, 2.82, 0.07);
  }
  for (const side of [-1, 1]) {
    const roof = b.round(1.34, 0.08, 0.42, 0xb4553a, side * 0.64, 2.92, 0.17, 0.02);
    roof.rotation.z = side * -0.14;
  }
  for (const x of [-0.7, 0.7]) {
    b.tube(0.015, 0.22, 0x2a313c, x, 2.82, 0.3);
    b.ball(0.06, glow(0xffdca0), x, 2.68, 0.3);
  }

  let shown = '';
  let last: Notice | null = null;
  const paint = (info: Notice) => {
    const c = cork.context;
    const text = (words: string, x: number, y: number, size: number, color: string, width = 300) => {
      c.font = `700 ${size}px "Baloo 2", system-ui, sans-serif`;
      c.fillStyle = color;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(words, x, y, width);
    };
    c.fillStyle = '#b98a55';
    c.fillRect(0, 0, 768, 544);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#8f653a66' : '#dcb07855';
      c.fillRect((i * 97) % 768, (i * 211 + i * i) % 544, 3, 3);
    }
    const note = (x: number, y: number, w: number, h: number, tilt: number, paper: string, pin: string, draw: () => void) => {
      c.save();
      c.translate(x, y);
      c.rotate(tilt);
      c.fillStyle = '#00000033';
      c.fillRect(-w / 2 + 6, -h / 2 + 9, w, h);
      c.fillStyle = paper;
      c.fillRect(-w / 2, -h / 2, w, h);
      draw();
      c.fillStyle = pin;
      for (const px of pin === 'corners' ? [] : [0]) {
        c.beginPath();
        c.arc(px, -h / 2 + 16, 12, 0, Math.PI * 2);
        c.fill();
      }
      if (pin === 'corners') {
        c.fillStyle = '#d9a441';
        for (const px of [-w / 2 + 18, w / 2 - 18]) {
          c.beginPath();
          c.arc(px, 0, 9, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    };
    note(384, 54, 330, 76, 0, '#3b2c1c', 'corners', () => text('BẢNG TIN', 0, 6, 46, '#f3e6cc'));
    note(205, 300, 300, 330, -0.04, '#f6ecd2', '#d0483a', () => {
      text(info.done ? 'ĐÃ GIAO' : 'ĐƠN HÔM NAY', 0, -108, 36, info.done ? '#3f8f5c' : '#3b2c1c');
      c.fillStyle = hex(info.color);
      c.beginPath();
      c.arc(0, -30, 46, 0, Math.PI * 2);
      c.fill();
      text(`${info.item} × ${info.count}`, 0, 54, 34, '#3b2c1c', 270);
      coinAmount(c, info.reward, 0, 112, 46, '#a8741f');
    });
    note(555, 218, 340, 190, 0.035, '#ffd98a', '#3f89aa', () => {
      text('MÓN CỦA NGÀY', 0, -40, 30, '#8a4b12');
      text(info.special, 0, 12, 40, '#3b2c1c', 310);
      text('giá × 1,5', 0, 60, 30, '#8a4b12');
    });
    note(560, 432, 300, 130, -0.025, '#d8ecd6', '#7d5fb0', () => {
      text('Uy tín quán', 0, -20, 28, '#3b2c1c');
      for (let i = 0; i < 5; i++) {
        c.fillStyle = i < info.stars ? '#e0962a' : '#9fb0a0';
        c.beginPath();
        for (let p = 0; p < 10; p++) {
          const r = p % 2 ? 10 : 23;
          const angle = -Math.PI / 2 + (p * Math.PI) / 5;
          c.lineTo(-104 + i * 52 + Math.cos(angle) * r, 28 + Math.sin(angle) * r);
        }
        c.fill();
      }
    });
    cork.texture.needsUpdate = true;
  };
  // Painted text needs the game's font, which may still be loading.
  void document.fonts.load('700 40px "Baloo 2"').then(() => last && paint(last));

  return (info: Notice) => {
    const key = JSON.stringify(info);
    if (key === shown) return;
    shown = key;
    last = info;
    paint(info);
  };
}

/** A hydroponic rack with four pots under grow lights. */
export function garden(scene: THREE.Scene) {
  const g = workshop(scene, 7.4, 3.6, -Math.PI / 2);
  const frame = 0x6b7785;
  for (const x of [-1.05, 1.05]) for (const z of [-0.3, 0.3]) g.box(0.07, 2.3, 0.07, frame, x, 1.15, z);
  for (const y of [0.5, 1.45, 2.3]) g.round(2.2, 0.07, 0.72, 0x39424f, 0, y, 0, 0.02);
  for (const y of [1.39, 2.24]) g.box(1.9, 0.04, 0.12, glow(0xff9ae0), 0, y, 0);
  g.tube(0.14, 0.5, new THREE.MeshPhongMaterial({ color: 0x6fc7ff, transparent: true, opacity: 0.6 }), 0.86, 0.27, 0);
  const light = new THREE.PointLight(0xff9ae0, 2.5, 3);
  light.position.set(0, 1.9, 0.5);
  g.group.add(light);

  const places = [[-0.52, 0.535], [0.52, 0.535], [-0.52, 1.485], [0.52, 1.485]];
  const pots = places.map(([x, y]) => {
    const spot = new THREE.Group();
    spot.position.set(x, y, 0.02);
    g.group.add(spot);
    return spot;
  });
  let shown = '';

  return (planted: (Pot | null)[], unlocked: number, day: number) => {
    const key = `${JSON.stringify(planted)}|${unlocked}|${day}`;
    if (key === shown) return;
    shown = key;
    pots.forEach((spot, i) => {
      spot.clear();
      if (i >= unlocked) {
        g.box(0.6, 0.06, 0.45, 0x2a313c, 0, 0.03, 0, spot);
        return;
      }
      g.add(new THREE.CylinderGeometry(0.24, 0.18, 0.2, 16), 0xa85f3c, 0, 0.1, 0, spot);
      g.tube(0.22, 0.03, 0x4a3526, 0, 0.2, 0, 16, spot);
      const pot = planted[i];
      if (!pot) return;
      const grown = day > pot.day;
      const height = grown ? 0.42 : 0.14;
      const color = INGREDIENTS[pot.kind].color;
      for (let n = 0; n < (grown ? 7 : 3); n++) {
        const angle = n * 2.4;
        const lean = 0.06 + (n % 3) * 0.04;
        const stem = g.tube(0.012, height, 0x5fae7a, Math.cos(angle) * lean, 0.21 + height / 2, Math.sin(angle) * lean, 6, spot);
        stem.rotation.set(Math.sin(angle) * 0.25, 0, -Math.cos(angle) * 0.25);
        g.ball(grown ? 0.065 : 0.03, grown ? glow(color) : 0x8fd0a0, Math.cos(angle) * lean * 2.1, 0.22 + height, Math.sin(angle) * lean * 2.1, spot);
      }
    });
  };
}

/** A paper cup with a drink in it. */
export function cupModel(color: number) {
  const g = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    g.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(0.11, 0.08, 0.26, 20), new THREE.MeshLambertMaterial({ color: 0xf3ead2 }), 0.13);
  add(new THREE.CylinderGeometry(0.103, 0.103, 0.01, 20), glow(color), 0.262);
  add(new THREE.CylinderGeometry(0.099, 0.092, 0.08, 20), new THREE.MeshLambertMaterial({ color }), 0.13);
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8), new THREE.MeshLambertMaterial({ color: 0xd0483a }), 0.34).rotation.z = 0.25;
  return g;
}

/** The drink machine in the serving bay: three tanks over three taps. */
export function drinkMachine(scene: THREE.Scene, x: number, z: number) {
  const w = workshop(scene, x, z);
  w.round(1.4, 0.9, 0.62, 0x2f6b6a, 0, 0.47, 0, 0.1);
  w.round(1.5, 0.08, 0.72, 0x3a4452, 0, 0.96, 0, 0.03);
  w.round(1.4, 0.62, 0.16, 0x2a313c, 0, 1.33, -0.24, 0.05);
  w.round(1.46, 0.14, 0.52, 0xd9a441, 0, 1.68, -0.08, 0.05);
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.18, depthWrite: false });
  const liquids: THREE.Mesh[] = [];
  DRINKS.forEach((drink, i) => {
    const px = -0.46 + i * 0.46;
    w.tube(0.17, 0.44, glass, px, 1.97, -0.08);
    liquids.push(w.tube(0.15, 0.34, new THREE.MeshLambertMaterial({ color: drink.color, emissive: drink.color, emissiveIntensity: 0.35 }), px, 1.93, -0.08));
    w.tube(0.18, 0.05, 0xd9a441, px, 2.21, -0.08);
    w.tube(0.025, 0.16, 0x8d99a6, px, 1.56, 0.06);
    w.ball(0.045, glow(drink.color), px, 1.34, -0.14);
  });
  for (const px of [-0.46, 0, 0.46]) w.tube(0.13, 0.02, 0x8d99a6, px, 1.01, 0.1);
  const spare = cupModel(0xdfe8f0);
  spare.position.set(0.64, 1.0, 0.18);
  spare.scale.setScalar(0.8);
  w.group.add(spare);
  return (time: number) => liquids.forEach((m, i) => (m.scale.y = 1 + Math.sin(time * 2 + i * 2) * 0.04));
}

