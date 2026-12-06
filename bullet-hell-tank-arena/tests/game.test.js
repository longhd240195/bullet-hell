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

test('checkGameOver flips mode to gameover exactly once, not on every later call', () => {
  const g = Game.create();
  assert.equal(Game.checkGameOver(g, 0), true);
  assert.equal(g.mode, 'gameover');
  assert.equal(Game.checkGameOver(g, 0), false);
  assert.equal(g.mode, 'gameover');
});

test('checkGameOver does nothing while hp remains positive', () => {
  const g = Game.create();
  assert.equal(Game.checkGameOver(g, 3), false);
  assert.equal(g.mode, 'playing');
});
