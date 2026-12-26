// Surfaces and set dressing for the station. Everything is drawn in code.
import * as THREE from 'three';

function canvasTexture(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A tile that repeats across a floor, wall or ceiling. */
function surface(width: number, height: number, repeat: number, paint: (c: CanvasRenderingContext2D) => void) {
  const map = canvasTexture(width, height, paint);
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.set(repeat, 1);
  map.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map });
}

function fill(c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

/** Speckles keep large flat areas from looking like plastic. */
function grain(c: CanvasRenderingContext2D, width: number, height: number) {
  for (let i = 0; i < (width * height) / 90; i++) fill(c, Math.random() < 0.5 ? '#ffffff0a' : '#00000018', Math.random() * width, Math.random() * height, 2, 2);
}

function plate(c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  fill(c, '#1b222b', x, y, w, h);
  fill(c, color, x + 3, y + 3, w - 6, h - 6);
  fill(c, '#ffffff14', x + 3, y + 3, w - 6, 2);
  for (const dx of [10, w - 14]) for (const dy of [10, h - 14]) fill(c, '#222a34', x + dx, y + dy, 4, 4);
}

export function floorMaterial() {
  const material = surface(256, 256, 8, (c) => {
    plate(c, '#465260', 0, 0, 256, 256);
    for (let x = 40; x < 216; x += 26) fill(c, '#ffffff08', x, 40, 12, 176);
    grain(c, 256, 256);
  });
  material.map!.wrapT = THREE.RepeatWrapping;
  material.map!.repeat.set(8, 8);
  return material;
}

export function ceilingMaterial() {
  const material = surface(256, 256, 8, (c) => {
    plate(c, '#323b47', 0, 0, 256, 256);
    grain(c, 256, 256);
  });
  material.map!.wrapT = THREE.RepeatWrapping;
  material.map!.repeat.set(8, 8);
  return material;
}

/** One two-metre bay of wall: panels above, a darker skirt below and an orange stripe between. */
export function wallMaterial(color: string) {
  return surface(256, 512, 8, (c) => {
    plate(c, color, 0, 0, 256, 300);
    fill(c, '#1b222b', 0, 300, 256, 22);
    fill(c, '#b96f45', 0, 305, 256, 8);
    plate(c, '#3b4552', 0, 322, 256, 190);
    for (let y = 440; y < 480; y += 12) fill(c, '#1b222b', 60, y, 136, 5);
    grain(c, 256, 512);
  });
}

function spaceView(planetSide: number) {
  return canvasTexture(620, 320, (c) => {
    fill(c, '#04060d', 0, 0, 620, 320);
    for (const [x, y, r, color] of [[180, 90, 210, '#3b2a6655'], [430, 230, 240, '#12566655'], [330, 40, 150, '#6a2f4a33']] as const) {
      const cloud = c.createRadialGradient(x, y, 0, x, y, r);
      cloud.addColorStop(0, color);
      cloud.addColorStop(1, '#00000000');
      fill(c, cloud as unknown as string, 0, 0, 620, 320);
    }
    for (let i = 0; i < 220; i++) fill(c, '#dfe8f0', Math.random() * 620, Math.random() * 320, Math.random() < 0.9 ? 1 : 2, 1);
    const x = planetSide > 0 ? 430 : 120;
    const y = planetSide > 0 ? 150 : 330;
    const r = planetSide > 0 ? 74 : 170;
    const body = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    body.addColorStop(0, planetSide > 0 ? '#8fd8f0' : '#e8b074');
    body.addColorStop(1, planetSide > 0 ? '#123a5c' : '#3d1d22');
    c.fillStyle = body;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    if (planetSide > 0) {
      c.strokeStyle = '#cfe6ff66';
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(x, y, r * 1.7, r * 0.35, -0.25, -0.2, Math.PI + 0.2);
      c.stroke();
    }
  });
}

/** A soft dark patch that sits furniture on the floor. */
function shadowMaterial() {
  const map = canvasTexture(64, 64, (c) => {
    const soft = c.createRadialGradient(32, 32, 6, 32, 32, 32);
    soft.addColorStop(0, '#000000aa');
    soft.addColorStop(1, '#00000000');
    fill(c, soft as unknown as string, 0, 0, 64, 64);
  });
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}

/** Adds the details to the room and returns what moves in it. */
export function dressRoom(scene: THREE.Scene): (time: number) => void {
  const materials = new Map<number, THREE.MeshLambertMaterial>();
  const add = (geometry: THREE.BufferGeometry, color: number | THREE.Material, x: number, y: number, z: number) => {
    let material = color;
    if (typeof material === 'number') {
      if (!materials.has(material)) materials.set(material, new THREE.MeshLambertMaterial({ color: material }));
      material = materials.get(material)!;
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, color: number, x: number, y: number, z: number) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  const cylinder = (r: number, h: number, color: number, x: number, y: number, z: number) => add(new THREE.CylinderGeometry(r, r, h, 16), color, x, y, z);
  const glow = (color: number) => new THREE.MeshBasicMaterial({ color });

  const shadow = shadowMaterial();
  const shadows = [[-6.8, -2, 2.4, 4], [6.8, -2, 2.4, 4], [-6.6, 4, 2.6, 2.6], [6.8, 4, 2.6, 3.8], [0, 5.2, 6.4, 2.2], [-1.6, 4.2, 1, 1], [0, 4.2, 1, 1], [1.6, 4.2, 1, 1]];
  for (const [x, z, w, d] of shadows) add(new THREE.PlaneGeometry(w, d), shadow, x, 0.012, z).rotation.x = -Math.PI / 2;

  // Windows onto space.
  for (const side of [-1, 1]) {
    const x = side * 4.5;
    box(3.4, 1.9, 0.08, 0x8d99a6, x, 2.2, -7.86);
    add(new THREE.PlaneGeometry(3.1, 1.6), new THREE.MeshBasicMaterial({ map: spaceView(side) }), x, 2.2, -7.81);
    box(0.06, 1.6, 0.04, 0x6b7785, x, 2.2, -7.79);
    box(3.6, 0.12, 0.3, 0x6b7785, x, 1.2, -7.75);
  }

  // Ceiling ribs.
  for (const z of [-5.5, 0.5, 6]) box(16, 0.18, 0.3, 0x4c5764, 0, 3.93, z);

  // Hazard stripes around the airlock.
  for (let i = 0; i < 9; i++) box(0.24, 0.02, 0.5, i % 2 ? 0x2f3b48 : 0xf2b84b, -0.96 + i * 0.24, 0.015, -7.35);
  for (const x of [-1.3, 1.3]) box(0.3, 3.3, 0.3, 0x56616e, x, 1.65, -7.8);

  // Crates and barrels against the walls.
  for (const [x, z, y, size] of [[-7.45, -7.45, 0.4, 0.8], [-6.65, -7.55, 0.3, 0.6], [-7.45, -7.45, 1.05, 0.5], [7.45, -7.45, 0.45, 0.9]]) {
    box(size, size, size, 0x8a6a45, x, y, z);
    box(size + 0.03, size * 0.12, size + 0.03, 0x5a4630, x, y, z);
  }
  for (const [x, z] of [[6.4, -7.5], [7.45, -6.3], [-7.5, 7.4]]) {
    cylinder(0.32, 0.95, 0x3f7a78, x, 0.48, z);
    for (const y of [0.2, 0.76]) cylinder(0.34, 0.06, 0x2f3b48, x, y, z);
  }

  // Screen above the analysis table.
  box(0.08, 1.1, 2, 0x2f3b48, -7.84, 2.1, -2);
  const bars = Array.from({ length: 9 }, (_, i) => add(new THREE.BoxGeometry(0.02, 1, 0.12), glow(0x8ee6a8), -7.78, 2.1, -2.8 + i * 0.2));

  // Extractor hood and hanging pans over the stove.
  add(new THREE.CylinderGeometry(0.25, 0.75, 0.5, 4), 0x8d99a6, 6.8, 2.85, -2.5).rotation.y = Math.PI / 4;
  box(0.3, 1, 0.3, 0x8d99a6, 6.8, 3.55, -2.5);
  box(0.05, 0.05, 1.2, 0x2f3b48, 6.3, 2.4, -0.9);
  for (const z of [-1.3, -0.9, -0.5]) {
    box(0.02, 0.3, 0.02, 0x2f3b48, 6.3, 2.22, z);
    cylinder(0.14, 0.05, 0x55606c, 6.3, 1.96, z).rotation.z = Math.PI / 2;
  }
  const flames = [0, 1, 2, 3, 4, 5].map((i) =>
    add(new THREE.ConeGeometry(0.05, 0.14, 6), glow(0x6fc7ff), 6.8 + Math.cos(i) * 0.3, 1.13, -2.5 + Math.sin(i) * 0.3),
  );

  // Rings turning around the generator core.
  const rings = [0.8, 1.35, 1.9].map((y) => {
    const ring = add(new THREE.TorusGeometry(0.58, 0.035, 8, 32), 0x8d99a6, -6.6, y, 4);
    ring.rotation.x = Math.PI / 2;
    return ring;
  });
  for (const dx of [-0.6, 0.6]) box(0.08, 2.2, 0.08, 0x56616e, -6.6 + dx, 1.25, 4);

  // Bunk headboard, blanket and reading lamp.
  box(1.55, 1, 0.12, 0x5a4630, 6.8, 0.6, 5.35);
  box(1.46, 0.06, 1.5, 0x8a3f4f, 6.8, 0.7, 3.5);
  box(0.4, 0.05, 1, 0x6b5a48, 7.75, 1.7, 4.4);
  add(new THREE.SphereGeometry(0.13, 12, 8), glow(0xffd08a), 7.7, 1.86, 4.7);

  // Counter front and the lamps above it.
  for (let x = -2; x <= 2; x += 0.5) box(0.06, 0.9, 0.03, 0x5a4630, x, 0.52, 4.79);
  for (const x of [-1.5, 1.5]) {
    cylinder(0.012, 0.9, 0x2f3b48, x, 3.55, 5.2);
    add(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true), new THREE.MeshLambertMaterial({ color: 0xb96f45, side: THREE.DoubleSide }), x, 3.05, 5.2);
    add(new THREE.SphereGeometry(0.08, 10, 8), glow(0xfff0d6), x, 2.97, 5.2);
  }
  // Shelf of bottles behind the customer.
  box(5, 0.08, 0.35, 0x6b5a48, 0, 2.05, 7.75);
  [0x8ee6a8, 0xf2b84b, 0xc9a2f0, 0x7fd8ff, 0xf08a8a].forEach((color, i) => {
    for (const x of [-2.1 + i * 0.28, 0.8 + i * 0.28]) {
      cylinder(0.09, 0.34, color, x, 2.26, 7.75);
      cylinder(0.035, 0.14, 0xdfe6ee, x, 2.5, 7.75);
    }
  });

  return (time) => {
    bars.forEach((bar, i) => (bar.scale.y = 0.15 + Math.abs(Math.sin(time * 1.7 + i * 0.8)) * 0.7));
    flames.forEach((flame, i) => (flame.scale.y = 0.8 + Math.sin(time * 18 + i * 2) * 0.3));
    rings.forEach((ring, i) => (ring.rotation.y = Math.sin(time * 1.2 + i) * 0.25));
  };
}
