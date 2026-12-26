// Game data, rules and saved progress. No rendering here, so Node can test it directly.
import { DECOR, STORIES } from './content.ts';
import { RECIPES, recipeById, type Recipe } from './recipes.ts';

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
}

/** Ordered by distance: each needs one more ship module than the one before. */
export const PLANETS: Planet[] = [
  { id: 'ocean', name: 'Thủy Lam', color: 0x2f7fb0, rule: 'Biển sâu: càng xuống càng tốn dưỡng khí' },
  { id: 'wind', name: 'Phong Nguyên', color: 0xc99a5b, rule: 'Trọng lực yếu: nhảy xa, coi chừng gió và vực' },
  { id: 'night', name: 'Dạ Vọng', color: 0x6a5a99, rule: 'Nửa tối: đèn soi đường nhưng cũng gọi thú' },
  { id: 'ember', name: 'Hỏa Diệm', color: 0xb5482f, rule: 'Núi lửa: tránh dung nham, hạ nhiệt ở hơi lạnh' },
];

/** The module at index i opens PLANETS[i + 1]. */
export const SHIP_MODULES = [
  { name: 'Khiên thiên thạch', hazard: 'Vành đai thiên thạch', cost: 60 },
  { name: 'Ra-đa tinh vân', hazard: 'Tinh vân mù', cost: 160 },
  { name: 'Vỏ chịu nhiệt', hazard: 'Quầng lửa', cost: 320 },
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

export const planetIndex = (planet: PlanetId) => PLANETS.findIndex((p) => p.id === planet);
export const rareOf = (planet: PlanetId) => INGREDIENTS.findIndex((i) => i.rare && i.planet === planet);

export type Mishap = 'purple' | 'float' | 'shrink' | 'spin' | 'grow';

export interface Species {
  name: string;
  color: number;
  loves: Property[];
  hates: Property;
  greetings: string[];
  mishap: Mishap;
  mishapText: string;
  /** Ship level needed before this species finds the station. */
  tier: number;
}

export const SPECIES: Species[] = [
  {
    name: 'Người Lùm Tinh Vân',
    color: 0x6fc2b0,
    loves: ['glow'],
    hates: 'corrosive',
    greetings: ['Chỗ tôi tối lắm, cho tôi thứ gì sáng sủa nhé.', 'Lại là tôi. Đói quá rồi.'],
    mishap: 'purple',
    mishapText: 'đổi sang màu tím',
    tier: 0,
  },
  {
    name: 'Thợ mỏ Quặng',
    color: 0xc4825a,
    loves: ['corrosive', 'warm'],
    hates: 'glow',
    greetings: ['Cho món nóng và đậm, rát họng mới đã.', 'Hết ca rồi. Nhanh cái tay nào.'],
    mishap: 'float',
    mishapText: 'bay lơ lửng lên trần',
    tier: 0,
  },
  {
    name: 'Lữ khách Cánh Mỏng',
    color: 0xe6c96b,
    loves: ['float', 'glow'],
    hates: 'warm',
    greetings: ['Tôi còn bay đường dài, gói mang đi giúp.', 'Ghé vội thôi.'],
    mishap: 'shrink',
    mishapText: 'co lại còn một nửa',
    tier: 1,
  },
  {
    name: 'Học giả Đêm',
    color: 0x8f7fd1,
    loves: ['calm', 'warm'],
    hates: 'float',
    greetings: ['Mấy đêm liền tôi không ngủ được.', 'Một phần ấm bụng để đọc nốt chương này.'],
    mishap: 'spin',
    mishapText: 'xoay tít như con quay',
    tier: 2,
  },
  {
    name: 'Thương nhân Vảy Lửa',
    color: 0xd4553f,
    loves: ['sour', 'corrosive'],
    hates: 'calm',
    greetings: ['Ta thích vị gắt cho tỉnh người.', 'Còn mười chuyến hàng nữa, làm ngay đi.'],
    mishap: 'grow',
    mishapText: 'phồng to gấp rưỡi',
    tier: 3,
  },
  {
    name: 'Bác Máy Hưu Trí',
    color: 0x9aa9b8,
    loves: ['glow', 'corrosive'],
    hates: 'calm',
    greetings: ['Bộ nhớ đầy, chỉ còn chỗ cho một bữa ngon.', 'Pin yếu. Cho món gì lấp lánh một chút.'],
    mishap: 'spin',
    mishapText: 'xoay tít đến khi nhả khói',
    tier: 0,
  },
  {
    name: 'Sứa Du Mục',
    color: 0xe79ad0,
    loves: ['float', 'calm'],
    hates: 'sour',
    greetings: ['Tôi trôi theo gió sao, ghé ăn rồi trôi tiếp.', 'Cho món nhẹ thôi, kẻo tôi chìm.'],
    mishap: 'float',
    mishapText: 'nổi phồng lên như bóng bay',
    tier: 1,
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

export type Gear = 'bagLevel' | 'tankLevel' | 'engineLevel' | 'suitLevel' | 'pulseLevel' | 'stoveLevel';
/** 0 burnt, 1 done, 2 perfect. */
export type Quality = 0 | 1 | 2;

export const QUALITY_NAMES = ['cháy cạnh', 'vừa chín', 'hoàn hảo'];
const QUALITY_PAY = [0.5, 1, 1.25];

export const MAX_POTS = 4;
/** Price of the third and fourth grow pot. */
export const POT_COSTS = [50, 90];
export const HARVEST = 3;
/** Reputation needed for two, three, four and five stars. */
export const STAR_STEPS = [6, 16, 30, 50];

export interface Pot {
  kind: number;
  /** Day it was planted; ready from the next one. */
  day: number;
}

export interface Today {
  served: number;
  perfect: number;
  /** Wrong dishes and customers turned away. */
  failed: number;
  earned: number;
  tips: number;
}

const newToday = (): Today => ({ served: 0, perfect: 0, failed: 0, earned: 0, tips: 0 });

/** Served at the machine in the bay; some guests want one with their meal. */
export const DRINKS = [
  { name: 'Nước Sao Băng', color: 0x6fc7ff },
  { name: 'Sương Lục', color: 0x8ee6a8 },
  { name: 'Mật Hoàng Hôn', color: 0xffa24a },
];
/** How full a cup should be. */
export const POUR_LINE = 0.8;
export const DRINK_TIP = 6;
export const DRINK_PERFECT = 4;

export interface State {
  storage: number[];
  analyzed: boolean[];
  /** Id of the cooked dish waiting to be served. */
  dish: string | null;
  quality: Quality;
  /** The waiting dish has been boxed and is in the player's hands. */
  packed: boolean;
  reputation: number;
  /** The drink waiting in the player's cup, and whether it was poured exactly. */
  drink: number | null;
  drinkPerfect: boolean;
  /** Right dishes in a row. */
  streak: number;
  /** Id of the dish that pays half again today. */
  special: string;
  pots: (Pot | null)[];
  /** Grow pots unlocked. */
  potCount: number;
  harvests: number;
  today: Today;
  /** Recipes cooked at least once. */
  cooked: string[];
  /** Id of the dish the customer at the counter asked for. */
  order: string | null;
  /** Customers who have come and gone, served or turned away. */
  visits: number;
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
  /** Ship level when today began, so the delivery request does not change mid-day. */
  orderTier: number;
  /** Ship modules fitted, 0 to 3. */
  ship: number;
  /** Wrecks already salvaged today. */
  salvaged: number[];
  /** Guardians put to sleep today. */
  bossDown: PlanetId[];
  giants: number;
  /** Ids of achievements already rewarded. */
  achieved: string[];
  decor: string[];
  bagLevel: number;
  tankLevel: number;
  engineLevel: number;
  suitLevel: number;
  pulseLevel: number;
  stoveLevel: number;
}

export const GEAR: Record<Gear, { label: string; value: (state: State) => number; unit: string }> = {
  bagLevel: { label: 'Túi mẫu', value: (s) => 8 + s.bagLevel * 4, unit: 'món' },
  tankLevel: { label: 'Bình dưỡng khí', value: (s) => 60 + s.tankLevel * 20, unit: '' },
  engineLevel: { label: 'Bình nhiên liệu', value: (s) => 100 + s.engineLevel * 40, unit: '' },
  suitLevel: { label: 'Bộ đồ', value: (s) => 100 + s.suitLevel * 25, unit: 'máu' },
  pulseLevel: { label: 'Máy phát xung', value: (s) => 9 - s.pulseLevel * 2, unit: 'giây' },
  stoveLevel: { label: 'Bếp từ', value: (s) => s.stoveLevel * 15, unit: '% canh lửa chậm hơn' },
};

export const capacity = (s: State) => GEAR.bagLevel.value(s);
export const maxOxygen = (s: State) => GEAR.tankLevel.value(s);
export const maxFuel = (s: State) => GEAR.engineLevel.value(s);
export const maxHealth = (s: State) => GEAR.suitLevel.value(s);
export const pulseCooldown = (s: State) => GEAR.pulseLevel.value(s);
export const upgradeCost = (level: number) => 40 * (level + 1);
export const canReach = (s: State, planet: PlanetId) => planetIndex(planet) <= s.ship;
export const hearts = (s: State, species: number) => Math.min(STORIES[species].length, Math.floor(s.friends[species] / POINTS_PER_HEART));

export function fitModule(state: State): boolean {
  const module = SHIP_MODULES[state.ship];
  if (!module || state.money < module.cost) return false;
  state.money -= module.cost;
  state.ship++;
  return true;
}

export function customerIndex(s: State): number {
  const visiting = SPECIES.map((_, i) => i).filter((i) => SPECIES[i].tier <= s.ship);
  return visiting[s.visits % visiting.length];
}

export const greeting = (s: State) => {
  const lines = SPECIES[customerIndex(s)].greetings;
  return lines[s.day % lines.length];
};

/** A recipe is written into the book once all of its ingredients have been studied. */
export const isKnown = (s: State, recipe: Recipe) => recipe.starter === true || recipe.needs.every((kind) => s.analyzed[kind]);

const INGREDIENT_VALUE: Record<PlanetId, number> = { ocean: 8, wind: 12, night: 16, ember: 20 };
const RARE_VALUE = 40;

/** Longer recipes are worth more than the sum of what goes in. */
export function price(recipe: Recipe): number {
  const parts = recipe.needs.reduce((sum, kind) => sum + (INGREDIENTS[kind].rare ? RARE_VALUE : INGREDIENT_VALUE[INGREDIENTS[kind].planet]), 0);
  return Math.round(parts * (1 + 0.25 * (recipe.needs.length - 2)));
}

export const dishProperties = (recipe: Recipe) => new Set(recipe.needs.flatMap((kind) => INGREDIENTS[kind].properties));

/** Dishes this species might ask for today. */
export function menuFor(state: State, species: number): Recipe[] {
  const { loves, hates } = SPECIES[species];
  const possible = RECIPES.filter(
    (recipe) =>
      isKnown(state, recipe) &&
      recipe.needs.every((kind) => canReach(state, INGREDIENTS[kind].planet) && (!INGREDIENTS[kind].rare || state.storage[kind] > 0)),
  );
  const suited = possible.filter((recipe) => {
    const has = dishProperties(recipe);
    return !has.has(hates) && loves.some((p) => has.has(p));
  });
  return suited.length ? suited : possible;
}

/** What the customer at the counter wants. Chosen on arrival and kept until they leave. */
export function currentOrder(state: State): Recipe {
  const kept = recipeById(state.order);
  if (kept) return kept;
  const menu = menuFor(state, customerIndex(state));
  // Every third guest has heard about the special, if it suits them.
  const special = state.visits % 3 === 1 ? menu.find((r) => r.id === state.special) : undefined;
  const pick = special ?? menu[(state.visits * 5 + state.day * 3) % menu.length];
  state.order = pick.id;
  return pick;
}

export const newState = (): State => ({
  storage: INGREDIENTS.map(() => 0),
  analyzed: INGREDIENTS.map(() => false),
  dish: null,
  quality: 1,
  packed: false,
  drink: null,
  drinkPerfect: false,
  reputation: 0,
  streak: 0,
  special: 'com-chay',
  pots: Array.from({ length: MAX_POTS }, () => null),
  potCount: 2,
  harvests: 0,
  today: newToday(),
  cooked: [],
  order: null,
  visits: 0,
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
  ship: 0,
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
  stoveLevel: 0,
});

/** Uses up one sample and some station energy to reveal an ingredient's properties. */
export function analyze(state: State, kind: number): boolean {
  if (state.analyzed[kind] || state.storage[kind] < 1 || state.energy < ANALYSIS_ENERGY) return false;
  state.storage[kind]--;
  state.energy -= ANALYSIS_ENERGY;
  state.analyzed[kind] = true;
  return true;
}

export const canCook = (s: State, recipe: Recipe) => !s.dish && isKnown(s, recipe) && recipe.needs.every((kind) => s.storage[kind] > 0);

export function cook(state: State, id: string, quality: Quality = 1): boolean {
  const recipe = recipeById(id);
  if (!recipe || !canCook(state, recipe)) return false;
  for (const kind of recipe.needs) state.storage[kind]--;
  state.dish = id;
  state.packed = false;
  state.quality = quality;
  if (quality === 2) state.perfects++;
  if (!state.cooked.includes(id)) state.cooked.push(id);
  return true;
}

export interface Served {
  species: number;
  /** Id of the dish that was handed over. */
  dish: string;
  /** Whether the dish was the one asked for. */
  correct: boolean;
  /** Whether something strange happens to the customer. */
  mishap: boolean;
  pay: number;
  tip: number;
  /** Part of the tip that was for the drink. */
  drinkTip: number;
  critic: boolean;
  clue: string | null;
  /** The story line unlocked by a new heart. */
  story: string | null;
}

function leave(state: State) {
  state.visits++;
  state.servedToday++;
  state.order = null;
}

/** Boxes the dish on the packing table so it can be carried to the counter. */
export function packDish(state: State): boolean {
  if (!state.dish || state.packed) return false;
  state.packed = true;
  return true;
}

export const stars = (s: State) => 1 + STAR_STEPS.filter((step) => s.reputation >= step).length;

/** Extra tip for right dishes in a row. */
export const streakBonus = (streak: number) => Math.min(Math.max(streak - 1, 0), 5) * 2;

export const priceToday = (s: State, recipe: Recipe) => Math.round(price(recipe) * (recipe.id === s.special ? 1.5 : 1));

/** Every fifth day the first guest writes for a food guide. */
export const isCritic = (s: State) => s.day % 5 === 0 && s.servedToday === 0;

/** The drink this guest wants with the meal, if any. Every other guest is thirsty. */
export const wantedDrink = (s: State): number | null => (s.visits % 2 === 1 ? (s.visits + s.day) % DRINKS.length : null);

/** Fills a cup to the given level. Too far from the line and it is poured away. */
export function pour(state: State, drink: number, level: number): boolean {
  const off = Math.abs(level - POUR_LINE);
  if (!DRINKS[drink] || off > 0.12) return false;
  state.drink = drink;
  state.drinkPerfect = off <= 0.04;
  return true;
}

/** Throws the waiting dish away so another can be cooked. The ingredients are lost. */
export function discard(state: State): boolean {
  if (!state.dish) return false;
  state.dish = null;
  state.packed = false;
  state.streak = 0;
  return true;
}

/** Hands the boxed dish to the customer. Only the dish they asked for is paid for. */
export function serve(state: State): Served | null {
  if (!state.dish || !state.packed || state.servedToday >= CUSTOMERS_PER_DAY) return null;
  const species = customerIndex(state);
  const order = currentOrder(state);
  const correct = state.dish === order.id;
  const before = hearts(state, species);
  const handed = state.dish;
  const good = correct && state.quality > 0;
  state.streak = good ? state.streak + 1 : 0;
  const pay = correct ? Math.round(priceToday(state, order) * QUALITY_PAY[state.quality]) : 0;
  const thirst = wantedDrink(state);
  const drunk = pay > 0 && thirst !== null && state.drink === thirst;
  const drinkTip = drunk ? DRINK_TIP + (state.drinkPerfect ? DRINK_PERFECT : 0) : 0;
  const tip = pay ? before * 3 + state.decor.length + (stars(state) - 1) * 2 + streakBonus(state.streak) + drinkTip : 0;
  const critic = isCritic(state);
  if (drunk) state.drink = null;
  state.money += pay + tip;
  state.reputation = Math.max(0, state.reputation + (!correct ? -1 : state.quality) * (critic ? (correct ? 2 : 3) : 1));
  state.today.served++;
  state.today.earned += pay + tip;
  state.today.tips += tip;
  if (!correct) state.today.failed++;
  else if (state.quality === 2) state.today.perfect++;
  state.served++;
  state.dish = null;
  state.packed = false;
  leave(state);

  let clue: string | null = null;
  let story: string | null = null;
  if (correct && state.quality > 0) {
    state.friends[species] += state.quality === 2 ? 2 : 1;
    const now = hearts(state, species);
    if (now > before) {
      story = STORIES[species][now - 1];
      // The last heart comes with a present.
      if (now === STORIES[species].length) state.money += 80;
    }
    // A happy customer shares one clue; each ship module allows two more.
    if (state.clues < Math.min(CLUES.length, (state.ship + 1) * 2)) clue = CLUES[state.clues++];
  }
  return { species, dish: handed, correct, mishap: !correct || state.quality === 0, pay, tip, drinkTip, critic, clue, story };
}

/** Sends the customer away unfed, for when the dish cannot be made. */
export function refuse(state: State): boolean {
  if (state.servedToday >= CUSTOMERS_PER_DAY) return false;
  state.streak = 0;
  state.reputation = Math.max(0, state.reputation - (isCritic(state) ? 3 : 1));
  state.today.failed++;
  leave(state);
  return true;
}

export const isGrown = (s: State, pot: Pot | null) => pot !== null && s.day > pot.day;

export function plant(state: State, slot: number, kind: number): boolean {
  if (slot >= state.potCount || state.pots[slot] || state.storage[kind] < 1 || INGREDIENTS[kind].rare) return false;
  state.storage[kind]--;
  state.pots[slot] = { kind, day: state.day };
  return true;
}

export function harvest(state: State, slot: number): boolean {
  const pot = state.pots[slot];
  if (!pot || !isGrown(state, pot)) return false;
  state.storage[pot.kind] += HARVEST;
  state.pots[slot] = null;
  state.harvests++;
  return true;
}

export function buyPot(state: State): boolean {
  const cost = POT_COSTS[state.potCount - 2];
  if (cost === undefined || state.money < cost) return false;
  state.money -= cost;
  state.potCount++;
  return true;
}

export interface Order {
  kind: number;
  count: number;
  reward: number;
}

/** The delivery asked for today: the same all day, different from day to day. */
export function dailyOrder(state: State): Order {
  const open = INGREDIENTS.map((_, i) => i).filter((i) => !INGREDIENTS[i].rare && planetIndex(INGREDIENTS[i].planet) <= state.orderTier);
  const kind = open[(state.day * 7 + 3) % open.length];
  const count = 2 + (state.day % 3);
  const worth = 1 + planetIndex(INGREDIENTS[kind].planet);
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
  { id: 'menu', name: 'Thực đơn dày', goal: 'Nấu đủ 10 món khác nhau', reward: 90, done: (s) => s.cooked.length >= 10 },
  { id: 'scholar', name: 'Nhà nghiên cứu', goal: 'Phân tích mọi nguyên liệu', reward: 120, done: (s) => INGREDIENTS.every((item, i) => item.rare || s.analyzed[i]) },
  { id: 'explorer', name: 'Đi khắp hệ sao', goal: 'Lắp đủ ba mô-đun tàu', reward: 60, done: (s) => s.ship === SHIP_MODULES.length },
  { id: 'friend', name: 'Tri kỷ', goal: 'Đạt 3 tim với một giống khách', reward: 60, done: (s) => SPECIES.some((_, i) => hearts(s, i) === 3) },
  { id: 'home', name: 'Ấm cúng', goal: 'Mua đủ đồ trang trí', reward: 80, done: (s) => s.decor.length === DECOR.length },
  { id: 'giants', name: 'Người ru khổng lồ', goal: 'Ru ngủ trùm 4 lần', reward: 120, done: (s) => s.giants >= 4 },
  { id: 'quiet', name: 'Đêm yên tĩnh', goal: 'Xoa dịu lõi trạm', reward: 200, done: (s) => s.ended },
  { id: 'garden', name: 'Mát tay', goal: 'Thu hoạch 10 chậu', reward: 60, done: (s) => s.harvests >= 10 },
  { id: 'stars', name: 'Năm sao', goal: 'Đưa quán lên 5 sao', reward: 150, done: (s) => stars(s) === 5 },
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

export type Stop = 'airlock' | 'lab' | 'kitchen' | 'packing' | 'counter' | 'generator' | 'bunk' | 'garden' | 'drinks';

export interface Task {
  stop: Stop;
  text: string;
}

/** What to do next and where. */
export function task(state: State): Task {
  const thirst = state.servedToday < CUSTOMERS_PER_DAY ? wantedDrink(state) : null;
  if (state.dish && state.packed && thirst !== null && state.drink !== thirst) return { stop: 'drinks', text: `Rót ${DRINKS[thirst].name} cho khách` };
  if (state.dish) return state.packed ? { stop: 'counter', text: 'Đưa hộp món cho khách' } : { stop: 'packing', text: 'Đóng gói món ở khoang phục vụ' };
  if (canFinish(state)) return { stop: 'lab', text: 'Phát cho lõi trạm nghe' };
  if (state.servedToday >= CUSTOMERS_PER_DAY) return { stop: 'bunk', text: 'Hết khách, đi ngủ' };
  if (state.clues >= CLUES.length && !state.ended) {
    const missing = FINALE_SAMPLES.filter((k) => !state.storage[k]).map((k) => INGREDIENTS[k].name);
    if (missing.length) return { stop: 'airlock', text: `Tìm ${missing.join(', ')} cho lõi trạm` };
    return { stop: 'generator', text: `Nạp đủ ${FINALE_ENERGY} điện` };
  }
  const module = SHIP_MODULES[state.ship];
  if (module && state.money >= module.cost) return { stop: 'lab', text: `Lắp ${module.name} cho tàu` };
  const order = currentOrder(state);
  if (canCook(state, order)) return { stop: 'kitchen', text: `Nấu ${order.name}` };
  if (state.pots.some((pot) => isGrown(state, pot))) return { stop: 'garden', text: 'Thu hoạch vườn thủy canh' };
  // Studying a sample is worth it while there are recipes left to learn.
  if (state.energy >= ANALYSIS_ENERGY && state.storage.some((n, kind) => n > 1 && !state.analyzed[kind])) {
    return { stop: 'lab', text: 'Phân tích mẫu để mở công thức mới' };
  }
  const missing = order.needs.filter((kind) => !state.storage[kind]).map((kind) => INGREDIENTS[kind].name);
  return { stop: 'airlock', text: `${order.name}: đi tìm ${missing.join(', ')}` };
}

/** The steps of a first shift, shown until the first night. */
export function firstShift(s: State): { text: string; done: boolean }[] {
  if (s.day > 1) return [];
  const cooked = s.cooked.length > 0;
  return [
    { text: 'Ra cửa khoang lấy nguyên liệu', done: cooked || s.storage.some((n) => n > 0) },
    { text: 'Nấu món khách gọi', done: cooked },
    { text: 'Đóng gói và giao tại quầy', done: s.served > 0 },
    { text: 'Phân tích một nguyên liệu', done: s.analyzed.some(Boolean) },
    { text: 'Đi ngủ để sang ngày mới', done: false },
  ];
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
  state.drink = null;
  state.today = newToday();
  // Picked in the morning so it cannot change while the shop is open.
  const offered = RECIPES.filter((r) => isKnown(state, r) && r.needs.every((k) => !INGREDIENTS[k].rare && canReach(state, INGREDIENTS[k].planet)));
  state.special = offered[(state.day * 5) % offered.length].id;
  state.order = null;
  state.orderDone = false;
  state.orderTier = state.ship;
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
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
  const ids = (value: unknown, known: { id: string }[]) => known.map((k) => k.id).filter((id) => list(value).includes(id));
  const recipeId = (value: unknown) => (typeof value === 'string' && recipeById(value) ? value : null);

  state.storage = state.storage.map((_, i) => count(list(data.storage)[i]));
  state.analyzed = state.analyzed.map((_, i) => list(data.analyzed)[i] === true);
  state.friends = state.friends.map((_, i) => count(list(data.friends)[i]));
  state.dish = recipeId(data.dish);
  state.order = recipeId(data.order);
  state.cooked = ids(data.cooked, RECIPES);
  state.quality = count(data.quality, 1, 2) as Quality;
  state.packed = state.dish !== null && data.packed === true;
  const drink = count(data.drink, -1);
  state.drink = DRINKS[drink] ? drink : null;
  state.drinkPerfect = state.drink !== null && data.drinkPerfect === true;
  state.reputation = count(data.reputation);
  state.streak = count(data.streak);
  state.special = recipeId(data.special) ?? state.special;
  state.potCount = Math.max(2, count(data.potCount, 2, MAX_POTS));
  state.pots = state.pots.map((_, i) => {
    const pot = list(data.pots)[i] as Partial<Pot> | null | undefined;
    const kind = count(pot?.kind, -1);
    return INGREDIENTS[kind] && !INGREDIENTS[kind].rare ? { kind, day: count(pot?.day, 1) } : null;
  });
  state.harvests = count(data.harvests);
  const today = (data.today ?? {}) as Partial<Today>;
  for (const key of Object.keys(state.today) as (keyof Today)[]) state.today[key] = count(today[key]);
  state.money = count(data.money);
  state.served = count(data.served);
  state.visits = count(data.visits, state.served);
  state.servedToday = count(data.servedToday, 0, CUSTOMERS_PER_DAY);
  state.day = Math.max(1, count(data.day, 1));
  state.perfects = count(data.perfects);
  state.orderDone = data.orderDone === true;
  // Saves from before ship modules opened planets by customers served.
  state.ship = count(data.ship, [3, 7, 12].filter((n) => state.served >= n).length, SHIP_MODULES.length);
  state.orderTier = count(data.orderTier, state.ship, SHIP_MODULES.length);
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
