const { test } = require('node:test');
const assert = require('node:assert');
const G = require('../js/game.js');

const seq = () => 0; // deterministic shuffle

test('multiplier is safe ^ mines', () => {
  assert.strictEqual(G.multiplier(3, 2), 9);
  assert.strictEqual(G.multiplier(0, 3), 0);
});

test('start validates bet and mine count, deducts bet', () => {
  const g = G.create(100);
  assert.ok(!G.start(g, 101, 3));
  assert.ok(!G.start(g, 10, 0));
  assert.ok(!G.start(g, 10, 25));
  assert.ok(G.start(g, 40, 3, seq));
  assert.strictEqual(g.balance, 60);
  assert.strictEqual(g.mineSet.length, 3);
  assert.ok(!G.start(g, 10, 3), 'cannot restart mid-round');
});

test('safe reveals grow payout; cashout pays bet * safe^mines', () => {
  const g = G.create(100);
  G.start(g, 10, 2, seq);
  const safeCells = [...Array(25).keys()].filter((i) => !g.mineSet.includes(i));
  assert.strictEqual(G.reveal(g, safeCells[0]), 'safe');
  assert.strictEqual(G.reveal(g, safeCells[1]), 'safe');
  assert.strictEqual(G.reveal(g, safeCells[1]), null);
  assert.ok(G.cashout(g));
  assert.strictEqual(g.payout, 10 * 4);
  assert.strictEqual(g.balance, 90 + 40);
  assert.strictEqual(g.phase, 'won');
});

test('hitting a mine loses the bet', () => {
  const g = G.create(100);
  G.start(g, 10, 2, seq);
  assert.strictEqual(G.reveal(g, g.mineSet[0]), 'mine');
  assert.strictEqual(g.phase, 'lost');
  assert.strictEqual(g.balance, 90);
  assert.ok(!G.cashout(g));
});

test('cannot cash out before revealing anything; clearing board auto-cashes', () => {
  const g = G.create(100);
  G.start(g, 10, 24, seq);
  assert.ok(!G.cashout(g));
  const safe = [...Array(25).keys()].find((i) => !g.mineSet.includes(i));
  G.reveal(g, safe);
  assert.strictEqual(g.phase, 'won');
  assert.strictEqual(g.payout, 10);
});
