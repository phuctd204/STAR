import './style.css';
import { play, setAmbience, toggleMute, unlockAudio, type Sound } from './audio.ts';
import * as G from './game.ts';
import { Panel, type PanelKind } from './panels.ts';
import { Station } from './station.ts';
import { isTouch, setupTouch } from './touch.ts';
import type { Trip, TripContext } from './trip.ts';
import type { Trips } from './trips.ts';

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
let trip: Trip = { cargo: [], health: G.maxHealth(state) };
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
  station.setGoal(G.nextStop(state));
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
    station.setGoal(G.nextStop(state));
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

let trips: Trips | null = null;
let loading: Promise<Trips> | null = null;
function loadTrips() {
  loading ??= import('./trips.ts').then((module) => (trips = new module.Trips(context)));
  return loading;
}

function setMode(next: typeof mode, scene = 'station') {
  mode = next;
  // The stylesheet uses this to show the touch buttons that matter.
  document.body.dataset.scene = scene;
  el('station').classList.toggle('hidden', next !== 'station');
  el('trip').classList.toggle('hidden', next !== 'trip');
  el('crosshair').classList.toggle('hidden', next !== 'station');
}

function show(key: 'space' | 'planet', planet?: G.PlanetId) {
  setMode('trip', key === 'planet' ? planet : 'space');
  setAmbience(planet && key === 'planet' ? planet : 'space');
  messageUntil = 0;
  status.textContent = 'Đang chuẩn bị tàu…';
  loadTrips().then(
    (loaded) => mode === 'trip' && loaded.show(key, planet),
    () => {
      loading = null;
      returnToStation('Không tải được, kiểm tra mạng rồi thử lại');
    },
  );
}

function undock() {
  station.release();
  trip = { cargo: [], health: G.maxHealth(state) };
  show('space');
}

function returnToStation(text: string) {
  trips?.stop();
  setMode('station');
  setAmbience('station');
  refreshStation();
  save();
  say(text);
}

/** Moves samples from the ship into storage, so they can never be counted twice. */
function unload(count: number) {
  for (const kind of trip.cargo.slice(0, count)) state.storage[kind]++;
  trip.cargo = [];
}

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
      const count = trip.cargo.length;
      unload(count);
      returnToStation(count ? `Đã cất ${count} mẫu vào kho` : 'Đã về trạm');
    }),
  fail: (reason) =>
    once(() => {
      const kept = Math.floor(trip.cargo.length / 2);
      const lost = trip.cargo.length - kept;
      unload(kept);
      state.fuel = Math.max(state.fuel, 25);
      play('warn');
      returnToStation(`${reason}. Mất ${lost} mẫu.`);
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
  unlockAudio();
  if (e.repeat) return;
  if (e.code === 'KeyM') return say(toggleMute() ? 'Đã tắt tiếng' : 'Đã bật tiếng', 1500);
  if (panel.kind) {
    if (panel.kind !== 'title' && panel.kind !== 'intro' && (e.code === 'KeyE' || e.code === 'KeyJ' || e.code === 'Escape')) panel.close();
    else panel.press(e.code);
    return;
  }
  if (e.code === 'KeyH') return openPanel('help');
  if (e.code === 'KeyJ') return openPanel('journal');
  if (e.code === 'KeyO') return openPanel('settings');
  if (mode === 'trip') {
    trips?.active()?.press(e.code);
    return;
  }
  const spot = station.nearby();
  if (e.code !== 'KeyE' || !spot) return;
  if (spot.id === 'airlock') undock();
  else openPanel(spot.id);
});
window.addEventListener('pointerdown', unlockAudio);

function stationHint() {
  const spot = station.nearby();
  if (spot) return `E: ${spot.label}`;
  return isTouch() ? 'Kéo màn hình để nhìn, cần gạt để đi' : 'Nhấp chuột để nhìn, WASD để đi. H: hướng dẫn, J: sổ trạm';
}

/** Rewrites keyboard wording for players using the on-screen stick. */
function forTouch(text: string) {
  return text
    .replace('WASD để', 'Cần gạt để')
    .replace('A, D để đi, W để nhảy', 'Gạt ngang để đi, gạt lên để nhảy')
    .replace('W nhảy', 'Gạt lên để nhảy');
}

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(now - last, 50) / 1000;
  last = now;

  // A panel opened during a trip freezes the 2D world until it is closed.
  if (mode === 'trip') trips?.setPaused(panel.kind !== null);
  document.body.classList.toggle('panel-open', panel.kind !== null);

  let text = '';
  if (mode === 'station') {
    station.update(dt, !panel.kind);
    const kept = G.INGREDIENTS.map((item, i) => (state.storage[i] ? `${item.name}: ${state.storage[i]}` : '')).filter(Boolean);
    status.textContent = [`Việc cần làm: ${G.objective(state)}`, `Ngày ${state.day}`, `${state.money} xu`, `Điện: ${state.energy}`, 'Kho', kept.join(', ') || 'Chưa có gì'].join('\n');
    text = stationHint();
  } else {
    const scene = trips?.active();
    if (scene) {
      status.textContent = scene.status();
      text = isTouch() ? forTouch(scene.hint()) : scene.hint();
    }
  }
  hint.textContent = panel.kind ? '' : now < messageUntil ? message : text;
  hint.classList.toggle('hidden', !hint.textContent);
  requestAnimationFrame(frame);
}

setupTouch();
setMode('station');
setAmbience('station');
refreshStation();
panel.open('title');
requestAnimationFrame(frame);
// Fetch the 2D half in the background so the first departure is instant.
window.setTimeout(() => void loadTrips().catch(() => (loading = null)), 1500);

// Lets the browser tests inspect the game. Removed from production builds.
if (import.meta.env.DEV) {
  Object.assign(window, { __star: { state: () => state, trip: () => trip, scene: () => trips?.active() ?? null } });
}
