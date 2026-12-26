import * as Phaser from 'phaser';
import './style.css';
import { DiveScene } from './dive';
import { INGREDIENTS, SPECIES, capacity, customerIndex, maxOxygen, parseSave, type State } from './game.ts';
import { Panel } from './panels';
import { Station } from './station';

const SAVE_KEY = 'star-save';
const el = (id: string) => document.getElementById(id)!;
const status = el('status');
const hint = el('hint');

// Storage can be blocked by browser settings; the game then runs without saving.
function loadSave(): State {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return parseSave(null);
  }
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    say('Trình duyệt không cho lưu game');
  }
}

const state = loadSave();
const station = new Station(el('station'));
station.setCustomer(customerIndex(state));
const dive = new DiveScene();
let game: Phaser.Game | undefined;
let mode: 'station' | 'dive' = 'station';
let message = '';
let messageUntil = 0;

const panel = new Panel(el('panel'), state, {
  changed: save,
  served: (pay) => {
    const next = customerIndex(state);
    station.react(pay === 0, (next + SPECIES.length - 1) % SPECIES.length, next);
  },
});

function say(text: string) {
  message = text;
  messageUntil = performance.now() + 3000;
}

function setMode(next: typeof mode) {
  mode = next;
  el('station').classList.toggle('hidden', next !== 'station');
  el('dive').classList.toggle('hidden', next !== 'dive');
  el('crosshair').classList.toggle('hidden', next !== 'station');
}

function startDive() {
  station.release();
  setMode('dive');
  messageUntil = 0;
  dive.capacity = capacity(state);
  dive.maxOxygen = maxOxygen(state);
  if (!game) {
    game = new Phaser.Game({
      parent: 'dive',
      scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
      scene: dive,
    });
  } else {
    game.loop.wake();
    dive.input.keyboard!.resetKeys();
    dive.scene.restart();
  }
}

function endDive(survived: boolean) {
  if (survived) {
    for (const kind of dive.bag) state.storage[kind]++;
    save();
  }
  say(survived ? 'Đã cất nguyên liệu vào kho' : 'Hết dưỡng khí, bạn mất đồ thu được trong chuyến này');
  game!.loop.sleep();
  setMode('station');
}

// Phaser attaches `scene` only once the game has booted, a few frames after startDive().
const diveReady = () => dive.scene?.isActive() ?? false;

const listing = (counts: number[]) =>
  INGREDIENTS.map((item, i) => (counts[i] ? `${item.name}: ${counts[i]}` : ''))
    .filter(Boolean)
    .join('\n') || 'Chưa có gì';

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (panel.kind) {
    if (e.code === 'KeyE' || e.code === 'Escape') panel.close();
    return;
  }
  if (mode === 'dive') {
    if (!diveReady()) return;
    if (e.code === 'KeyQ') dive.drop();
    else if (e.code === 'KeyE' && dive.atShip) endDive(true);
    return;
  }
  if (e.code !== 'KeyE') return;
  const spot = station.nearby();
  if (!spot) return;
  if (spot.id === 'airlock') startDive();
  else {
    station.release();
    if (spot.id === 'counter') station.faceCustomer();
    panel.open(spot.id);
  }
});

function stationHint() {
  if (panel.kind) return '';
  const spot = station.nearby();
  if (spot) return `E: ${spot.label}`;
  return 'Nhấp chuột để nhìn quanh, WASD để đi, Esc để thả chuột';
}

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(now - last, 50) / 1000;
  last = now;
  let text: string;
  if (mode === 'station') {
    station.update(dt, !panel.kind);
    status.textContent = `${state.money} xu\nKho\n${listing(state.storage)}`;
    text = stationHint();
  } else if (diveReady()) {
    const counts = INGREDIENTS.map((_, kind) => dive.bag.filter((k) => k === kind).length);
    status.textContent = `Dưỡng khí: ${Math.ceil(dive.oxygen)}\nĐộ sâu: ${dive.depth} m\nTúi: ${dive.bag.length}/${dive.capacity}\n${listing(counts)}`;
    text = dive.warning || (dive.atShip ? 'E: về trạm' : 'WASD để bơi, Q để bỏ món vừa nhặt');
    if (dive.oxygen <= 0) endDive(false);
  } else {
    text = '';
  }
  hint.textContent = now < messageUntil ? message : text;
  hint.classList.toggle('hidden', !hint.textContent);
  requestAnimationFrame(frame);
}

setMode('station');
requestAnimationFrame(frame);
