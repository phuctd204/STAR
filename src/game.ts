// Game data, rules and saved progress. No rendering here, so Node can test it directly.
import { DECOR, STORIES } from './content.ts';

export type Property = 'glow' | 'corrosive' | 'warm' | 'float' | 'calm' | 'sour';

export const PROPERTIES: Record<Property, string> = {
  glow: 'Phát sáng',
  corrosive: 'Ăn mòn',
  warm: 'Giữ nhiệt',
  float: 'Nhẹ bẫng',
  calm: 'An thần',
  sour: 'Chua thanh',
};

export type PlanetId = 'ocean' | 'wind' | 'night' | 'ember';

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
  { id: 'ember', name: 'Hỏa Diệm', color: 0xb5482f, rule: 'Núi lửa: tránh dung nham, hạ nhiệt ở hơi lạnh', unlockAt: 12 },
];

export interface Ingredient {
  name: string;
  color: number;
  properties: Property[];
  planet: PlanetId;
  /** Only a planet's guardian drops it. */
  rare?: boolean;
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
  { name: 'Ớt nham thạch', color: 0xff6a3d, properties: ['warm', 'sour'], planet: 'ember' },
  { name: 'Pha lê lạnh', color: 0x9fd8ff, properties: ['calm', 'sour'], planet: 'ember' },
  { name: 'Nấm tro', color: 0xb8aaa0, properties: ['sour'], planet: 'ember' },
  { name: 'Ngọc vực', color: 0x7fd8ff, properties: ['glow', 'calm'], planet: 'ocean', rare: true },
  { name: 'Lông đá mây', color: 0xfff0c2, properties: ['float', 'warm'], planet: 'wind', rare: true },
  { name: 'Tim nấm cổ', color: 0xff9ad0, properties: ['calm', 'warm'], planet: 'night', rare: true },
  { name: 'Lõi dung nham', color: 0xffb03a, properties: ['warm', 'sour', 'corrosive'], planet: 'ember', rare: true },
];

export const rareOf = (planet: PlanetId) => INGREDIENTS.findIndex((i) => i.rare && i.planet === planet);
/** Extra pay for a dish that uses a rare ingredient. */
export const RARE_BONUS = 15;

export type Mishap = 'purple' | 'float' | 'shrink' | 'spin' | 'grow';

