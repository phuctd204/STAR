import * as Phaser from 'phaser';
import './style.css';
import { play, setAmbience, toggleMute, type Sound } from './audio.ts';
import * as G from './game.ts';
import { Panel, type PanelKind } from './panels.ts';
import { PlanetScene } from './planet.ts';
import { SpaceScene } from './space.ts';
import { Station } from './station.ts';
import type { Start, Trip, TripContext, TripScene } from './trip.ts';

const SAVE_KEY = 'star-save';
const el = (id: string) => document.getElementById(id)!;
const status = el('status');
const hint = el('hint');

// Storage can be blocked by browser settings; the game then runs without saving.
function readSave(): string | null {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

const saved = readSave();
let state = G.parseSave(saved);
let mode: 'station' | 'trip' = 'station';
let trip: Trip = { cargo: [], health: G.maxHealth(state), salvaged: [] };
let message = '';
let messageUntil = 0;

function say(text: string, time = 4000) {
  message = text;
  messageUntil = performance.now() + time;
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    say('Trình duyệt không cho lưu game');
  }
}

const station = new Station(el('station'));

/** Who should be standing at the counter right now. */
const waiting = () => (state.servedToday < G.CUSTOMERS_PER_DAY ? G.customerIndex(state) : null);

function refreshStation() {
  station.setCustomer(waiting());
  station.setEnergy(state.energy);
  station.setDish(state.dish);
  station.setDecor(state.decor);
}

const panel = new Panel(el('panel'), {
  state: () => state,
  changed: () => {
    const earned = G.claimAchievements(state);
    if (earned.length) say(`Thành tựu: ${earned.map((a) => `${a.name} (+${a.reward} xu)`).join(', ')}`);
    save();
    station.setEnergy(state.energy);
    station.setDish(state.dish);
    station.setDecor(state.decor);
    // Sleeping brings a new first customer.
    if (panel.kind === 'bunk') station.setCustomer(waiting());
  },
  served: ({ species, pay }) => {
    play(pay ? 'coin' : 'warn');
    station.react(pay ? null : G.SPECIES[species].mishap, waiting());
  },
  newGame: () => {
    state = G.newState();
    save();
    refreshStation();
  },
  hasSave: () => saved !== null,
  sound: play,
});

const game = new Phaser.Game({
  parent: 'trip',
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
});
let booted = false;
let pending: (() => void) | null = null;
game.events.once(Phaser.Core.Events.READY, () => {
  game.scene.add('space', SpaceScene);
  game.scene.add('planet', PlanetScene);
  booted = true;
  if (pending) pending();
  else game.loop.sleep();
});

/** The 2D scene in play, once Phaser has started it. */
let current: 'space' | 'planet' = 'space';
function activeScene(): TripScene | null {
  if (!booted || mode !== 'trip' || !game.scene.isActive(current)) return null;
  return game.scene.getScene(current) as TripScene;
}

function setMode(next: typeof mode) {
  mode = next;
  el('station').classList.toggle('hidden', next !== 'station');
  el('trip').classList.toggle('hidden', next !== 'trip');
  el('crosshair').classList.toggle('hidden', next !== 'station');
}

function show(key: typeof current, planet?: G.PlanetId) {
  setMode('trip');
  setAmbience(planet && key === 'planet' ? planet : 'space');
  messageUntil = 0;
  const start = () => {
    game.loop.wake();
    game.scene.stop('space');
    game.scene.stop('planet');
    current = key;
    game.scene.start(key, { context, planet } satisfies Start);
  };
  if (booted) start();
  else pending = start;
}

function undock() {
  station.release();
  trip = { cargo: [], health: G.maxHealth(state), salvaged: [] };
  show('space');
}

function returnToStation(text: string) {
  game.scene.stop('space');
  game.scene.stop('planet');
  // Phaser applies the stop on its next step, so sleep only after that.
  window.setTimeout(() => mode === 'station' && game.loop.sleep(), 100);
  setMode('station');
  setAmbience('station');
  refreshStation();
  save();
  say(text);
}

