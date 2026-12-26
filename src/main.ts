import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/700.css';
import './style.css';
import { play, setAmbience, toggleMute, unlockAudio, type Sound } from './audio.ts';
import * as G from './game.ts';
import { drawHud } from './hud.ts';
import { recipeById } from './recipes.ts';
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

/** Species still to be served today, the one at the counter first. */
const queue = () =>
  Array.from({ length: G.CUSTOMERS_PER_DAY - state.servedToday }, (_, i) => G.customerIndex({ ...state, visits: state.visits + i }));

/** Keeps the things in the station in step with the saved state. */
function syncStation() {
  station.setEnergy(state.energy);
  station.setDish(recipeById(state.dish) ?? null, state.packed);
  station.setDrink(state.drink === null ? null : G.DRINKS[state.drink].color);
  station.setGarden(state.pots, state.potCount, state.day);
  const delivery = G.dailyOrder(state);
  station.setNotice({
    color: G.INGREDIENTS[delivery.kind].color,
    item: G.INGREDIENTS[delivery.kind].name,
    count: delivery.count,
    reward: delivery.reward,
    done: state.orderDone,
    special: recipeById(state.special)!.name,
    stars: G.stars(state),
  });
  station.setDecor(state.decor);
  station.setGoal(G.task(state).stop);
  if (state.servedToday >= G.CUSTOMERS_PER_DAY) station.setOrder(null);
  else {
    const recipe = G.currentOrder(state);
    station.setOrder({
      recipe,
      price: G.priceToday(state, recipe),
      special: recipe.id === state.special,
      customer: G.SPECIES[G.customerIndex(state)].name,
      ingredients: recipe.needs.map((kind) => G.INGREDIENTS[kind].name),
      drink: G.wantedDrink(state) === null ? null : G.DRINKS[G.wantedDrink(state)!].name,
      critic: G.isCritic(state),
    });
  }
}

function refreshStation() {
  syncStation();
  station.setQueue(queue());
}
const panel = new Panel(el('panel'), {
  state: () => state,
  changed: () => {
    const earned = G.claimAchievements(state);
    if (earned.length) say(`Thành tựu: ${earned.map((a) => `${a.name} (+${a.reward} xu)`).join(', ')}`);
    save();
    syncStation();
    // Sleeping brings a new line of ships.
    if (panel.kind === 'bunk') station.setQueue(queue());
  },
  served: ({ species, dish, pay, mishap }) => {
    play(pay ? 'coin' : 'warn');
    station.send(mishap ? G.SPECIES[species].mishap : null, recipeById(dish)!, queue());
  },
  refused: () => station.send(null, null, queue()),
  cooked: () => {
    station.watchBelt();
    play('belt');
    say('Món đang theo băng chuyền sang bàn đóng gói ở khoang phục vụ', 6000);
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
  drawHud(status, { title: 'Đang chuẩn bị tàu', chips: [], items: [] });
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
  else if (spot.id === 'packing') packAtTable();
  else if (spot.id === 'counter' && state.packed && state.servedToday < G.CUSTOMERS_PER_DAY) {
    // Carrying a parcel: hand it straight over.
    openPanel('counter');
    panel.handOver();
  } else openPanel(spot.id);
});

/** Each press does one thing at the packing table: fill, close, seal. */
function packAtTable() {
  if (!state.dish) return say('Chưa có món để đóng gói. Nấu ở bếp trước đã.');
  if (state.packed) return say('Đã gói xong. Đem hộp ra quầy cho khách.');
  const step = station.pack();
  if (!step) return;
  play(step === 'sealed' ? 'stamp' : 'box');
  if (step !== 'sealed') return;
  G.packDish(state);
  save();
  syncStation();
  say('Đã niêm phong. Đem hộp ra quầy cho khách.');
}
window.addEventListener('pointerdown', unlockAudio);

function stationHint() {
  const spot = station.nearby();
  if (spot?.id === 'packing') return `E: ${station.packPrompt}`;
  if (spot?.id === 'counter' && state.packed) return 'E: Đưa hộp cho khách';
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
    drawHud(status, {
      chips: [
        { icon: 'day', label: 'Ngày', value: `${state.day}` },
        { icon: 'coin', label: 'Xu', value: `${state.money}`, tone: 'coin' },
        { icon: 'bolt', label: 'Điện trạm', value: `${state.energy}`, fill: state.energy / 100, tone: 'power' },
        { icon: 'guest', label: 'Khách hôm nay', value: `${state.servedToday}/${G.CUSTOMERS_PER_DAY}` },
        { icon: 'star', label: 'Sao của quán', value: `${G.stars(state)}`, tone: 'coin' },
      ],
      items: state.storage.map((n, kind): [number, number] => [kind, n]).filter(([, n]) => n > 0),
      task: G.task(state).text,
      guide: G.firstShift(state),
    });
    text = stationHint();
  } else {
    const scene = trips?.active();
    if (scene) {
      drawHud(status, scene.status());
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
  Object.assign(window, { __star: { state: () => state, trip: () => trip, scene: () => trips?.active() ?? null, panel: openPanel, undock, station } });
}
