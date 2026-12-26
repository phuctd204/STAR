// Every picture in the interface, as SVG markup: line icons, ingredients and dishes.
import { INGREDIENTS } from './game.ts';
import type { Recipe } from './recipes.ts';

const LINES = {
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.5 10a2.5 1.8 0 0 1 5 0"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l9-11h-6z"/>',
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  guest: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 6 0 0 1 15 0"/>',
  heart: '<path d="M12 20S4 15 4 9.5A4 4 0 0 1 12 7a4 4 0 0 1 8 2.5C20 15 12 20 12 20z"/>',
  air: '<circle cx="9" cy="14" r="5.5"/><circle cx="17" cy="7" r="3"/>',
  fuel: '<path d="M5 21V4h9v17M4 21h11M7.5 7.5h4M14 10l4 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  bag: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/>',
  lamp: '<path d="M9 18h6M10 21h4M7 10a5 5 0 1 1 10 0c0 2.5-2 3.5-2 5H9c0-1.5-2-2.5-2-5z"/>',
  heat: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 11v6"/>',
  pulse: '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="9"/>',
  depth: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check: '<path d="m5 13 4 4L19 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  book: '<path d="M12 6.5C9.5 5 6.5 5 4 6v13c2.5-1 5.5-1 8 .5 2.5-1.5 5.5-1.5 8-.5V6c-2.5-1-5.5-1-8 .5zM12 6.5v13"/>',
  pot: '<path d="M4 10h16M5.5 10v6a3 3 0 0 0 3 3h7a3 3 0 0 0 3-3v-6M9 7V4M12 7V5M15 7V4"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9"/>',
  ship: '<path d="M12 3c4 3 5 8 4 13H8C7 11 8 6 12 3zM8 13l-4 5h4M16 13l4 5h-4M10 19v2M14 19v2"/><circle cx="12" cy="9.5" r="1.8"/>',
  bed: '<path d="M3 19v-9h13a5 5 0 0 1 5 5v4M3 16h18M3 10V6M7 10V8.5h5V10"/>',
  board: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M9 3v4M15 3v4M8 12h8M8 16h5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  cup: '<path d="M6 8h12l-1.5 12h-9zM5 8h14M12 8l2-5h3"/>',
  leaf: '<path d="M5 19C5 9 12 5 20 4c0 9-4 15-12 15zM5 20c3-6 7-9 11-11"/>',
  star: '<path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.8 6.400 20l1.3-6.2L3 9.5l6.3-.7z"/>',
};

export type IconName = keyof typeof LINES;

