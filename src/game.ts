// Game data, rules and saved progress. No rendering here, so Node can test it directly.

export type Property = 'glow' | 'corrosive' | 'warm' | 'float' | 'calm';

export const PROPERTIES: Record<Property, string> = {
  glow: 'Phát sáng',
  corrosive: 'Ăn mòn',
  warm: 'Giữ nhiệt',
  float: 'Nhẹ bẫng',
  calm: 'An thần',
};

export type PlanetId = 'ocean' | 'wind' | 'night';

export interface Planet {
  id: PlanetId;
  name: string;
  color: number;
  rule: string;
  /** Customers that must have been served before the planet opens. */
  unlockAt: number;
}

export const PLANETS: Planet[] = [
  { id: 'ocean', name: 'Thủy Lam', color: 0x2f7fb0, rule: 'Biển sâu: càng xuống càng tốn dưỡng khí', unlockAt: 0 },
  { id: 'wind', name: 'Phong Nguyên', color: 0xc99a5b, rule: 'Trọng lực yếu: nhảy xa, coi chừng gió và vực', unlockAt: 3 },
  { id: 'night', name: 'Dạ Vọng', color: 0x6a5a99, rule: 'Nửa tối: đèn soi đường nhưng cũng gọi thú', unlockAt: 7 },
];

export interface Ingredient {
  name: string;
  color: number;
  properties: Property[];
  planet: PlanetId;
}

export const INGREDIENTS: Ingredient[] = [
  { name: 'Tảo đèn', color: 0x8ee6a8, properties: ['glow'], planet: 'ocean' },
  { name: 'Nấm áp suất', color: 0xd9a066, properties: ['warm'], planet: 'ocean' },
  { name: 'Muối tinh thể', color: 0xdfe8f0, properties: ['corrosive'], planet: 'ocean' },
  { name: 'Rong sắt', color: 0x8a9bb0, properties: ['corrosive', 'warm'], planet: 'ocean' },
  { name: 'Quả bọt', color: 0xf08a8a, properties: ['glow', 'warm'], planet: 'ocean' },
  { name: 'Bông đá', color: 0xf3ead2, properties: ['float'], planet: 'wind' },
  { name: 'Quả gió', color: 0xf2d35e, properties: ['float', 'glow'], planet: 'wind' },
  { name: 'Rêu ấm', color: 0x9fbf5a, properties: ['warm', 'calm'], planet: 'wind' },
  { name: 'Hoa đêm', color: 0xc9a2f0, properties: ['calm'], planet: 'night' },
  { name: 'Nấm đèn', color: 0x7fe3e0, properties: ['glow', 'calm'], planet: 'night' },
  { name: 'Nhựa đen', color: 0x6d6478, properties: ['corrosive', 'float'], planet: 'night' },
];

export type Mishap = 'purple' | 'float' | 'shrink' | 'spin';

export interface Species {
  name: string;
  color: number;
  loves: Property[];
  hates: Property;
  greeting: string;
  mishap: Mishap;
  mishapText: string;
  /** Index in PLANETS that must be open before this species visits. */
  tier: number;
}

export const SPECIES: Species[] = [
  {
    name: 'Người Lùm Tinh Vân',
    color: 0x6fc2b0,
    loves: ['glow'],
    hates: 'corrosive',
    greeting: 'Chỗ tôi tối lắm. Cho tôi thứ gì sáng sủa, bụng tôi yếu nên đừng gắt quá.',
    mishap: 'purple',
    mishapText: 'đổi sang màu tím',
    tier: 0,
  },
  {
    name: 'Thợ mỏ Quặng',
    color: 0xc4825a,
    loves: ['corrosive', 'warm'],
    hates: 'glow',
    greeting: 'Tôi cần món nóng và đậm, ăn xong rát họng mới đã. Đừng cho gì lấp lánh.',
    mishap: 'float',
    mishapText: 'bay lơ lửng lên trần',
    tier: 0,
  },
  {
    name: 'Lữ khách Cánh Mỏng',
    color: 0xe6c96b,
    loves: ['float', 'glow'],
    hates: 'warm',
    greeting: 'Tôi còn bay đường dài. Món gì nhẹ và sáng là được, đồ nóng làm cánh tôi quăn.',
    mishap: 'shrink',
    mishapText: 'co lại còn một nửa',
    tier: 1,
  },
  {
    name: 'Học giả Đêm',
    color: 0x8f7fd1,
    loves: ['calm', 'warm'],
    hates: 'float',
    greeting: 'Mấy đêm liền tôi không ngủ được. Cần thứ gì ấm và dịu, và giữ chân tôi trên sàn.',
    mishap: 'spin',
    mishapText: 'xoay tít như con quay',
    tier: 2,
  },
];

