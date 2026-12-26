import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPECIES, analyze, cook, judge, newState, parseSave, serve, upgrade } from '../src/game.ts';

test('analysis uses one sample and only works once', () => {
  const state = newState();
  assert.equal(analyze(state, 0), false);
  state.storage[0] = 2;
  assert.equal(analyze(state, 0), true);
  assert.equal(analyze(state, 0), false);
  assert.equal(state.storage[0], 1);
});

test('cooking two of the same ingredient needs two', () => {
  const state = newState();
  state.storage[1] = 1;
  assert.equal(cook(state, 1, 1), false);
  state.storage[1] = 2;
  assert.equal(cook(state, 1, 1), true);
  assert.equal(state.storage[1], 0);
});

test('a hated property cancels payment', () => {
  assert.equal(judge(SPECIES[0], [0, 1]), 15);
  assert.equal(judge(SPECIES[0], [0, 2]), 0);
  assert.equal(judge(SPECIES[1], [3, 3]), 27);
});

test('serving pays, records the recipe and brings the next customer', () => {
  const state = newState();
  state.storage[0] = 1;
  state.storage[1] = 1;
  cook(state, 1, 0);
  assert.equal(serve(state), 15);
  assert.equal(state.money, 15);
  assert.equal(state.served, 1);
  assert.equal(state.recipes['0+1@0'], 15);
  assert.equal(serve(state), null);
});

test('upgrades need enough money and stop at the top level', () => {
  const state = newState();
  assert.equal(upgrade(state, 'bagLevel'), false);
  state.money = 1000;
  for (let i = 0; i < 3; i++) assert.equal(upgrade(state, 'bagLevel'), true);
  assert.equal(upgrade(state, 'bagLevel'), false);
  assert.equal(state.money, 1000 - 40 - 80 - 120);
});

test('saves round-trip and bad data falls back to defaults', () => {
  const state = newState();
  state.money = 7;
  state.dish = [0, 4];
  state.recipes['0+4@1'] = 0;
  assert.deepEqual(parseSave(JSON.stringify(state)), state);
  assert.deepEqual(parseSave('not json'), newState());
  assert.deepEqual(parseSave('null'), newState());
  assert.deepEqual(parseSave('{"money":-5,"dish":[9,0],"recipes":{"x":1}}'), newState());
});
