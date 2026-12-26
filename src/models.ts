// Low-poly models for the station, built from basic shapes.
import * as THREE from 'three';
import { INGREDIENTS, SPECIES } from './game.ts';
import type { Recipe } from './recipes.ts';

function part(group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material | number, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, typeof material === 'number' ? new THREE.MeshLambertMaterial({ color: material }) : material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function eyes(group: THREE.Group, gap: number, y: number, z: number, size: number) {
  const material = new THREE.MeshBasicMaterial({ color: 0x10151b });
  for (const x of [-gap, gap]) part(group, new THREE.SphereGeometry(size, 8, 8), material, x, y, z);
}

/** One silhouette per species, facing the player. `skin` carries the body colour. */
export function customerModel(species: number, skin: THREE.MeshLambertMaterial): THREE.Group {
  const g = new THREE.Group();
  skin.color.setHex(SPECIES[species].color);
  const sphere = (r: number) => new THREE.SphereGeometry(r, 16, 12);
  const capsule = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 4, 12);

  if (species === 0) {
    // Nebula dwarf: round, with glowing antennae.
    part(g, sphere(0.45), skin, 0, 1.15, 0);
    part(g, sphere(0.36), skin, 0, 1.75, 0);
    for (const x of [-0.18, 0.18]) {
      part(g, new THREE.CylinderGeometry(0.02, 0.02, 0.35, 6), skin, x, 2.2, 0);
      part(g, sphere(0.07), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), x, 2.4, 0);
    }
    eyes(g, 0.14, 1.8, -0.33, 0.075);
  } else if (species === 1) {
    // Ore miner: blocky, with a helmet lamp.
    part(g, new THREE.BoxGeometry(0.95, 0.85, 0.55), skin, 0, 1.15, 0);
    part(g, new THREE.BoxGeometry(0.65, 0.5, 0.5), skin, 0, 1.85, 0);
    part(g, new THREE.CylinderGeometry(0.38, 0.42, 0.2, 12), 0x5a6470, 0, 2.18, 0);
    part(g, sphere(0.09), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 0, 2.18, -0.4);
    for (const x of [-0.62, 0.62]) part(g, capsule(0.14, 0.4), skin, x, 1.2, 0);
    eyes(g, 0.15, 1.88, -0.26, 0.055);
  } else if (species === 2) {
    // Thin-winged traveller: slender, with two wings.
    part(g, capsule(0.24, 0.8), skin, 0, 1.2, 0);
    part(g, sphere(0.28), skin, 0, 2.0, 0);
    const wing = new THREE.MeshLambertMaterial({ color: 0xf6ecc4, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const mesh = part(g, new THREE.CircleGeometry(0.55, 24), wing, side * 0.6, 1.6, 0.15);
      mesh.scale.set(0.7, 1.3, 1);
      mesh.rotation.z = side * -0.5;
    }
    eyes(g, 0.11, 2.03, -0.26, 0.06);
  } else if (species === 3) {
    // Night scholar: tall hood and spectacles.
    part(g, new THREE.ConeGeometry(0.6, 1.3, 16), skin, 0, 1.15, 0);
    part(g, sphere(0.32), skin, 0, 1.95, 0);
    part(g, new THREE.ConeGeometry(0.38, 0.55, 16), 0x3d356b, 0, 2.38, 0);
    for (const x of [-0.13, 0.13]) part(g, new THREE.TorusGeometry(0.1, 0.015, 8, 20), 0xdfe6ee, x, 1.98, -0.32);
    eyes(g, 0.13, 1.98, -0.3, 0.045);
  } else if (species === 5) {
    // Retired robot: drum body, screen face, one bent antenna.
    part(g, new THREE.CylinderGeometry(0.4, 0.46, 0.9, 16), skin, 0, 1.1, 0);
    part(g, new THREE.BoxGeometry(0.7, 0.55, 0.5), skin, 0, 1.9, 0);
    part(g, new THREE.BoxGeometry(0.52, 0.32, 0.02), new THREE.MeshBasicMaterial({ color: 0x0d2a22 }), 0, 1.9, -0.26);
    for (const x of [-0.12, 0.12]) part(g, new THREE.BoxGeometry(0.09, 0.09, 0.02), new THREE.MeshBasicMaterial({ color: 0x8ee6a8 }), x, 1.92, -0.28);
    part(g, new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), 0x5a6470, 0.12, 2.35, 0).rotation.z = -0.5;
    part(g, sphere(0.07), new THREE.MeshBasicMaterial({ color: 0xf07a6a }), 0.22, 2.52, 0);
    for (const x of [-0.56, 0.56]) part(g, capsule(0.09, 0.5), 0x6b7785, x, 1.15, 0);
  } else if (species === 6) {
    // Drifting jelly: a dome with trailing tentacles.
    part(g, new THREE.SphereGeometry(0.52, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), skin, 0, 1.65, 0);
    part(g, new THREE.CylinderGeometry(0.52, 0.44, 0.16, 20), skin, 0, 1.58, 0);
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const arm = part(g, capsule(0.045, 0.8), skin, Math.cos(angle) * 0.28, 1.05, Math.sin(angle) * 0.28);
      arm.rotation.set(Math.sin(angle) * 0.2, 0, -Math.cos(angle) * 0.2);
    }
    eyes(g, 0.16, 1.85, -0.45, 0.07);
  } else {
    // Ember merchant: broad, horned, with a tail of scales.
    part(g, capsule(0.45, 0.5), skin, 0, 1.15, 0);
    part(g, sphere(0.34), skin, 0, 1.95, 0);
    for (const side of [-1, 1]) {
      const horn = part(g, new THREE.ConeGeometry(0.09, 0.4, 8), 0xf2e9d8, side * 0.24, 2.3, 0);
      horn.rotation.z = side * -0.45;
    }
    for (let i = 0; i < 3; i++) part(g, new THREE.ConeGeometry(0.12, 0.22, 4), 0x7a2a20, 0, 1.6 - i * 0.3, 0.46);
    eyes(g, 0.13, 2.0, -0.31, 0.06);
  }
  return g;
}

