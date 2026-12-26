// Player preferences, kept apart from the save so a new game does not reset them.
const KEY = 'star-settings';

export const OPTIONS = [
  { id: 'music', label: 'Nhạc nền', min: 0, max: 2 },
  { id: 'effects', label: 'Tiếng động', min: 0, max: 2 },
  { id: 'look', label: 'Độ nhạy góc nhìn', min: 0.4, max: 2 },
] as const;

export type Settings = Record<(typeof OPTIONS)[number]['id'], number>;

/** Reads stored preferences, keeping the default for anything missing or out of range. */
export function parseSettings(raw: string | null): Settings {
  const result: Settings = { music: 1, effects: 1, look: 1 };
  try {
    const data = JSON.parse(raw ?? '{}') as Record<string, unknown>;
    for (const { id, min, max } of OPTIONS) {
      const value = data?.[id];
      if (typeof value === 'number' && value >= min && value <= max) result[id] = value;
    }
  } catch {
    // A damaged entry just means default settings.
  }
  return result;
}

function read() {
  // The tests run in Node, which has no page storage.
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const settings = parseSettings(read());

export function saveSettings() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage is blocked: the choice lasts until the page closes.
  }
}
