const assert = require('node:assert/strict');
const test = require('node:test');
const Game = require('../js/game.js');

test('isGameOver is exact at the hp boundary', () => {
  assert.equal(Game.isGameOver(0), true);
  assert.equal(Game.isGameOver(1), false);
});

test('addScore accumulates', () => {
  const s = Game.create();
  Game.addScore(s, 10);
  Game.addScore(s, 5);
  assert.equal(s.score, 15);
});

test('reset always returns a fresh playing state', () => {
  assert.deepEqual(Game.reset(), {mode:'playing', score:0});
});
