import * as Phaser from 'phaser';
import { drawActors } from './art.ts';
import { INGREDIENTS, PLANETS } from './game.ts';

type Paint = (g: Phaser.GameObjects.Graphics) => void;

/** One shape per ingredient, drawn in a 32 by 32 box. */
const ITEM_SHAPES: ((g: Phaser.GameObjects.Graphics, color: number) => void)[] = [
  (g, c) => {
    g.lineStyle(4, c).lineBetween(16, 30, 10, 6).lineBetween(16, 30, 22, 8).lineBetween(16, 30, 16, 14);
    g.fillStyle(c).fillCircle(10, 6, 4).fillCircle(22, 8, 4).fillCircle(16, 13, 3);
  },
  (g, c) => {
    g.fillStyle(0xe9dcc6).fillRect(13, 15, 6, 14);
    g.fillStyle(c).slice(16, 17, 14, Math.PI, 0).fillPath();
  },
  (g, c) => {
    g.fillStyle(c).fillTriangle(16, 2, 9, 28, 23, 28);
    g.fillTriangle(6, 12, 2, 28, 12, 28).fillTriangle(26, 10, 19, 28, 30, 28);
  },
  (g, c) => {
    g.lineStyle(5, c).lineBetween(8, 30, 14, 4).lineBetween(16, 30, 24, 6).lineBetween(22, 30, 28, 18);
  },
  (g, c) => {
    g.fillStyle(c).fillCircle(12, 20, 10).fillCircle(22, 10, 7);
    g.fillStyle(0xffffff, 0.7).fillCircle(9, 16, 3).fillCircle(20, 8, 2);
  },
  (g, c) => {
    g.fillStyle(c);
    for (const [x, y] of [[16, 9], [9, 15], [23, 15], [12, 22], [20, 22]]) g.fillCircle(x, y, 7);
  },
  (g, c) => {
    g.fillStyle(c).fillEllipse(16, 19, 18, 22);
    g.lineStyle(3, 0x8fae6b).lineBetween(16, 8, 24, 2);
  },
  (g, c) => {
    g.fillStyle(c).fillEllipse(16, 24, 30, 12);
    g.fillCircle(9, 20, 6).fillCircle(18, 17, 8).fillCircle(25, 22, 5);
  },
  (g, c) => {
    g.fillStyle(c);
    for (let i = 0; i < 5; i++) g.fillCircle(16 + Math.cos((i * Math.PI * 2) / 5) * 9, 16 + Math.sin((i * Math.PI * 2) / 5) * 9, 6);
    g.fillStyle(0xfff2b0).fillCircle(16, 16, 5);
  },
  (g, c) => {
    g.fillStyle(0xbfd9d8).fillRect(14, 16, 4, 14);
    g.fillStyle(c).fillEllipse(16, 13, 24, 16);
  },
  (g, c) => {
    g.fillStyle(c).fillTriangle(16, 2, 6, 20, 26, 20).fillCircle(16, 21, 10);
    g.fillStyle(0xffffff, 0.35).fillCircle(12, 19, 3);
  },
  (g, c) => {
    g.fillStyle(c).fillTriangle(8, 8, 26, 10, 14, 30).fillCircle(16, 11, 9);
    g.lineStyle(3, 0x8fae6b).lineBetween(16, 3, 22, 1);
  },
  (g, c) => {
    g.fillStyle(c).fillTriangle(16, 1, 6, 16, 26, 16).fillTriangle(6, 16, 16, 31, 26, 16);
    g.fillStyle(0xffffff, 0.45).fillTriangle(16, 4, 10, 16, 16, 16);
  },
  (g, c) => {
    g.fillStyle(0x6f625c).fillRect(8, 18, 4, 12).fillRect(21, 14, 4, 16);
    g.fillStyle(c).fillEllipse(10, 17, 16, 10).fillEllipse(23, 12, 18, 12);
  },
];

/** Rare ingredients: a faceted stone inside a soft halo. */
function drawGem(g: Phaser.GameObjects.Graphics, color: number) {
  g.fillStyle(color, 0.25).fillCircle(16, 16, 16);
  g.fillStyle(color).fillTriangle(16, 4, 5, 14, 27, 14).fillTriangle(5, 14, 27, 14, 16, 29);
  g.fillStyle(0xffffff, 0.6).fillTriangle(16, 4, 11, 14, 17, 14);
  g.lineStyle(2, 0xffffff, 0.8).lineBetween(26, 2, 26, 10).lineBetween(22, 6, 30, 6);
}