export interface Species {
  name: string;
  color: number;
  loves: Property[];
  hates: Property;
  greetings: string[];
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
    greetings: [
      'Chỗ tôi tối lắm. Cho tôi thứ gì sáng sủa, bụng tôi yếu nên đừng gắt quá.',
      'Lại là tôi. Món nào phát sáng là được, miễn đừng làm rát bụng.',
    ],
    mishap: 'purple',
    mishapText: 'đổi sang màu tím',
    tier: 0,
  },
  {
    name: 'Thợ mỏ Quặng',
    color: 0xc4825a,
    loves: ['corrosive', 'warm'],
    hates: 'glow',
    greetings: [
      'Tôi cần món nóng và đậm, ăn xong rát họng mới đã. Đừng cho gì lấp lánh.',
      'Hết ca rồi. Món gì nóng, gắt, và không chói mắt.',
    ],
    mishap: 'float',
    mishapText: 'bay lơ lửng lên trần',
    tier: 0,
  },
  {
    name: 'Lữ khách Cánh Mỏng',
    color: 0xe6c96b,
    loves: ['float', 'glow'],
    hates: 'warm',
    greetings: [
      'Tôi còn bay đường dài. Món gì nhẹ và sáng là được, đồ nóng làm cánh tôi quăn.',
      'Ghé vội thôi. Nhẹ, sáng, và để nguội giúp tôi.',
    ],
    mishap: 'shrink',
    mishapText: 'co lại còn một nửa',
    tier: 1,
  },
  {
    name: 'Học giả Đêm',
    color: 0x8f7fd1,
    loves: ['calm', 'warm'],
    hates: 'float',
    greetings: [
      'Mấy đêm liền tôi không ngủ được. Cần thứ gì ấm và dịu, và giữ chân tôi trên sàn.',
      'Một bát gì đó ấm và êm. Tôi không muốn bay khi đang đọc.',
    ],
    mishap: 'spin',
    mishapText: 'xoay tít như con quay',
    tier: 2,
  },
  {
    name: 'Thương nhân Vảy Lửa',
    color: 0xd4553f,
    loves: ['sour', 'corrosive'],
    hates: 'calm',
    greetings: [
      'Ta thích vị chua và gắt cho tỉnh người. Món ru ngủ thì cất đi.',
      'Còn mười chuyến hàng nữa. Chua, gắt, đừng làm ta buồn ngủ.',
    ],
    mishap: 'grow',
    mishapText: 'phồng to gấp rưỡi',
    tier: 3,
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

/** One sample from each of three planets, needed to calm the station core. */
export const FINALE_SAMPLES = [4, 6, 9];
export const FINALE_ENERGY = 60;
export const CUSTOMERS_PER_DAY = 3;
export const ANALYSIS_ENERGY = 10;
export const DAILY_ENERGY = 15;
export const FUEL_PRICE = 15;
export const FUEL_AMOUNT = 30;
export const MAX_LEVEL = 3;
export const POINTS_PER_HEART = 3;

export type Dish = [number, number];
export type Gear = 'bagLevel' | 'tankLevel' | 'engineLevel' | 'suitLevel' | 'pulseLevel';
/** 0 burnt, 1 done, 2 perfect. */
export type Quality = 0 | 1 | 2;

export const QUALITY_NAMES = ['cháy cạnh', 'vừa chín', 'hoàn hảo'];
const QUALITY_PAY = [0.5, 1, 1.5];

export interface State {
  storage: number[];
  analyzed: boolean[];
  dish: Dish | null;
  quality: Quality;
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
  /** Friendship points with each species. */
  friends: number[];
  perfects: number;
  orderDone: boolean;
  /** The furthest planet open when today began, so the order does not change mid-day. */
  orderTier: number;
  /** Wrecks already salvaged today. */
  salvaged: number[];
  /** Guardians put to sleep today. */
  bossDown: PlanetId[];
  giants: number;  /** Ids of achievements already rewarded. */
  achieved: string[];
  decor: string[];
  bagLevel: number;
  tankLevel: number;
  engineLevel: number;
  suitLevel: number;
  pulseLevel: number;
}

export const GEAR: Record<Gear, { label: string; value: (state: State) => number; unit: string }> = {
  bagLevel: { label: 'Sức chứa túi', value: (s) => 8 + s.bagLevel * 4, unit: 'món' },
  tankLevel: { label: 'Dưỡng khí', value: (s) => 60 + s.tankLevel * 20, unit: '' },
  engineLevel: { label: 'Bình nhiên liệu', value: (s) => 100 + s.engineLevel * 40, unit: '' },
  suitLevel: { label: 'Độ bền bộ đồ', value: (s) => 100 + s.suitLevel * 25, unit: '' },
  pulseLevel: { label: 'Hồi xung đuổi thú', value: (s) => 9 - s.pulseLevel * 2, unit: 'giây' },
};

export const capacity = (s: State) => GEAR.bagLevel.value(s);
export const maxOxygen = (s: State) => GEAR.tankLevel.value(s);
export const maxFuel = (s: State) => GEAR.engineLevel.value(s);
export const maxHealth = (s: State) => GEAR.suitLevel.value(s);
export const pulseCooldown = (s: State) => GEAR.pulseLevel.value(s);
export const upgradeCost = (level: number) => 40 * (level + 1);
export const isUnlocked = (s: State, planet: PlanetId) => s.served >= PLANETS.find((p) => p.id === planet)!.unlockAt;
export const tier = (s: State) => PLANETS.filter((p) => isUnlocked(s, p.id)).length - 1;
export const hearts = (s: State, species: number) => Math.min(STORIES[species].length, Math.floor(s.friends[species] / POINTS_PER_HEART));

export function customerIndex(s: State): number {
  const visiting = SPECIES.map((_, i) => i).filter((i) => SPECIES[i].tier <= tier(s));
  return visiting[s.served % visiting.length];
}

export const greeting = (s: State) => {
  const lines = SPECIES[customerIndex(s)].greetings;
  return lines[s.day % lines.length];
};

export const newState = (): State => ({
  storage: INGREDIENTS.map(() => 0),
  analyzed: INGREDIENTS.map(() => false),
  dish: null,
  quality: 1,
  recipes: {},
  money: 0,
  served: 0,
  servedToday: 0,
  day: 1,
  energy: 80,
  fuel: 100,
  clues: 0,
  ended: false,
  friends: SPECIES.map(() => 0),
  perfects: 0,
  orderDone: false,
  orderTier: 0,
  salvaged: [],
  bossDown: [],
  giants: 0,
  achieved: [],
  decor: [],
  bagLevel: 0,
  tankLevel: 0,
  engineLevel: 0,
  suitLevel: 0,
  pulseLevel: 0,
});

/** Uses up one sample and some station energy to reveal an ingredient's properties. */
export function analyze(state: State, kind: number): boolean {
  if (state.analyzed[kind] || state.storage[kind] < 1 || state.energy < ANALYSIS_ENERGY) return false;
  state.storage[kind]--;
  state.energy -= ANALYSIS_ENERGY;
  state.analyzed[kind] = true;
  return true;
}

export const canCook = (s: State, a: number, b: number) =>
  !s.dish && (a === b ? s.storage[a] >= 2 : s.storage[a] >= 1 && s.storage[b] >= 1);

export function cook(state: State, a: number, b: number, quality: Quality = 1): boolean {
  if (!canCook(state, a, b)) return false;
  state.storage[a]--;
  state.storage[b]--;
  state.dish = a < b ? [a, b] : [b, a];
  state.quality = quality;
  if (quality === 2) state.perfects++;
  return true;
}

export function judge(species: Species, [a, b]: Dish): number {
  const properties = new Set([...INGREDIENTS[a].properties, ...INGREDIENTS[b].properties]);
  if (properties.has(species.hates)) return 0;
  const rare = INGREDIENTS[a].rare || INGREDIENTS[b].rare ? RARE_BONUS : 0;
  return 3 + 12 * species.loves.filter((p) => properties.has(p)).length + rare;
}

export const dishName = ([a, b]: Dish) => `${INGREDIENTS[a].name} + ${INGREDIENTS[b].name}`;

export interface Served {
  species: number;
  pay: number;
  tip: number;
  clue: string | null;
  /** The story line unlocked by a new heart. */
  story: string | null;
}

/** Serves the waiting dish to the current customer. */
export function serve(state: State): Served | null {
  if (!state.dish || state.servedToday >= CUSTOMERS_PER_DAY) return null;
  const species = customerIndex(state);
  const base = judge(SPECIES[species], state.dish);
  const before = hearts(state, species);
  const pay = base ? Math.round(base * QUALITY_PAY[state.quality]) : 0;
  const tip = pay ? before * 3 + state.decor.length : 0;
  state.recipes[`${state.dish[0]}+${state.dish[1]}@${species}`] = base;
  state.money += pay + tip;
  state.served++;
  state.servedToday++;
  state.dish = null;

  let clue: string | null = null;
  let story: string | null = null;
  if (base >= 15) {
    state.friends[species] += state.quality === 2 ? 2 : 1;
    const now = hearts(state, species);
    if (now > before) {
      story = STORIES[species][now - 1];
      // The last heart comes with a present.
      if (now === STORIES[species].length) state.money += 80;
    }
    // A happy customer shares one clue; each newly opened planet allows two more.
    if (state.clues < Math.min(CLUES.length, (tier(state) + 1) * 2)) clue = CLUES[state.clues++];
  }
  return { species, pay, tip, clue, story };
}

export interface Order {
  kind: number;
  count: number;
  reward: number;
}

/** The delivery asked for today: the same all day, different from day to day. */
export function dailyOrder(state: State): Order {
  const open = INGREDIENTS.map((_, i) => i).filter(
    (i) => !INGREDIENTS[i].rare && PLANETS.findIndex((p) => p.id === INGREDIENTS[i].planet) <= state.orderTier,
  );
  const kind = open[(state.day * 7 + 3) % open.length];
  const count = 2 + (state.day % 3);
  const worth = 1 + PLANETS.findIndex((p) => p.id === INGREDIENTS[kind].planet);
  return { kind, count, reward: count * (7 + worth * 3) };
}

export function deliverOrder(state: State): boolean {
  const { kind, count, reward } = dailyOrder(state);
  if (state.orderDone || state.storage[kind] < count) return false;
  state.storage[kind] -= count;
  state.money += reward;
  state.orderDone = true;
  return true;
}

export interface Achievement {
  id: string;
  name: string;
  goal: string;
  reward: number;
  done: (s: State) => boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', name: 'Bát đầu tiên', goal: 'Phục vụ 1 khách', reward: 10, done: (s) => s.served >= 1 },
  { id: 'regulars', name: 'Quán đông', goal: 'Phục vụ 15 khách', reward: 40, done: (s) => s.served >= 15 },
  { id: 'legend', name: 'Tiếng lành đồn xa', goal: 'Phục vụ 40 khách', reward: 100, done: (s) => s.served >= 40 },
  { id: 'chef', name: 'Tay lửa', goal: 'Nấu 5 món hoàn hảo', reward: 50, done: (s) => s.perfects >= 5 },
  { id: 'scholar', name: 'Nhà nghiên cứu', goal: 'Phân tích mọi nguyên liệu', reward: 120, done: (s) => INGREDIENTS.every((item, i) => item.rare || s.analyzed[i]) },
  { id: 'explorer', name: 'Đi khắp hệ sao', goal: 'Mở cả 4 hành tinh', reward: 60, done: (s) => tier(s) === PLANETS.length - 1 },
  { id: 'friend', name: 'Tri kỷ', goal: 'Đạt 3 tim với một giống khách', reward: 60, done: (s) => SPECIES.some((_, i) => hearts(s, i) === 3) },
  { id: 'home', name: 'Ấm cúng', goal: 'Mua đủ đồ trang trí', reward: 80, done: (s) => s.decor.length === DECOR.length },
  { id: 'giants', name: 'Người ru khổng lồ', goal: 'Ru ngủ trùm 4 lần', reward: 120, done: (s) => s.giants >= 4 },
  { id: 'quiet', name: 'Đêm yên tĩnh', goal: 'Xoa dịu lõi trạm', reward: 200, done: (s) => s.ended },
];

/** Rewards every achievement that has just been reached and returns them. */
export function claimAchievements(state: State): Achievement[] {
  const fresh = ACHIEVEMENTS.filter((a) => !state.achieved.includes(a.id) && a.done(state));
  for (const achievement of fresh) {
    state.achieved.push(achievement.id);
    state.money += achievement.reward;
  }
  return fresh;
}

export function buyDecor(state: State, id: string): boolean {
  const item = DECOR.find((d) => d.id === id);
  if (!item || state.decor.includes(id) || state.money < item.cost) return false;
  state.money -= item.cost;
  state.decor.push(id);
  return true;
}

/** A short line telling the player what to try next. */
export function objective(state: State): string {
  const stocked = state.storage.reduce((sum, n) => sum + n, 0);
  if (state.dish) return 'Đem món ra quầy phục vụ';
  if (state.servedToday >= CUSTOMERS_PER_DAY) return 'Đi ngủ để sang ngày mới';
  if (stocked < 2) return 'Ra cửa khoang đi lấy nguyên liệu';
  if (!state.analyzed.some(Boolean)) return 'Phân tích một mẫu ở bàn phân tích';
  if (canFinish(state)) return 'Đến bàn phân tích, phát cho lõi trạm nghe';
  if (state.clues >= CLUES.length && !state.ended) return `Gom ${FINALE_SAMPLES.map((k) => INGREDIENTS[k].name).join(', ')} và ${FINALE_ENERGY} điện`;
  const next = PLANETS.find((p) => !isUnlocked(state, p.id));
  return next ? `Nấu và phục vụ, còn ${next.unlockAt - state.served} khách nữa mở ${next.name}` : 'Nấu cho khách và nghe họ kể';
}

export type Stop = 'airlock' | 'lab' | 'kitchen' | 'counter' | 'generator' | 'bunk';

/** Where in the station the current objective is carried out. */
export function nextStop(state: State): Stop {
  const stocked = state.storage.reduce((sum, n) => sum + n, 0);
  if (state.dish) return 'counter';
  if (state.servedToday >= CUSTOMERS_PER_DAY) return 'bunk';
  if (stocked < 2) return 'airlock';
  if (!state.analyzed.some(Boolean) || canFinish(state)) return 'lab';
  if (state.clues >= CLUES.length && !state.ended) return FINALE_SAMPLES.every((k) => state.storage[k] > 0) ? 'generator' : 'airlock';
  return 'kitchen';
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
  state.orderDone = false;
  state.orderTier = tier(state);
  state.salvaged = [];
  state.bossDown = [];
  state.energy = Math.max(0, state.energy - DAILY_ENERGY);
  // The station always leaves enough fuel to reach the nearest planet.
  state.fuel = Math.max(state.fuel, 40);
  return spoiled;
}

export function defeatBoss(state: State, planet: PlanetId) {
  if (state.bossDown.includes(planet)) return;
  state.bossDown.push(planet);
  state.giants++;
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
  const ids = (value: unknown, known: { id: string }[]) => known.map((k) => k.id).filter((id) => list(value).includes(id));

  state.storage = state.storage.map((_, i) => count(list(data.storage)[i]));
  state.analyzed = state.analyzed.map((_, i) => list(data.analyzed)[i] === true);
  state.friends = state.friends.map((_, i) => count(list(data.friends)[i]));
  const dish = list(data.dish);
  if (dish.length === 2 && dish.every(isKind)) state.dish = dish as Dish;
  state.quality = count(data.quality, 1, 2) as Quality;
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
  state.perfects = count(data.perfects);
  state.orderDone = data.orderDone === true;
  state.orderTier = count(data.orderTier, tier(state), PLANETS.length - 1);
  state.salvaged = list(data.salvaged).filter((id) => Number.isInteger(id)) as number[];
  state.bossDown = PLANETS.map((p) => p.id).filter((id) => list(data.bossDown).includes(id));
  state.giants = count(data.giants);
  state.achieved = ids(data.achieved, ACHIEVEMENTS);
  state.decor = ids(data.decor, DECOR);
  for (const key of Object.keys(GEAR) as Gear[]) state[key] = count(data[key], 0, MAX_LEVEL);
  state.energy = count(data.energy, state.energy, 100);
  state.fuel = count(data.fuel, state.fuel, maxFuel(state));
  state.clues = count(data.clues, 0, CLUES.length);
  state.ended = data.ended === true;
  return state;
}