const unload = (cargo: number[]) => cargo.forEach((kind) => state.storage[kind]++);

// Deferred so a scene is never stopped in the middle of its own update.
let leaving = false;
function once(run: () => void) {
  if (leaving) return;
  leaving = true;
  window.setTimeout(() => {
    run();
    leaving = false;
  }, 0);
}

const context: TripContext = {
  get state() {
    return state;
  },
  get trip() {
    return trip;
  },
  land: (planet) => once(() => show('planet', planet)),
  leave: (planet) => once(() => show('space', planet)),
  dock: () =>
    once(() => {
      unload(trip.cargo);
      returnToStation(trip.cargo.length ? `Đã cất ${trip.cargo.length} mẫu vào kho` : 'Đã về trạm');
    }),
  fail: (reason) =>
    once(() => {
      const kept = trip.cargo.slice(0, Math.floor(trip.cargo.length / 2));
      unload(kept);
      state.fuel = Math.max(state.fuel, 25);
      play('warn');
      returnToStation(`${reason}. Mất ${trip.cargo.length - kept.length} mẫu.`);
    }),
  save,
  sound: (name: Sound) => play(name),
};

function openPanel(kind: PanelKind) {
  if (mode === 'station') station.release();
  if (kind === 'counter') station.faceCustomer();
  panel.open(kind);
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyM') return say(toggleMute() ? 'Đã tắt tiếng' : 'Đã bật tiếng', 1500);
  if (panel.kind) {
    if (panel.kind !== 'title' && panel.kind !== 'intro' && (e.code === 'KeyE' || e.code === 'Escape')) panel.close();
    else panel.press(e.code);
    return;
  }
  if (e.code === 'KeyH') return openPanel('help');
  if (e.code === 'KeyJ') return openPanel('journal');
  if (mode === 'trip') {
    activeScene()?.press(e.code);
    return;
  }
  const spot = station.nearby();
  if (e.code !== 'KeyE' || !spot) return;
  if (spot.id === 'airlock') undock();
  else openPanel(spot.id);
});

function stationHint() {
  const spot = station.nearby();
  if (spot) return `E: ${spot.label}`;
  return 'Nhấp chuột để nhìn, WASD để đi. H: hướng dẫn, J: sổ trạm';
}

let last = performance.now();
let paused = false;
function frame(now: number) {
  const dt = Math.min(now - last, 50) / 1000;
  last = now;

  // A panel opened during a trip freezes the 2D world until it is closed.
  const pause = panel.kind !== null && mode === 'trip' && booted;
  if (pause !== paused) {
    paused = pause;
    if (pause) game.loop.sleep();
    else if (mode === 'trip') game.loop.wake();
  }

  let text = '';
  if (mode === 'station') {
    station.update(dt, !panel.kind);
    const kept = G.INGREDIENTS.map((item, i) => (state.storage[i] ? `${item.name}: ${state.storage[i]}` : '')).filter(Boolean);
    status.textContent = [`Việc cần làm: ${G.objective(state)}`, `Ngày ${state.day}`, `${state.money} xu`, `Điện: ${state.energy}`, 'Kho', kept.join(', ') || 'Chưa có gì'].join('\n');
    text = stationHint();
  } else {
    const scene = activeScene();
    if (scene) {
      status.textContent = scene.status();
      text = scene.hint();
    }
  }
  hint.textContent = panel.kind ? '' : now < messageUntil ? message : text;
  hint.classList.toggle('hidden', !hint.textContent);
  requestAnimationFrame(frame);
}

setMode('station');
setAmbience('station');
refreshStation();
panel.open('title');
requestAnimationFrame(frame);

// Lets the browser tests inspect the game. Removed from production builds.
if (import.meta.env.DEV) {
  Object.assign(window, { __star: { state: () => state, trip: () => trip, scene: activeScene } });
}
