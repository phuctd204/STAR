import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as G from '../src/game.ts';
import { RECIPES, recipeById } from '../src/recipes.ts';
import { parseSettings } from '../src/settings.ts';

/** Cooks, boxes and hands over in one step. */
const deliver = (state: G.State, id: string, quality: G.Quality = 1) => {
  G.cook(state, id, quality);
  G.packDish(state);
  return G.serve(state)!;
};

/** Fills the store with enough of everything to cook any recipe a few times. */
const stocked = () => {
  const state = G.newState();
  state.storage = state.storage.map(() => 9);
  return state;
};

test('every recipe is sound and longer ones are worth more', () => {
  assert.equal(new Set(RECIPES.map((r) => r.id)).size, RECIPES.length);
  for (const recipe of RECIPES) {
    assert.ok(recipe.needs.length >= 2 && recipe.needs.length <= 4, recipe.name);
    assert.equal(new Set(recipe.needs).size, recipe.needs.length, recipe.name);
    assert.ok(recipe.needs.every((k) => G.INGREDIENTS[k]), recipe.name);
  }
  assert.ok(G.price(recipeById('lau-nham')!) > G.price(recipeById('pho-tao')!) * 2);
  assert.ok(G.price(recipeById('pho-loi')!) > G.price(recipeById('lau-nham')!));
});

test('recipes are learned by studying their ingredients', () => {
  const state = G.newState();
  assert.ok(G.isKnown(state, recipeById('pho-tao')!));
  assert.ok(!G.isKnown(state, recipeById('che-bot')!));
  state.analyzed[4] = true;
  state.analyzed[0] = true;
  assert.ok(G.isKnown(state, recipeById('che-bot')!));
});

test('cooking follows the recipe and needs every ingredient', () => {
  const state = G.newState();
  state.storage[0] = 1;
  assert.equal(G.cook(state, 'pho-tao'), false);
  state.storage[1] = 1;
  assert.equal(G.cook(state, 'che-bot'), false);
  assert.equal(G.cook(state, 'pho-tao'), true);
  assert.deepEqual(state.storage.slice(0, 2), [0, 0]);
  assert.equal(state.dish, 'pho-tao');
  assert.deepEqual(state.cooked, ['pho-tao']);
});

test('only the dish that was ordered is paid for', () => {
  const state = stocked();
  const order = G.currentOrder(state);
  const right = deliver(state, order.id);
  assert.equal(right.pay, G.price(order));
  assert.equal(right.mishap, false);

  const next = G.currentOrder(state);
  const wrong = deliver(state, RECIPES.find((r) => r.starter && r.id !== next.id)!.id);
  assert.equal(wrong.pay, 0);
  assert.equal(wrong.mishap, true);
});

test('cooking quality changes the pay and perfect dishes build friendship faster', () => {
  const state = stocked();
  const order = G.currentOrder(state);
  const burnt = deliver(state, order.id, 0);
  assert.equal(burnt.pay, Math.round(G.price(order) / 2));
  assert.equal(state.friends[burnt.species], 0);
  const perfect = deliver(state, G.currentOrder(state).id, 2);
  assert.equal(state.friends[perfect.species], 2);
});

test('a customer who cannot be fed can be sent away, and three leave a day', () => {
  const state = G.newState();
  const first = G.customerIndex(state);
  assert.equal(G.refuse(state), true);
  assert.notEqual(G.customerIndex(state), first);
  G.refuse(state);
  G.refuse(state);
  assert.equal(G.refuse(state), false);
  assert.equal(state.served, 0);
  G.endDay(state);
  assert.equal(G.refuse(state), true);
});

test('customers only order what is known and within reach', () => {
  const state = G.newState();
  for (let visit = 0; visit < 30; visit++) {
    state.visits = visit;
    state.order = null;
    const order = G.currentOrder(state);
    assert.ok(G.isKnown(state, order), order.name);
    assert.ok(order.needs.every((k) => G.INGREDIENTS[k].planet === 'ocean'), order.name);
  }
});

