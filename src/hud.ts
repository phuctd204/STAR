// The read-outs in the corner: a symbol and a number for each, never a sentence.
import { INGREDIENTS } from './game.ts';
import { hex, icon, ingredientIcon, type IconName } from './icons.ts';

export interface Chip {
  icon: IconName;
  value: string;
  /** Read by screen readers and shown on hover. */
  label: string;
  /** Draws a bar under the number, from 0 to 1. */
  fill?: number;
  tone?: 'coin' | 'bad' | 'air' | 'power';
}

export interface Hud {
  title?: string;
  chips: Chip[];
  /** Ingredient kind and how many. */
  items: [number, number][];
  /** Direction and distance to places in space. */
  bearings?: { name: string; color: number; angle: number; distance: number; blocked: boolean }[];
  task?: string;
  /** First-day checklist. */
  guide?: { text: string; done: boolean }[];
  boss?: { health: number; max: number };
}

export const tally = (kinds: number[]): [number, number][] =>
  INGREDIENTS.map((_, kind): [number, number] => [kind, kinds.filter((k) => k === kind).length]).filter(([, n]) => n > 0);

const chip = ({ icon: name, value, label, fill, tone }: Chip) =>
  `<span class="chip ${tone ?? ''}" title="${label}" aria-label="${label}: ${value}">${icon(name)}<b>${value}</b>` +
  (fill === undefined ? '' : `<i style="--fill:${Math.max(0, Math.min(1, fill))}"></i>`) +
  '</span>';

let drawn = '';

export function drawHud(root: HTMLElement, hud: Hud) {
  const html = [
    hud.title ? `<h4>${hud.title}</h4>` : '',
    `<div class="chips">${hud.chips.map(chip).join('')}</div>`,
    hud.boss ? `<div class="boss" aria-label="Trùm còn ${hud.boss.health}">${Array.from({ length: hud.boss.max }, (_, i) => `<i class="${i < hud.boss!.health ? 'on' : ''}"></i>`).join('')}</div>` : '',
    hud.items.length
      ? `<div class="chips items">${hud.items.map(([kind, n]) => `<span class="chip" title="${INGREDIENTS[kind].name}">${ingredientIcon(kind)}<b>${n}</b></span>`).join('')}</div>`
      : '',
    hud.bearings
      ? `<div class="bearings">${hud.bearings
          .map(
            (b) =>
              `<span class="chip ${b.blocked ? 'far' : ''}"><em style="background:${hex(b.color)}"></em>${b.name}` +
              `<span class="turn" style="transform:rotate(${b.angle}rad)">${icon('arrow')}</span><b>${b.distance}</b>${b.blocked ? icon('lock') : ''}</span>`,
          )
          .join('')}</div>`
      : '',
    hud.task ? `<p class="task">${icon('star')}<span>${hud.task}</span></p>` : '',
    hud.guide?.length ? `<ul class="guide" aria-label="Ca đầu tiên">${hud.guide.map((step) => `<li class="${step.done ? 'done' : ''}">${step.done ? icon('check') : '<em></em>'}${step.text}</li>`).join('')}</ul>` : '',
  ].join('');
  // Rebuilding only on change keeps the browser from repainting every frame.
  if (html === drawn) return;
  drawn = html;
  root.innerHTML = html;
}
