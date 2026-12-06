const assert = require('node:assert/strict');
const test = require('node:test');
const Game = require('../js/game.js');
const C = require('../js/constants.js');

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

test('create builds a fresh, independent playing state', () => {
  const state = Game.create(lcg(1));
  assert.equal(state.mode, 'playing');
  assert.equal(state.turn, 0);
  assert.equal(state.shotCount, 0);
  assert.equal(state.winner, null);
  assert.equal(state.players.length, 2);
  assert.equal(state.terrain.columns.length, C.TERRAIN_COLUMNS);
  assert.equal(state.decorations.length, C.DECORATION_COUNT);
  assert.notEqual(state.players, C.PLAYER_DEFS);
});

test('endTurn flips turn between 0 and 1 while playing', () => {
  const state = Game.create(lcg(1));
  Game.endTurn(state);
  assert.equal(state.turn, 1);
  Game.endTurn(state);
  assert.equal(state.turn, 0);
});

test('declareWinner transitions exactly once (idempotent)', () => {
  const state = Game.create(lcg(1));
  assert.equal(Game.declareWinner(state, 0), true);
  assert.equal(state.mode, 'gameover');
  assert.equal(state.winner, 0);
  assert.equal(Game.declareWinner(state, 1), false);
  assert.equal(state.winner, 0); // unchanged by the second call
});

test('endTurn is a no-op once the game is over', () => {
  const state = Game.create(lcg(1));
  Game.declareWinner(state, 0);
  const turnBefore = state.turn;
  Game.endTurn(state);
  assert.equal(state.turn, turnBefore);
});

test('restart returns a brand new playing state', () => {
  const state = Game.create(lcg(1));
  Game.declareWinner(state, 0);
  const fresh = Game.restart(state, lcg(2));
  assert.equal(fresh.mode, 'playing');
  assert.equal(fresh.winner, null);
  assert.equal(fresh.shotCount, 0);
});