test('every species has a dish to order once its planet is in reach', () => {
  for (const [i, species] of G.SPECIES.entries()) {
    const state = G.newState();
    state.ship = species.tier;
    state.analyzed = state.analyzed.map((_, k) => G.planetIndex(G.INGREDIENTS[k].planet) <= species.tier && !G.INGREDIENTS[k].rare);
    const suited = G.menuFor(state, i).filter((r) => !G.dishProperties(r).has(species.hates));
    assert.ok(suited.length, species.name);
  }
});

test('ship modules are bought in order and open the far planets', () => {
  const state = G.newState();
  assert.ok(G.canReach(state, 'ocean') && !G.canReach(state, 'wind'));
  assert.equal(G.fitModule(state), false);
  state.money = 1000;
  for (let i = 0; i < 3; i++) assert.equal(G.fitModule(state), true);
  assert.equal(G.fitModule(state), false);
  assert.equal(state.money, 1000 - 60 - 160 - 320);
  assert.ok(G.canReach(state, 'ember'));
  const visitors = new Set(Array.from({ length: G.SPECIES.length }, (_, visits) => G.customerIndex({ ...state, visits })));
  assert.equal(visitors.size, G.SPECIES.length);
});

test('happy customers give clues, limited by the ship modules fitted', () => {
  const state = G.newState();
  const eat = () => {
    state.storage = state.storage.map(() => 9);
    state.servedToday = 0;
    deliver(state, G.currentOrder(state).id);
  };
  for (let i = 0; i < 10; i++) eat();
  assert.equal(state.clues, 2);
  state.ship = 3;
  for (let i = 0; i < 10; i++) eat();
  assert.equal(state.clues, G.CLUES.length);
});

test('the marker follows the current task', () => {
  const state = G.newState();
  assert.equal(G.task(state).stop, 'airlock');
  for (const kind of G.currentOrder(state).needs) state.storage[kind] = 1;
  assert.equal(G.task(state).stop, 'kitchen');
  state.dish = G.currentOrder(state).id;
  assert.equal(G.task(state).stop, 'packing');
  assert.equal(G.packDish(state), true);
  assert.equal(G.task(state).stop, 'counter');
  state.dish = null;
  state.money = 60;
  assert.equal(G.task(state).stop, 'lab');
  state.money = 0;
  state.servedToday = G.CUSTOMERS_PER_DAY;
  assert.equal(G.task(state).stop, 'bunk');
});

test('analysis uses a sample and energy, once', () => {
  const state = G.newState();
  assert.equal(G.analyze(state, 0), false);
  state.storage[0] = 2;
  assert.equal(G.analyze(state, 0), true);
  assert.equal(G.analyze(state, 0), false);
  assert.equal(state.storage[0], 1);
  assert.equal(state.energy, 70);
});

test('a third of each sample stack spoils overnight', () => {
  const state = G.newState();
  state.storage[0] = 2;
  state.storage[1] = 7;
  state.fuel = 3;
  assert.equal(G.endDay(state), 2);
  assert.deepEqual(state.storage.slice(0, 2), [2, 5]);
  assert.equal(state.day, 2);
  assert.equal(state.energy, 65);
  assert.equal(state.fuel, 40);
});

test('generator and fuel purchases respect their limits', () => {
  const state = G.newState();
  state.storage[1] = 2;
  assert.equal(G.burn(state, 1), true);
  assert.equal(state.energy, 100);
  assert.equal(G.burn(state, 1), false);
  assert.equal(G.refuel(state), false);
  state.fuel = 90;
  state.money = 20;
  assert.equal(G.refuel(state), true);
  assert.equal(state.fuel, 100);
});

test('upgrades need enough money and stop at the top level', () => {
  const state = G.newState();
  assert.equal(G.upgrade(state, 'bagLevel'), false);
  state.money = 1000;
  for (let i = 0; i < 3; i++) assert.equal(G.upgrade(state, 'bagLevel'), true);
  assert.equal(G.upgrade(state, 'bagLevel'), false);
  assert.equal(state.money, 1000 - 40 - 80 - 120);
});

