// On-screen controls for phones. They send ordinary key events, so the game needs no second input path.

const KEY_CODES: Record<string, number> = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyE: 69, KeyR: 82, KeyQ: 81, KeyF: 70, KeyJ: 74 };

const BUTTONS = [
  { code: 'KeyE', label: 'E dùng' },
  { code: 'KeyR', label: 'R xung' },
  { code: 'KeyQ', label: 'Q bỏ' },
  { code: 'KeyF', label: 'F đèn' },
  { code: 'KeyJ', label: 'J sổ' },
];

export const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

function send(type: 'keydown' | 'keyup', code: string) {
  // Phaser reads keyCode, the rest of the game reads code.
  window.dispatchEvent(new KeyboardEvent(type, { code, keyCode: KEY_CODES[code] }));
}

export function setupTouch() {
  if (!isTouch()) return;
  document.body.classList.add('touch');

  const stick = document.createElement('div');
  stick.id = 'stick';
  const knob = document.createElement('i');
  stick.append(knob);

  const held = new Set<string>();
  const hold = (wanted: string[]) => {
    for (const code of [...held]) {
      if (wanted.includes(code)) continue;
      held.delete(code);
      send('keyup', code);
    }
    for (const code of wanted) {
      if (held.has(code)) continue;
      held.add(code);
      send('keydown', code);
    }
  };
  const steer = (e: PointerEvent) => {
    const box = stick.getBoundingClientRect();
    let x = e.clientX - box.left - box.width / 2;
    let y = e.clientY - box.top - box.height / 2;
    const length = Math.hypot(x, y);
    if (length > 44) {
      x *= 44 / length;
      y *= 44 / length;
    }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    hold([x < -18 ? 'KeyA' : '', x > 18 ? 'KeyD' : '', y < -18 ? 'KeyW' : '', y > 18 ? 'KeyS' : ''].filter(Boolean));
  };
  const release = () => {
    knob.style.transform = '';
    hold([]);
  };
  stick.addEventListener('pointerdown', (e) => {
    stick.setPointerCapture(e.pointerId);
    steer(e);
  });
  stick.addEventListener('pointermove', (e) => stick.hasPointerCapture(e.pointerId) && steer(e));
  stick.addEventListener('pointerup', release);
  stick.addEventListener('pointercancel', release);

  const pad = document.createElement('div');
  pad.id = 'pad';
  for (const { code, label } of BUTTONS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.code = code;
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      send('keydown', code);
    });
    for (const end of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(end, () => send('keyup', code));
    pad.append(button);
  }
  document.body.append(stick, pad);
}
