const { test } = require('node:test');
const assert = require('node:assert');
const G = require('../js/game.js');

test('multiplier is safe ^ (5 - width)', () => {
  assert.strictEqual(G.multiplier(3, 2), 27);
  assert.strictEqual(G.multiplier(3, 3), 9);
  assert.strictEqual(G.multiplier(3, 4), 3);
});

test('start validates bet and width, deducts bet', () => {
  const g = G.create(100);
  assert.ok(!G.start(g, 101, 3));
  assert.ok(!G.start(g, 10, 1));
  assert.ok(!G.start(g, 10, 5));
  assert.ok(G.start(g, 40, 3, () => 0));
  assert.strictEqual(g.balance, 60);
  assert.ok(!G.start(g, 10, 3));
});

test('safe picks climb; cashout pays bet * safe^(5-width)', () => {
  const g = G.create(100);
  G.start(g, 10, 3, () => 0); // bomb in col 0
  assert.strictEqual(G.pick(g, 1, () => 0), 'safe');
  assert.strictEqual(G.pick(g, 2, () => 0), 'safe');
  assert.ok(G.cashout(g));
  assert.strictEqual(g.payout, 10 * 2 ** 2);
  assert.strictEqual(g.balance, 90 + 40);
});

test('hitting the bomb loses the bet; no cashout at zero', () => {
  const g = G.create(100);
  G.start(g, 10, 2, () => 0.99); // bomb col 1
  assert.ok(!G.cashout(g));
  assert.strictEqual(G.pick(g, 1), 'bomb');
  assert.strictEqual(g.phase, 'lost');
  assert.strictEqual(g.balance, 90);
  assert.strictEqual(G.pick(g, 0), null);
});

test('rejects out-of-range column', () => {
  const g = G.create(100);
  G.start(g, 10, 2, () => 0);
  assert.strictEqual(G.pick(g, 2), null);
});