test('the ending needs every clue, three samples and energy', () => {
  const state = G.newState();
  state.clues = G.CLUES.length;
  assert.equal(G.finish(state), false);
  for (const kind of G.FINALE_SAMPLES) state.storage[kind] = 1;
  assert.equal(G.finish(state), true);
  assert.equal(state.ended, true);
  assert.equal(G.finish(state), false);
});

test('saves round-trip, older saves load and bad data is dropped', () => {
  const state = G.newState();
  Object.assign(state, { money: 7, day: 4, clues: 3, dish: 'banh-mi', order: 'pho-tao', cooked: ['pho-tao'], ship: 2, engineLevel: 2, fuel: 150 });
  assert.deepEqual(G.parseSave(JSON.stringify(state)), state);
  // Before ship modules, planets opened with customers served; old dishes were pairs of numbers.
  const old = G.parseSave('{"storage":[1,2,3,4,5],"money":25,"served":8,"dish":[0,1],"recipes":{"0+1@0":15}}');
  assert.equal(old.storage.length, G.INGREDIENTS.length);
  assert.equal(old.ship, 2);
  assert.equal(old.visits, 8);
  assert.equal(old.dish, null);
  assert.deepEqual(G.parseSave('not json'), G.newState());
  assert.deepEqual(G.parseSave('{"money":-5,"dish":"nothing","order":7,"cooked":["x"],"ship":-1}'), G.newState());
});

test('the daily delivery can be made once and returns the next day', () => {
  const state = G.newState();
  const { kind, count, reward } = G.dailyOrder(state);
  assert.equal(G.deliverOrder(state), false);
  state.storage[kind] = count * 2;
  assert.equal(G.deliverOrder(state), true);
  assert.equal(state.money, reward);
  assert.equal(G.deliverOrder(state), false);
  G.endDay(state);
  assert.equal(state.orderDone, false);
});

test('the delivery stays the same when a module is fitted mid-day', () => {
  const state = G.newState();
  const before = G.dailyOrder(state);
  state.ship = 3;
  assert.deepEqual(G.dailyOrder(state), before);
  G.endDay(state);
  assert.equal(state.orderTier, 3);
  for (let day = 1; day < 60; day++) {
    state.day = day;
    assert.ok(!G.INGREDIENTS[G.dailyOrder(state).kind].rare);
  }
});

test('achievements and decorations are granted once', () => {
  const state = G.newState();
  state.served = 1;
  assert.deepEqual(G.claimAchievements(state).map((a) => a.id), ['first']);
  assert.deepEqual(G.claimAchievements(state), []);
  state.money = 30;
  assert.equal(G.buyDecor(state, 'rug'), true);
  assert.equal(G.buyDecor(state, 'rug'), false);
  assert.equal(state.money, 0);
});

test('guardians and wrecks return the next day', () => {
  const state = G.newState();
  G.defeatBoss(state, 'ocean');
  G.defeatBoss(state, 'ocean');
  state.salvaged.push(1);
  assert.equal(state.giants, 1);
  assert.deepEqual(G.parseSave(JSON.stringify(state)).bossDown, ['ocean']);
  G.endDay(state);
  assert.deepEqual(state.bossDown, []);
  assert.deepEqual(state.salvaged, []);
});

test('a dish must be boxed before it can be handed over', () => {
  const state = stocked();
  G.cook(state, G.currentOrder(state).id);
  assert.equal(G.serve(state), null);
  assert.equal(G.packDish(state), true);
  assert.equal(G.packDish(state), false);
  assert.ok(G.serve(state));
  assert.equal(state.packed, false);
});

test('right dishes in a row raise the tip and the rating', () => {
  const state = stocked();
  const tips = [];
  for (let i = 0; i < 3; i++) {
    state.decor = [];
    state.friends = state.friends.map(() => 0);
    tips.push(deliver(state, G.currentOrder(state).id, 2).tip);
  }
  assert.deepEqual(tips, [0, 2, 4]);
  assert.equal(G.stars(state), 2);
  assert.equal(state.today.served, 3);
  state.servedToday = 0;
  G.refuse(state);
  assert.equal(state.streak, 0);
  assert.equal(state.reputation, 5);
});