/** Pieces of the previous keeper's story, told by happy customers. */
export const CLUES: string[] = [
  '“Người trông trạm trước hay hỏi tôi: sinh vật quê anh có ngủ không?”',
  '“Dạo này cá ở Thủy Lam bơi ngược dòng, như đang trốn một tiếng gì đó.”',
  '“Trên Phong Nguyên, đá rung theo nhịp. Cứ đúng nửa đêm giờ trạm.”',
  '“Người trước mua rất nhiều pin. Họ bảo lõi trạm đang phát ra thứ gì.”',
  '“Ở Dạ Vọng không ai ngủ nữa. Tín hiệu đến từ trên trời, từ chính cái trạm này.”',
  '“Nhật ký cuối: lõi trạm cũ kêu cứu quá to. Muốn nó dịu đi phải cho nó nghe lại ba thế giới: Quả bọt, Quả gió, Nấm đèn.”',
];

/** One sample from each planet, needed to calm the station core. */
export const FINALE_SAMPLES = [4, 6, 9];
export const FINALE_ENERGY = 60;
export const CUSTOMERS_PER_DAY = 3;
export const ANALYSIS_ENERGY = 10;
export const DAILY_ENERGY = 15;
export const FUEL_PRICE = 15;
export const FUEL_AMOUNT = 30;
export const MAX_LEVEL = 3;

export type Dish = [number, number];
export type Gear = 'bagLevel' | 'tankLevel' | 'engineLevel' | 'suitLevel';

export interface State {
  storage: number[];
  analyzed: boolean[];
  dish: Dish | null;
  /** Payment for each tried combination, keyed "a+b@species". 0 means a mishap. */
  recipes: Record<string, number>;
  money: number;
  served: number;
  servedToday: number;
  day: number;
  energy: number;
  fuel: number;
  clues: number;
  ended: boolean;
  bagLevel: number;
  tankLevel: number;
  engineLevel: number;
  suitLevel: number;
}

export const GEAR: Record<Gear, { label: string; value: (state: State) => number }> = {
  bagLevel: { label: 'Sức chứa túi', value: (s) => 8 + s.bagLevel * 4 },
  tankLevel: { label: 'Dưỡng khí', value: (s) => 60 + s.tankLevel * 20 },
  engineLevel: { label: 'Bình nhiên liệu', value: (s) => 100 + s.engineLevel * 40 },
  suitLevel: { label: 'Độ bền bộ đồ', value: (s) => 100 + s.suitLevel * 25 },
};

export const capacity = (s: State) => GEAR.bagLevel.value(s);
export const maxOxygen = (s: State) => GEAR.tankLevel.value(s);
export const maxFuel = (s: State) => GEAR.engineLevel.value(s);
export const maxHealth = (s: State) => GEAR.suitLevel.value(s);
export const upgradeCost = (level: number) => 40 * (level + 1);
export const isUnlocked = (s: State, planet: PlanetId) => s.served >= PLANETS.find((p) => p.id === planet)!.unlockAt;
export const tier = (s: State) => PLANETS.filter((p) => isUnlocked(s, p.id)).length - 1;

export function customerIndex(s: State): number {
  const visiting = SPECIES.map((_, i) => i).filter((i) => SPECIES[i].tier <= tier(s));
  return visiting[s.served % visiting.length];
}

export const newState = (): State => ({
  storage: INGREDIENTS.map(() => 0),
  analyzed: INGREDIENTS.map(() => false),
  dish: null,
  recipes: {},
  money: 0,
  served: 0,
  servedToday: 0,
  day: 1,
  energy: 80,
  fuel: 100,
  clues: 0,
  ended: false,
  bagLevel: 0,
  tankLevel: 0,
  engineLevel: 0,
  suitLevel: 0,
});

