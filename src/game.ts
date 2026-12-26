// Game rules and saved progress. No rendering here, so Node can test it directly.

export type Property = 'glow' | 'corrosive' | 'warm';

export const PROPERTIES: Record<Property, string> = {
  glow: 'Phát sáng',
  corrosive: 'Ăn mòn',
  warm: 'Giữ nhiệt',
};

export interface Ingredient {
  name: string;
  color: number;
  properties: Property[];
}

export const INGREDIENTS: Ingredient[] = [
  { name: 'Tảo đèn', color: 0x8ee6a8, properties: ['glow'] },
  { name: 'Nấm áp suất', color: 0xd9a066, properties: ['warm'] },
  { name: 'Muối tinh thể', color: 0xdfe8f0, properties: ['corrosive'] },
  { name: 'Rong sắt', color: 0x8a9bb0, properties: ['corrosive', 'warm'] },
  { name: 'Quả bọt', color: 0xf08a8a, properties: ['glow', 'warm'] },
];

export interface Species {
  name: string;
  color: number;
  loves: Property[];
  hates: Property;
  greeting: string;
  mishap: string;
}

export const SPECIES: Species[] = [
  {
    name: 'Người Lùm Tinh Vân',
    color: 0x6fc2b0,
    loves: ['glow'],
    hates: 'corrosive',
    greeting: 'Chỗ tôi tối lắm. Cho tôi thứ gì sáng sủa, bụng tôi yếu nên đừng gắt quá.',
    mishap: 'đổi sang màu tím',
  },
  {
    name: 'Thợ mỏ Quặng',
    color: 0xc4825a,
    loves: ['corrosive', 'warm'],
    hates: 'glow',
    greeting: 'Tôi cần món nóng và đậm, ăn xong rát họng mới đã. Đừng cho gì lấp lánh.',
    mishap: 'bay lơ lửng lên trần',
  },
];

export type Dish = [number, number];

export interface State {
  storage: number[];
  analyzed: boolean[];
  dish: Dish | null;
  /** Payment for each tried combination, keyed "a+b@species". 0 means a mishap. */
  recipes: Record<string, number>;
  money: number;
  served: number;
  bagLevel: number;
  tankLevel: number;
}

export const MAX_LEVEL = 3;
export const capacity = (state: State) => 8 + state.bagLevel * 4;
export const maxOxygen = (state: State) => 60 + state.tankLevel * 20;
export const upgradeCost = (level: number) => 40 * (level + 1);
export const customerIndex = (state: State) => state.served % SPECIES.length;

export const newState = (): State => ({
  storage: INGREDIENTS.map(() => 0),
  analyzed: INGREDIENTS.map(() => false),
  dish: null,
  recipes: {},
  money: 0,
  served: 0,
  bagLevel: 0,
  tankLevel: 0,
});

/** Uses up one sample to reveal an ingredient's properties. */
export function analyze(state: State, kind: number): boolean {
  if (state.analyzed[kind] || state.storage[kind] < 1) return false;
  state.storage[kind]--;
  state.analyzed[kind] = true;
  return true;
}

export function cook(state: State, a: number, b: number): boolean {
  const enough = a === b ? state.storage[a] >= 2 : state.storage[a] >= 1 && state.storage[b] >= 1;
  if (state.dish || !enough) return false;
  state.storage[a]--;
  state.storage[b]--;
  state.dish = a < b ? [a, b] : [b, a];
  return true;
}

export function judge(species: Species, [a, b]: Dish): number {
  const properties = new Set([...INGREDIENTS[a].properties, ...INGREDIENTS[b].properties]);
  if (properties.has(species.hates)) return 0;
  return 3 + 12 * species.loves.filter((p) => properties.has(p)).length;
}

export const dishName = ([a, b]: Dish) => `${INGREDIENTS[a].name} + ${INGREDIENTS[b].name}`;

/** Serves the waiting dish to the current customer and returns the payment. */
export function serve(state: State): number | null {
  if (!state.dish) return null;
  const species = customerIndex(state);
  const pay = judge(SPECIES[species], state.dish);
  state.recipes[`${state.dish[0]}+${state.dish[1]}@${species}`] = pay;
  state.money += pay;
  state.served++;
  state.dish = null;
  return pay;
}

export function upgrade(state: State, key: 'bagLevel' | 'tankLevel'): boolean {
  const cost = upgradeCost(state[key]);
  if (state[key] >= MAX_LEVEL || state.money < cost) return false;
  state.money -= cost;
  state[key]++;
  return true;
}

/** Reads a save, keeping only fields with the expected shape. */
export function parseSave(text: string | null): State {
  const state = newState();
  let data: Partial<Record<keyof State, unknown>>;
  try {
    data = JSON.parse(text ?? '{}') ?? {};
  } catch {
    return state;
  }
  const count = (value: unknown) => (Number.isInteger(value) && (value as number) >= 0 ? (value as number) : 0);
  const isKind = (value: unknown) => Number.isInteger(value) && INGREDIENTS[value as number] !== undefined;
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

  state.storage = state.storage.map((_, i) => count(list(data.storage)[i]));
  state.analyzed = state.analyzed.map((_, i) => list(data.analyzed)[i] === true);
  const dish = list(data.dish);
  if (dish.length === 2 && dish.every(isKind)) state.dish = dish as Dish;
  if (data.recipes && typeof data.recipes === 'object') {
    for (const [key, pay] of Object.entries(data.recipes)) {
      if (/^[0-4]\+[0-4]@[01]$/.test(key)) state.recipes[key] = count(pay);
    }
  }
  state.money = count(data.money);
  state.served = count(data.served);
  state.bagLevel = Math.min(MAX_LEVEL, count(data.bagLevel));
  state.tankLevel = Math.min(MAX_LEVEL, count(data.tankLevel));
  return state;
}