test('the special of the day pays half again and can always be cooked', () => {
  const state = G.newState();
  const special = recipeById(state.special)!;
  assert.equal(G.priceToday(state, special), Math.round(G.price(special) * 1.5));
  for (let day = 0; day < 30; day++) {
    G.endDay(state);
    const next = recipeById(state.special)!;
    assert.ok(G.isKnown(state, next) && next.needs.every((k) => G.canReach(state, G.INGREDIENTS[k].planet)), next.name);
  }
});

test('the garden grows a sample into three overnight', () => {
  const state = G.newState();
  state.storage[0] = 1;
  assert.equal(G.plant(state, 2, 0), false);
  assert.equal(G.plant(state, 0, 0), true);
  assert.equal(G.harvest(state, 0), false);
  G.endDay(state);
  assert.equal(G.task(state).stop, 'garden');
  assert.equal(G.harvest(state, 0), true);
  assert.equal(state.storage[0], G.HARVEST);
  state.money = 200;
  assert.equal(G.buyPot(state), true);
  assert.equal(G.buyPot(state), true);
  assert.equal(G.buyPot(state), false);
  assert.equal(state.money, 60);
  state.storage[14] = 1;
  assert.equal(G.plant(state, 0, 14), false);
});

test('garden, rating and the boxed dish survive a save', () => {
  const state = G.newState();
  Object.assign(state, { dish: 'pho-tao', packed: true, reputation: 9, streak: 2, potCount: 3, harvests: 4, stoveLevel: 1 });
  state.pots[1] = { kind: 5, day: 1 };
  state.today.earned = 40;
  assert.deepEqual(G.parseSave(JSON.stringify(state)), state);
});

test('bad stored settings fall back to the defaults', () => {
  assert.deepEqual(parseSettings('{oops'), { music: 1, effects: 1, look: 1 });
  assert.deepEqual(parseSettings('{"music":0,"effects":99,"look":"fast"}'), { music: 0, effects: 1, look: 1 });
});

test('a thirsty guest tips for the right drink poured to the line', () => {
  const state = stocked();
  assert.equal(G.wantedDrink(state), null);
  state.visits = 1;
  const wanted = G.wantedDrink(state)!;
  assert.equal(G.pour(state, wanted, 0.5), false);
  assert.equal(G.pour(state, wanted, 1), false);
  assert.equal(G.pour(state, wanted, G.POUR_LINE), true);
  const result = deliver(state, G.currentOrder(state).id);
  assert.equal(result.drinkTip, G.DRINK_TIP + G.DRINK_PERFECT);
  assert.equal(state.drink, null);
});

test('a waiting dish can be thrown away', () => {
  const state = stocked();
  assert.equal(G.discard(state), false);
  G.cook(state, 'pho-tao');
  G.packDish(state);
  state.streak = 3;
  assert.equal(G.discard(state), true);
  assert.deepEqual([state.dish, state.packed, state.streak], [null, false, 0]);
});

test('the food critic makes stars swing harder', () => {
  const state = stocked();
  state.day = 5;
  assert.ok(G.isCritic(state));
  deliver(state, G.currentOrder(state).id, 2);
  assert.equal(state.reputation, 4);
  assert.ok(!G.isCritic(state));
});

test('the first shift checklist ends after day one', () => {
  const state = stocked();
  assert.equal(G.firstShift(state).length, 5);
  G.endDay(state);
  assert.equal(G.firstShift(state).length, 0);
});

test('the cup survives a reload and nonsense does not', () => {
  const state = G.newState();
  G.pour(state, 2, G.POUR_LINE);
  assert.equal(G.parseSave(JSON.stringify(state)).drink, 2);
  assert.equal(G.parseSave('{"drink":9,"drinkPerfect":true}').drink, null);
});