/** Uses up one sample and some station energy to reveal an ingredient's properties. */
export function analyze(state: State, kind: number): boolean {
  if (state.analyzed[kind] || state.storage[kind] < 1 || state.energy < ANALYSIS_ENERGY) return false;
  state.storage[kind]--;
  state.energy -= ANALYSIS_ENERGY;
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

export interface Served {
  species: number;
  pay: number;
  clue: string | null;
}

/** Serves the waiting dish to the current customer. */
export function serve(state: State): Served | null {
  if (!state.dish || state.servedToday >= CUSTOMERS_PER_DAY) return null;
  const species = customerIndex(state);
  const pay = judge(SPECIES[species], state.dish);
  state.recipes[`${state.dish[0]}+${state.dish[1]}@${species}`] = pay;
  state.money += pay;
  state.served++;
  state.servedToday++;
  state.dish = null;
  // A happy customer shares one clue; each newly opened planet allows two more.
  let clue: string | null = null;
  if (pay >= 15 && state.clues < Math.min(CLUES.length, (tier(state) + 1) * 2)) clue = CLUES[state.clues++];
  return { species, pay, clue };
}

/** Starts the next day and returns how many samples spoiled. */
export function endDay(state: State): number {
  let spoiled = 0;
  state.storage = state.storage.map((count) => {
    const lost = Math.floor(count / 3);
    spoiled += lost;
    return count - lost;
  });
  state.day++;
  state.servedToday = 0;
  state.energy = Math.max(0, state.energy - DAILY_ENERGY);
  // The station always leaves enough fuel to reach the nearest planet.
  state.fuel = Math.max(state.fuel, 40);
  return spoiled;
}

export const fuelValue = (kind: number) => (INGREDIENTS[kind].properties.includes('warm') ? 25 : 10);

/** Burns one sample in the generator. */
export function burn(state: State, kind: number): boolean {
  if (state.storage[kind] < 1 || state.energy >= 100) return false;
  state.storage[kind]--;
  state.energy = Math.min(100, state.energy + fuelValue(kind));
  return true;
}

export function refuel(state: State): boolean {
  if (state.money < FUEL_PRICE || state.fuel >= maxFuel(state)) return false;
  state.money -= FUEL_PRICE;
  state.fuel = Math.min(maxFuel(state), state.fuel + FUEL_AMOUNT);
  return true;
}

export function upgrade(state: State, key: Gear): boolean {
  const cost = upgradeCost(state[key]);
  if (state[key] >= MAX_LEVEL || state.money < cost) return false;
  state.money -= cost;
  state[key]++;
  return true;
}

export const canFinish = (s: State) =>
  !s.ended && s.clues >= CLUES.length && s.energy >= FINALE_ENERGY && FINALE_SAMPLES.every((k) => s.storage[k] > 0);

export function finish(state: State): boolean {
  if (!canFinish(state)) return false;
  for (const kind of FINALE_SAMPLES) state.storage[kind]--;
  state.energy -= FINALE_ENERGY;
  state.ended = true;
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
  const count = (value: unknown, fallback = 0, max = Number.MAX_SAFE_INTEGER) =>
    Number.isInteger(value) && (value as number) >= 0 ? Math.min(value as number, max) : fallback;
  const isKind = (value: unknown) => Number.isInteger(value) && INGREDIENTS[value as number] !== undefined;
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

  state.storage = state.storage.map((_, i) => count(list(data.storage)[i]));
  state.analyzed = state.analyzed.map((_, i) => list(data.analyzed)[i] === true);
  const dish = list(data.dish);
  if (dish.length === 2 && dish.every(isKind)) state.dish = dish as Dish;
  if (data.recipes && typeof data.recipes === 'object') {
    for (const [key, pay] of Object.entries(data.recipes)) {
      const [, a, b, who] = /^(\d+)\+(\d+)@(\d+)$/.exec(key) ?? [];
      if (isKind(Number(a)) && isKind(Number(b)) && SPECIES[Number(who)]) state.recipes[key] = count(pay);
    }
  }
  state.money = count(data.money);
  state.served = count(data.served);
  state.servedToday = count(data.servedToday, 0, CUSTOMERS_PER_DAY);
  state.day = Math.max(1, count(data.day, 1));
  for (const key of Object.keys(GEAR) as Gear[]) state[key] = count(data[key], 0, MAX_LEVEL);
  state.energy = count(data.energy, state.energy, 100);
  state.fuel = count(data.fuel, state.fuel, maxFuel(state));
  state.clues = count(data.clues, 0, CLUES.length);
  state.ended = data.ended === true;
  return state;
}
