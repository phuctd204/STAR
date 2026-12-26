// Animated sprites, drawn frame by frame. Every creature faces right.
import * as Phaser from 'phaser';

export type Draw = (key: string, width: number, height: number, paint: (g: Phaser.GameObjects.Graphics) => void) => void;

/** How many frames each animation has and how long one frame lasts, in ms. */
export const ANIMATIONS = {
  diver: { frames: 4, period: 130 },
  walker: { frames: 4, period: 110 },
  hunter: { frames: 2, period: 220 },
  spiker: { frames: 2, period: 300 },
  moth: { frames: 2, period: 120 },
  lurker: { frames: 2, period: 900 },
  drake: { frames: 2, period: 170 },
  'boss-ocean': { frames: 2, period: 360 },
  'boss-wind': { frames: 2, period: 240 },
  'boss-night': { frames: 2, period: 200 },
  'boss-ember': { frames: 2, period: 260 },
};

export type Animated = keyof typeof ANIMATIONS;

export function animate(sprite: Phaser.GameObjects.Image, name: Animated, time: number) {
  const { frames, period } = ANIMATIONS[name];
  const key = `${name}${Math.floor(time / period) % frames}`;
  if (sprite.texture.key !== key) sprite.setTexture(key);
}

const OUTLINE = 0x0d141c;

function walker(g: Phaser.GameObjects.Graphics, left: number, right: number, lift: number) {
  g.fillStyle(0x6b7785).fillRoundedRect(2, 15 - lift, 10, 19, 3);
  g.fillStyle(0x2f3b48).fillRoundedRect(9 + left, 34 - lift, 7, 12, 2).fillRoundedRect(18 + right, 34 - lift, 7, 12, 2);
  g.fillStyle(0xf2b84b).fillRoundedRect(7, 16 - lift, 20, 21, 7);
  g.fillStyle(0xc98f2c).fillRect(7, 30 - lift, 20, 3);
  g.lineStyle(2, OUTLINE, 0.5).strokeRoundedRect(7, 16 - lift, 20, 21, 7);
  g.fillStyle(0xdfe6ee).fillCircle(17, 12 - lift, 11);
  g.fillStyle(0x1b3a52).fillEllipse(21, 12 - lift, 12, 13);
  g.fillStyle(0x9fd8ff).fillCircle(23, 9 - lift, 2);
}