export const icon = (name: IconName) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINES[name]}</svg>`;

export const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

const circle = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const stroke = (d: string, color: string, width: number) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

/** One silhouette per ingredient, matching what is collected on the planets. */
const ITEMS: ((c: string) => string)[] = [
  (c) => stroke('M16 30 10 6M16 30 22 8M16 30V14', c, 4) + circle(10, 6, 4, c) + circle(22, 8, 4, c) + circle(16, 13, 3, c),
  (c) => `<rect x="13" y="15" width="6" height="14" fill="#e9dcc6"/>` + shape('M2 17a14 13 0 0 1 28 0z', c),
  (c) => shape('M16 2 9 28h14zM6 12 2 28h10zM26 10l-7 18h11z', c),
  (c) => stroke('M8 30 14 4M16 30 24 6M22 30 28 18', c, 5),
  (c) => circle(12, 20, 10, c) + circle(22, 10, 7, c) + circle(9, 16, 3, '#ffffffb0') + circle(20, 8, 2, '#ffffffb0'),
  (c) => [[16, 9], [9, 15], [23, 15], [12, 22], [20, 22]].map(([x, y]) => circle(x, y, 7, c)).join(''),
  (c) => oval(16, 19, 9, 11, c) + stroke('M16 8 24 2', '#8fae6b', 3),
  (c) => oval(16, 24, 15, 6, c) + circle(9, 20, 6, c) + circle(18, 17, 8, c) + circle(25, 22, 5, c),
  (c) => [0, 1, 2, 3, 4].map((i) => circle(16 + Math.cos((i * Math.PI * 2) / 5) * 9, 16 + Math.sin((i * Math.PI * 2) / 5) * 9, 6, c)).join('') + circle(16, 16, 5, '#fff2b0'),
  (c) => `<rect x="14" y="16" width="4" height="14" fill="#bfd9d8"/>` + oval(16, 13, 12, 8, c),
  (c) => shape('M16 2 6 20h20z', c) + circle(16, 21, 10, c) + circle(12, 19, 3, '#ffffff60'),
  (c) => shape('M8 8l18 2-12 20z', c) + circle(16, 11, 9, c) + stroke('M16 3 22 1', '#8fae6b', 3),
  (c) => shape('M16 1 6 16l10 15 10-15z', c) + shape('M16 4 10 16h6z', '#ffffff70'),
  (c) => `<path d="M8 18h4v12H8zM21 14h4v16h-4z" fill="#6f625c"/>` + oval(10, 17, 8, 5, c) + oval(23, 12, 9, 6, c),
];

/** Rare ingredients are faceted stones inside a halo. */
const gem = (c: string) =>
  circle(16, 16, 16, `${c}40`) + shape('M16 4 5 14l11 15 11-15z', c) + shape('M16 4 11 14h6z', '#ffffff99') + stroke('M26 2v8M22 6h8', '#ffffffcc', 2);

export const ingredientIcon = (kind: number) => {
  const item = INGREDIENTS[kind];
  return `<svg class="item" viewBox="0 0 32 32" aria-hidden="true">${(item.rare ? gem : ITEMS[kind])(hex(item.color))}</svg>`;
};

/** A drawing of the finished dish, coloured by what goes into it. */
export function dishArt(recipe: Recipe): string {
  const colors = recipe.needs.map((kind) => hex(INGREDIENTS[kind].color));
  const at = (i: number) => colors[i % colors.length];
  const heap = (y: number, spread: number, r: number) =>
    [0, 1, 2, 3, 4, 5, 6].map((i) => circle(48 + ((i % 4) - 1.5) * spread + (i > 3 ? spread / 2 : 0), y - (i > 3 ? r : 0), r, at(i))).join('');
  const steam = stroke('M36 26c-6-6 6-10 0-18M50 22c-6-6 6-10 0-18M64 26c-6-6 6-10 0-18', '#ffffff55', 3);
  const art: Record<Recipe['vessel'], () => string> = {
    bowl: () => steam + oval(48, 48, 38, 11, '#8a5a36') + heap(48, 13, 7) + shape('M10 48c0 24 17 36 38 36s38-12 38-36c-8 8-68 8-76 0z', '#e8eef5') + stroke('M16 62c14 8 50 8 64 0', at(0), 4),
    plate: () => oval(48, 66, 44, 18, '#e8eef5') + oval(48, 63, 32, 12, '#c7d2de') + heap(60, 14, 9),
    cup: () =>
      stroke('M58 8 50 34', '#f2b84b', 5) + shape('M24 28h48l-7 56H31z', '#dfe8f055') + shape('M28 42h40l-5 39H33z', at(0)) +
      [0, 1, 2, 3, 4].map((i) => circle(37 + i * 6, 74 - (i % 2) * 6, 4, at(i + 1))).join('') + stroke('M24 28h48', '#e8eef5', 5),
    bun: () => steam + shape('M10 74c0-26 17-40 38-40s38 14 38 40z', '#f1dcae') + stroke('M48 36v14M36 40l6 12M60 40l-6 12', '#c9a15f', 3) + heap(70, 11, 5) + oval(48, 78, 42, 6, '#8a6a45'),
    skewer: () => stroke('M14 84 82 16', '#c9a15f', 5) + [0, 1, 2, 3].map((i) => circle(32 + i * 13, 66 - i * 13, 12, at(i))).join('') + circle(28, 62, 4, '#ffffff66'),
    sundae: () =>
      shape('M22 46h52L56 68v12h12v6H28v-6h12V68z', '#dfe8f0aa') + circle(36, 42, 13, at(0)) + circle(60, 42, 13, at(1)) + circle(48, 28, 14, at(2)) + circle(48, 13, 5, at(3)),
  };
  return `<svg class="dish" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true">${art[recipe.vessel]()}</svg>`;
}
