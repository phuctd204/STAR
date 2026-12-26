// Short synthesized tones, so the game needs no sound files.
import { settings } from './settings.ts';

export type Sound = 'pickup' | 'hurt' | 'coin' | 'ui' | 'warn' | 'good' | 'pulse' | 'belt' | 'box' | 'stamp';

const NOTES: Record<Sound, { wave: OscillatorType; steps: number[]; length: number }> = {
  pickup: { wave: 'sine', steps: [660, 880], length: 0.07 },
  hurt: { wave: 'sawtooth', steps: [180, 110], length: 0.12 },
  coin: { wave: 'square', steps: [988, 1319], length: 0.08 },
  ui: { wave: 'sine', steps: [440], length: 0.05 },
  warn: { wave: 'triangle', steps: [300, 300], length: 0.1 },
  good: { wave: 'triangle', steps: [523, 659, 784], length: 0.12 },
  pulse: { wave: 'sine', steps: [240, 420, 700], length: 0.06 },
  belt: { wave: 'square', steps: [110, 98, 110, 98, 110, 98], length: 0.09 },
  box: { wave: 'triangle', steps: [220, 150], length: 0.06 },
  stamp: { wave: 'square', steps: [140, 520], length: 0.07 },
};

let context: AudioContext | undefined;
let muted = false;

export type Ambience = 'station' | 'space' | 'ocean' | 'wind' | 'night' | 'ember';

/** A root note and the notes of a slow, sparse tune for each place. */
const TUNES: Record<Ambience, { root: number; notes: number[]; gap: number }> = {
  station: { root: 110, notes: [440, 554, 659, 554], gap: 1.6 },
  space: { root: 73, notes: [293, 440, 587], gap: 2.8 },
  ocean: { root: 82, notes: [330, 392, 494, 392], gap: 2.2 },
  wind: { root: 98, notes: [392, 494, 587, 659], gap: 1.3 },
  night: { root: 65, notes: [262, 311, 392], gap: 3.2 },
  ember: { root: 55, notes: [220, 233, 330], gap: 1.8 },
};

let place: Ambience = 'station';
let timer: number | undefined;
let beat = 0;

function voice(frequency: number, volume: number, seconds: number) {
  volume *= settings.music;
  // An exponential ramp cannot reach zero.
  if (volume <= 0.0001) return;
  const start = context!.currentTime;
  const oscillator = context!.createOscillator();
  const gain = context!.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + seconds / 3);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(context!.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

/** Changes the background music. It starts after the first sound the player triggers. */
export function setAmbience(next: Ambience) {
  place = next;
  if (timer !== undefined) return;
  const step = () => {
    const tune = TUNES[place];
    if (context && !muted && !document.hidden) {
      voice(tune.root, 0.018, tune.gap * 2);
      voice(tune.notes[beat++ % tune.notes.length], 0.014, tune.gap * 1.4);
    }
    timer = window.setTimeout(step, tune.gap * 1000);
  };
  step();
}

/** Browsers keep audio silent until the player has interacted with the page. */
export function unlockAudio() {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function play(sound: Sound) {
  if (muted || settings.effects <= 0) return;
  // Browsers only allow audio after the player has pressed or clicked something.
  context ??= new AudioContext();
  void context.resume();
  const { wave, steps, length } = NOTES[sound];
  steps.forEach((frequency, i) => {
    const start = context!.currentTime + i * length;
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.05 * settings.effects, start);
    gain.gain.exponentialRampToValueAtTime(0.001 * settings.effects, start + length);
    oscillator.connect(gain).connect(context!.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  });
}