export function drawActors(draw: Draw) {
  // Diver: the flipper kicks through four positions.
  [-6, 0, 6, 0].forEach((kick, i) =>
    draw(`diver${i}`, 56, 40, (g) => {
      g.fillStyle(0x6b7785).fillRoundedRect(16, 5, 20, 11, 5);
      g.fillStyle(0x2f3b48).fillTriangle(14, 22, 0, 14 + kick, 2, 32 + kick);
      g.fillStyle(0xf2b84b).fillRoundedRect(12, 14, 30, 15, 7);
      g.fillStyle(0xc98f2c).fillRect(24, 14, 4, 15);
      g.lineStyle(2, OUTLINE, 0.5).strokeRoundedRect(12, 14, 30, 15, 7);
      g.fillStyle(0xf2b84b).fillRoundedRect(26, 26 + kick / 3, 14, 7, 3);
      g.fillStyle(0xdfe6ee).fillCircle(43, 19, 11);
      g.fillStyle(0x1b3a52).fillCircle(46, 19, 6);
      g.fillStyle(0x9fd8ff).fillCircle(48, 16, 2);
    }),
  );

  [[-3, 3], [0, 0], [3, -3], [0, 0]].forEach(([left, right], i) => draw(`walker${i}`, 34, 48, (g) => walker(g, left, right, i % 2)));
  draw('walker-jump', 34, 48, (g) => walker(g, -4, 4, 3));

  [0, 7].forEach((bend, i) =>
    draw(`hunter${i}`, 120, 60, (g) => {
      g.fillStyle(0x4a2f44).fillTriangle(0, 8 + bend, 34, 30, 0, 52 - bend);
      g.fillStyle(0x5b3b52).fillEllipse(66, 30, 84, 42);
      g.fillStyle(0x72506a).fillEllipse(66, 38, 66, 20);
      g.fillStyle(0x3d2637).fillTriangle(50, 12, 72, 0, 80, 12).fillTriangle(56, 46, 68, 59 - bend / 2, 78, 46);
      g.fillStyle(0xf2e9d8);
      for (let x = 86; x < 106; x += 7) g.fillTriangle(x, 36, x + 3, 45 + bend / 3, x + 6, 36);
      g.fillStyle(0xffd25e).fillCircle(90, 22, 6);
      g.fillStyle(0x14080f).fillCircle(92, 22, 3);
    }),
  );

  [27, 23].forEach((reach, i) =>
    draw(`spiker${i}`, 56, 56, (g) => {
      g.fillStyle(0x8a4f3d);
      for (let n = 0; n < 10; n++) {
        const a = (n * Math.PI) / 5;
        g.fillTriangle(28 + Math.cos(a - 0.3) * 15, 28 + Math.sin(a - 0.3) * 15, 28 + Math.cos(a) * reach, 28 + Math.sin(a) * reach, 28 + Math.cos(a + 0.3) * 15, 28 + Math.sin(a + 0.3) * 15);
      }
      g.fillCircle(28, 28, 17);
      g.fillStyle(0xa8674f).fillCircle(24, 33, 9);
      g.fillStyle(0xffe08a).fillCircle(34, 24, 5);
      g.fillStyle(0x2a120c).fillCircle(36, 24, 2);
    }),
  );

  [0, 14].forEach((fold, i) =>
    draw(`moth${i}`, 60, 44, (g) => {
      g.fillStyle(0x9a8fc4).fillTriangle(30, 22, 2 + fold, 2 + fold / 2, 10 + fold, 40).fillTriangle(30, 22, 58 - fold, 2 + fold / 2, 50 - fold, 40);
      g.fillStyle(0xc4bbe6).fillCircle(16 + fold, 16, 4).fillCircle(44 - fold, 16, 4);
      g.fillStyle(0x4b4368).fillEllipse(30, 24, 12, 30);
      g.fillStyle(0xff6a6a).fillCircle(27, 13, 3).fillCircle(34, 13, 3);
    }),
  );

  [8, 2].forEach((open, i) =>
    draw(`lurker${i}`, 64, 48, (g) => {
      g.fillStyle(0x231c33).fillEllipse(32, 30, 60, 34);
      for (const x of [14, 26, 38, 50]) g.fillEllipse(x, 44, 7, 8);
      g.fillStyle(0xfff0a0).fillEllipse(40, 24, 8, open).fillEllipse(52, 24, 8, open);
    }),
  );

  [2, 30].forEach((wing, i) =>
    draw(`drake${i}`, 76, 48, (g) => {
      g.fillStyle(0x8a2a20).fillTriangle(24, 24, 40, wing, 52, 24);
      g.fillStyle(0xa8362a).fillTriangle(2, 14, 26, 26, 2, 34);
      g.fillStyle(0xd4553f).fillEllipse(44, 28, 46, 24);
      g.fillStyle(0xf0a05a).fillEllipse(46, 34, 30, 9);
      g.fillStyle(0xd4553f).fillCircle(62, 22, 12);
      g.fillStyle(0xffe08a).fillCircle(66, 20, 4);
    }),
  );

  [0, 10].forEach((sway, i) => {
    // Deep-sea angler with a lure.
    draw(`boss-ocean${i}`, 220, 150, (g) => {
      g.fillStyle(0x24384a).fillTriangle(0, 40 + sway, 60, 85, 0, 130 - sway);
      g.fillStyle(0x34506a).fillEllipse(115, 85, 150, 110);
      g.lineStyle(6, 0x34506a).lineBetween(120, 34, 180, 8 + sway);
      g.fillStyle(0xfff2b0).fillCircle(186, 10 + sway, 11);
      g.fillStyle(0x10202c).fillEllipse(160, 105, 70, 40 + sway);
      g.fillStyle(0xf2e9d8);
      for (let x = 130; x < 188; x += 12) g.fillTriangle(x, 88 - sway / 2, x + 5, 104, x + 10, 88 - sway / 2);
      g.fillStyle(0xffd25e).fillCircle(152, 62, 14);
      g.fillStyle(0x14080f).fillCircle(156, 62, 6);
    });
    // Stone bird with beating wings.
    draw(`boss-wind${i}`, 220, 150, (g) => {
      g.fillStyle(0x7a6a58).fillTriangle(70, 80, 20, 5 + sway * 6, 130, 70);
      g.fillStyle(0x93826c).fillEllipse(110, 92, 120, 66);
      g.fillStyle(0x7a6a58).fillTriangle(55, 85, 0, 60, 10, 120);
      g.fillStyle(0x93826c).fillCircle(165, 66, 30);
      g.fillStyle(0xf2b84b).fillTriangle(188, 58, 219, 74, 186, 82);
      g.fillStyle(0xfff2b0).fillCircle(172, 60, 8);
      g.fillStyle(0x14080f).fillCircle(175, 60, 4);
      g.fillStyle(0xb4a48c).fillEllipse(115, 108, 70, 26);
    });
    // A great moth covered in eyes.
    draw(`boss-night${i}`, 220, 150, (g) => {
      const fold = sway * 3;
      g.fillStyle(0x5a4a8a).fillTriangle(110, 75, 5 + fold, 5 + fold / 2, 30 + fold, 140).fillTriangle(110, 75, 215 - fold, 5 + fold / 2, 190 - fold, 140);
      g.fillStyle(0xc9a2f0).fillCircle(55 + fold, 55, 16).fillCircle(165 - fold, 55, 16);
      g.fillStyle(0x1c1430).fillCircle(55 + fold, 55, 7).fillCircle(165 - fold, 55, 7);
      g.fillStyle(0x2c2348).fillEllipse(110, 85, 44, 110);
      g.fillStyle(0xff6a6a).fillCircle(98, 48, 8).fillCircle(122, 48, 8);
    });
    // Lava serpent.
    draw(`boss-ember${i}`, 220, 150, (g) => {
      for (let n = 0; n < 6; n++) {
        const y = 85 + Math.sin(n * 1.1 + i * 1.6) * 26;
        g.fillStyle(n % 2 ? 0x8a2a20 : 0xa8362a).fillCircle(25 + n * 27, y, 20 + n * 2);
        g.fillStyle(0xffc04a).fillCircle(25 + n * 27, y + 8, 5);
      }
      const head = 85 + Math.sin(6.6 + i * 1.6) * 20;
      g.fillStyle(0xd4553f).fillCircle(180, head, 34);
      g.fillStyle(0xf2e9d8).fillTriangle(166, head - 26, 150, head - 62, 184, head - 32);
      g.fillStyle(0xffe08a).fillCircle(194, head - 10, 9);
      g.fillStyle(0x2a0c06).fillCircle(197, head - 10, 4);
    });
  });
}
