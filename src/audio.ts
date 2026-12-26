// Short synthesized tones, so the game needs no sound files.

export type Sound = 'pickup' | 'hurt' | 'coin' | 'ui' | 'warn' | 'good';

const NOTES: Record<Sound, { wave: OscillatorType; steps: number[]; length: number }> = {
  pickup: { wave: 'sine', steps: [660, 880], length: 0.07 },
  hurt: { wave: 'sawtooth', steps: [180, 110], length: 0.12 },
  coin: { wave: 'square', steps: [988, 1319], length: 0.08 },
  ui: { wave: 'sine', steps: [440], length: 0.05 },
  warn: { wave: 'triangle', steps: [300, 300], length: 0.1 },
  good: { wave: 'triangle', steps: [523, 659, 784], length: 0.12 },
};

let context: AudioContext | undefined;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function play(sound: Sound) {
  if (muted) return;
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
    gain.gain.setValueAtTime(0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    oscillator.connect(gain).connect(context!.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  });
}
