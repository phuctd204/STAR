import * as Phaser from 'phaser';
import './style.css';
import { DiveScene } from './dive';
import { INGREDIENTS } from './ingredients';
import { Station } from './station';

const el = (id: string) => document.getElementById(id)!;
const status = el('status');
const hint = el('hint');

const station = new Station(el('station'));
const dive = new DiveScene();
let game: Phaser.Game | undefined;
let mode: 'station' | 'dive' = 'station';
const storage: number[] = INGREDIENTS.map(() => 0);
let message = '';
let messageUntil = 0;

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
  if (survived) dive.bag.forEach((count, i) => (storage[i] += count));
  say(survived ? 'Đã cất nguyên liệu vào kho' : 'Hết dưỡng khí, bạn mất đồ thu được trong chuyến này');
  game!.loop.sleep();
  setMode('station');
}

// Phaser attaches `scene` only once the game has booted, a few frames after startDive().
const diveReady = () => dive.scene?.isActive() ?? false;

const listing =(counts: number[]) =>
  INGREDIENTS.map((item, i) => (counts[i] ? `${item.name}: ${counts[i]}` : ''))
    .filter(Boolean)
    .join('\n') || 'Chưa có gì';

window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyE' || e.repeat) return;
  if (mode === 'dive') {
    if (diveReady() && dive.atShip) endDive(true);
    return;
  }
  const spot = station.nearby();
  if (spot?.id === 'airlock') startDive();
  else if (spot) say(`${spot.label}: chưa mở trong bản này`);
});

function stationHint() {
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
    station.update(dt);
    status.textContent = `Kho\n${listing(storage)}`;
    text = stationHint();
  } else {
    if (diveReady() && dive.oxygen <= 0) endDive(false);
    status.textContent = `Dưỡng khí: ${Math.ceil(dive.oxygen)}\n${listing(dive.bag)}`;
    text = diveReady() && dive.atShip ?'E: về trạm' : 'WASD hoặc phím mũi tên để bơi';
  }
  hint.textContent = now < messageUntil ? message : text;
  requestAnimationFrame(frame);
}

setMode('station');
requestAnimationFrame(frame);
