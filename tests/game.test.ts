import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as G from '../src/game.ts';
import { parseSettings } from '../src/settings.ts';

test('the marker follows the current task', () => {
  const state = G.newState();
  assert.equal(G.nextStop(state), 'airlock');
  state.storage[0] = 2;
  assert.equal(G.nextStop(state), 'lab');
  state.analyzed[0] = true;
  assert.equal(G.nextStop(state), 'kitchen');
  state.dish = [0, 0];
  assert.equal(G.nextStop(state), 'counter');
  state.dish = null;
  state.servedToday = G.CUSTOMERS_PER_DAY;
  assert.equal(G.nextStop(state), 'bunk');
});

test('bad stored settings fall back to the defaults', () => {
  assert.deepEqual(parseSettings('{oops'), { music: 1, effects: 1, look: 1 });
  assert.deepEqual(parseSettings('{"music":0,"effects":99,"look":"fast"}'), { music: 0, effects: 1, look: 1 });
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

test('cooking two of the same ingredient needs two', () => {
  const state = G.newState();
  state.storage[1] = 1;
  assert.equal(G.cook(state, 1, 1), false);
  state.storage[1] = 2;
  assert.equal(G.cook(state, 1, 1), true);
  assert.equal(state.storage[1], 0);
});

test('the shop serves three customers a day', () => {
  const state = G.newState();
  for (let i = 0; i < 3; i++) {
    state.dish = [0, 1];
    assert.notEqual(G.serve(state), null);
  }
  state.dish = [0, 1];
  assert.equal(G.serve(state), null);
  G.endDay(state);
  assert.notEqual(G.serve(state), null);
});

test('planets and their customers open as more are served', () => {
  const state = G.newState();
  assert.equal(G.tier(state), 0);
  assert.ok(G.isUnlocked(state, 'ocean') && !G.isUnlocked(state, 'wind'));
  state.served = 12;
  assert.equal(G.tier(state), 3);
  const visitors = new Set(Array.from({ length: 5 }, (_, i) => G.customerIndex({ ...state, served: 12 + i })));
  assert.equal(visitors.size, 5);
});

test('happy customers give clues, limited by the planets opened', () => {
  const state = G.newState();
  for (let i = 0; i < 40; i++) {
    state.servedToday = 0;
    const species = G.SPECIES[G.customerIndex(state)];
    // Pick any dish this customer pays well for, from the planets already open.
    const open = G.INGREDIENTS.map((_, k) => k).filter((k) => G.isUnlocked(state, G.INGREDIENTS[k].planet));
    const dish = open.flatMap((a) => open.map((b): G.Dish => [a, b])).find((d) => G.judge(species, d) >= 15);
    assert.ok(dish, `${species.name} can be pleased`);
    state.dish = dish;
    G.serve(state);
    assert.ok(state.clues <= (G.tier(state) + 1) * 2);
  }
  assert.equal(state.clues, G.CLUES.length);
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
  Object.assign(state, { money: 7, day: 4, clues: 3, dish: [0, 10], engineLevel: 2, fuel: 150 });
  state.recipes['0+10@3'] = 0;
  assert.deepEqual(G.parseSave(JSON.stringify(state)), state);
  const old = G.parseSave('{"storage":[1,2,3,4,5],"money":25,"served":1}');
  assert.equal(old.storage.length, G.INGREDIENTS.length);
  assert.equal(old.money, 25);
  assert.deepEqual(G.parseSave('not json'), G.newState());
  assert.deepEqual(G.parseSave('{"money":-5,"dish":[99,0],"recipes":{"x":1,"0+99@0":2}}'), G.newState());
});

test('cooking quality changes the pay and perfect dishes build friendship faster', () => {
  const state = G.newState();
  state.storage[0] = 2;
  state.storage[1] = 2;
  G.cook(state, 0, 1, 2);
  assert.equal(G.serve(state)!.pay, 23);
  assert.equal(state.friends[0], 2);
  G.cook(state, 0, 1, 0);
  state.served = 0;
  assert.equal(G.serve(state)!.pay, 8);
  assert.equal(G.hearts(state, 0), 1);
});

test('the daily order can be delivered once and returns the next day', () => {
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

test('rare ingredients pay more and stay out of orders', () => {
  const state = G.newState();
  const rare = G.rareOf('ocean');
  assert.equal(G.judge(G.SPECIES[0], [rare, rare]), 3 + 12 + G.RARE_BONUS);
  state.orderTier = 3;
  for (let day = 1; day < 60; day++) {
    state.day = day;
    assert.ok(!G.INGREDIENTS[G.dailyOrder(state).kind].rare);
  }
});

test('the daily order stays the same when a planet opens mid-day', () => {
  const state = G.newState();
  const before = G.dailyOrder(state);
  state.served = 12;
  assert.deepEqual(G.dailyOrder(state), before);
  G.endDay(state);
  assert.equal(state.orderTier, 3);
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