function canvasHole(scene: Phaser.Scene, key: string, inner: number, outer: number) {
  const texture = scene.textures.createCanvas(key, 512, 512)!;
  const context = texture.getContext();
  const gradient = context.createRadialGradient(256, 256, inner, 256, 256, outer);
  gradient.addColorStop(0, 'rgba(3,3,10,0)');
  gradient.addColorStop(1, 'rgba(3,3,10,0.97)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 512);
  texture.refresh();
}

/** Draws every sprite once. All creatures face right. */
export function makeTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('diver0')) return;
  const draw = (key: string, width: number, height: number, paint: Paint) => {
    const g = scene.make.graphics({}, false);
    paint(g);
    g.generateTexture(key, width, height);
    g.destroy();
  };

  drawActors(draw);
  draw('fish', 34, 18, (g) => {
    g.fillStyle(0xffffff).fillEllipse(21, 9, 24, 12).fillTriangle(0, 2, 12, 9, 0, 16);
    g.fillStyle(0x10202c).fillCircle(27, 8, 2);
  });
  draw('mote', 8, 8, (g) => {
    g.fillStyle(0xffffff).fillCircle(4, 4, 4);
  });
  draw('ship', 220, 90, (g) => {
    g.fillStyle(0x8d99a6).fillRoundedRect(10, 16, 200, 52, 26);
    g.fillStyle(0x6b7785).fillRect(92, 68, 36, 20);
    g.fillStyle(0xbfe0ee);
    for (const x of [62, 110, 158]) g.fillCircle(x, 42, 11);
  });
  draw('shuttle', 64, 40, (g) => {
    g.fillStyle(0x6b7785).fillTriangle(8, 2, 30, 20, 8, 38);
    g.fillStyle(0xc7d0d9).fillTriangle(10, 8, 62, 20, 10, 32);
    g.fillStyle(0x1b3a52).fillCircle(32, 20, 6);
    g.fillStyle(0xf2b84b).fillRect(2, 15, 8, 10);
  });
  draw('station', 260, 260, (g) => {
    g.lineStyle(18, 0x6b7785).strokeCircle(130, 130, 104);
    g.lineStyle(10, 0x56616e).lineBetween(26, 130, 234, 130).lineBetween(130, 26, 130, 234);
    g.fillStyle(0x8d99a6).fillCircle(130, 130, 48);
    g.fillStyle(0xffe2b8).fillCircle(130, 130, 18);
  });
  for (const planet of PLANETS) {
    draw(`planet-${planet.id}`, 320, 320, (g) => {
      g.fillStyle(planet.color).fillCircle(160, 160, 158);
      g.fillStyle(0x000000, 0.18).fillEllipse(130, 110, 150, 40).fillEllipse(190, 190, 190, 46).fillEllipse(120, 250, 110, 28);
      g.fillStyle(0xffffff, 0.1).fillCircle(105, 100, 60);
    });
  }
  draw('meteor', 72, 72, (g) => {
    g.fillStyle(0x6e645c).fillCircle(36, 36, 32);
    g.fillStyle(0x544b45).fillCircle(24, 28, 9).fillCircle(46, 46, 12).fillCircle(48, 22, 5);
  });
  draw('wreck', 70, 50, (g) => {
    g.fillStyle(0x7b6f66).fillTriangle(4, 40, 30, 6, 52, 34);
    g.fillStyle(0x93867b).fillRect(34, 24, 30, 14);
    g.fillStyle(0xf2b84b).fillCircle(30, 28, 5);
  });
  draw('star', 4, 4, (g) => {
    g.fillStyle(0xffffff).fillCircle(2, 2, 2);
  });
  INGREDIENTS.forEach((item, i) => draw(`item${i}`, 32, 32, (g) => (item.rare ? drawGem : ITEM_SHAPES[i])(g, item.color)));

  canvasHole(scene, 'lamp-on', 34, 78);
  canvasHole(scene, 'lamp-off', 8, 22);
}