/** A serving of the recipe: its vessel, topped in the colours of what went into it. */
export function dishModel({ needs, vessel }: Recipe): THREE.Group {
  const g = new THREE.Group();
  const tall = vessel === 'cup' || vessel === 'sundae';
  if (vessel === 'bowl') part(g, new THREE.CylinderGeometry(0.3, 0.17, 0.18, 20), 0xdfe6ee, 0, 0.09, 0);
  else if (tall) part(g, new THREE.CylinderGeometry(0.19, 0.12, 0.34, 20), 0xbfd4e6, 0, 0.17, 0);
  else part(g, new THREE.CylinderGeometry(0.34, 0.26, 0.05, 24), 0xdfe6ee, 0, 0.03, 0);
  const top = tall ? 0.38 : vessel === 'bowl' ? 0.21 : 0.11;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const spread = tall ? 0.09 : 0.14;
    const color = INGREDIENTS[needs[i % needs.length]].color;
    part(g, new THREE.SphereGeometry(vessel === 'bun' ? 0.1 : 0.065, 10, 8), color, Math.cos(angle) * spread, top, Math.sin(angle) * spread);
  }
  if (vessel === 'bun') part(g, new THREE.SphereGeometry(0.2, 16, 12), 0xf1dcae, 0, 0.16, 0).scale.y = 0.7;
  return g;
}
/** A takeaway box, lid closed, with a band in the colours of the dish. */
export function parcelModel({ needs }: Recipe): THREE.Group {
  const g = new THREE.Group();
  part(g, new THREE.BoxGeometry(0.56, 0.3, 0.46), 0xd2a679, 0, 0.15, 0);
  part(g, new THREE.BoxGeometry(0.6, 0.07, 0.5), 0xbd8f61, 0, 0.33, 0);
  part(g, new THREE.BoxGeometry(0.14, 0.012, 0.51), INGREDIENTS[needs[0]].color, 0, 0.372, 0);
  part(g, new THREE.CylinderGeometry(0.09, 0.09, 0.012, 20), 0xf07a6a, 0.16, 0.375, 0.08);
  return g;
}

export function decorModel(id: string): THREE.Group {
  const g = new THREE.Group();
  const glow = (color: number) => new THREE.MeshBasicMaterial({ color });
  if (id === 'rug') {
    part(g, new THREE.BoxGeometry(4.4, 0.02, 2.2), 0x8a3f4f, 0, 0.02, 10.4);
    part(g, new THREE.BoxGeometry(3.6, 0.02, 1.5), 0xd9a066, 0, 0.03, 10.4);
    part(g, new THREE.BoxGeometry(2.8, 0.02, 0.9), 0x8a3f4f, 0, 0.04, 10.4);
  } else if (id === 'plant') {
    for (const x of [-5.2, 5.2]) {
      part(g, new THREE.CylinderGeometry(0.32, 0.24, 0.5, 12), 0xa85f3c, x, 0.25, 11.8);
      for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * Math.PI * 2;
        const leaf = part(g, new THREE.ConeGeometry(0.1, 0.9, 6), 0x5fae7a, x + Math.cos(angle) * 0.16, 0.85, 11.8 + Math.sin(angle) * 0.16);
        leaf.rotation.set(Math.sin(angle) * 0.45, 0, -Math.cos(angle) * 0.45);
      }
    }
  } else if (id === 'lantern') {
    for (const [i, x] of [-1.8, 0, 1.8].entries()) {
      part(g, new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), 0x2f3b48, x, 3.7, 10.8);
      part(g, new THREE.SphereGeometry(0.24, 16, 12), glow([0xff9a62, 0xffd08a, 0xff9a62][i]), x, 3.2, 10.8).scale.y = 1.2;
    }
    const light = new THREE.PointLight(0xffc890, 3, 6);
    light.position.set(0, 3, 10.5);
    g.add(light);
  } else if (id === 'jukebox') {
    part(g, new THREE.BoxGeometry(0.9, 1.5, 0.6), 0x7a3f58, -5.3, 0.75, 14.8);
    part(g, new THREE.CylinderGeometry(0.45, 0.45, 0.6, 20, 1, false, 0, Math.PI), 0x7a3f58, -5.3, 1.5, 14.8).rotation.set(0, Math.PI / 2, Math.PI / 2);
    part(g, new THREE.BoxGeometry(0.6, 0.35, 0.02), glow(0xffd08a), -5.3, 1.25, 14.49);
  } else {
    part(g, new THREE.BoxGeometry(1.8, 0.8, 0.7), 0x56616e, 4.9, 0.4, 14.8);
    part(g, new THREE.BoxGeometry(1.7, 0.9, 0.6), new THREE.MeshLambertMaterial({ color: 0x6fc7e8, transparent: true, opacity: 0.35 }), 4.9, 1.26, 14.8);
    for (let i = 0; i < 5; i++) {
      part(g, new THREE.ConeGeometry(0.07, 0.2, 6), [0xf2b84b, 0xf08a8a, 0x8ee6a8][i % 3], 4.3 + i * 0.3, 1.05 + (i % 3) * 0.18, 14.8).rotation.z = Math.PI / 2;
    }
  }
  return g;
}
