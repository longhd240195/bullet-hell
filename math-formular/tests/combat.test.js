const assert = require('node:assert/strict');
const test = require('node:test');
const Combat = require('../js/combat.js');
const Game = require('../js/game.js');
const C = require('../js/constants.js');

function flatState() {
  const state = Game.create(() => 0.0001);
  const left = C.PLAYER_DEFS[0].columnIndex;
  const right = C.PLAYER_DEFS[1].columnIndex;
  for (let i = 0; i < C.TERRAIN_COLUMNS; i++) {
    if (i === left || i === right) continue;
    state.terrain.columns[i].height = 0;
    state.terrain.columns[i].blockTextures = [];
    state.terrain.columns[i].destructible = true;
  }
  return state;
}

test('a parse error does not consume a turn or a shot', () => {
  const state = flatState();
  const result = Combat.takeTurn(state, 'x +');
  assert.equal(result.ok, false);
  assert.equal(typeof result.error, 'string');
  assert.equal(state.shotCount, 0);
  assert.equal(state.turn, 0);
});

test('a valid shot that hits ends the game, crediting the shooter, and counts the shot', () => {
  const state = flatState();
  const result = Combat.takeTurn(state, '0');
  assert.equal(result.ok, true);
  assert.equal(result.outcome, 'hit');
  assert.equal(result.gameOver, true);
  assert.equal(state.mode, 'gameover');
  assert.equal(state.winner, 0);
  assert.equal(state.shotCount, 1);
});

test('a blocked shot destroys exactly one block in the hit column and passes the turn', () => {
  const state = flatState();
  state.terrain.columns[7].height = 6;
  state.terrain.columns[7].blockTextures = Array(6).fill('block_brick');
  const result = Combat.takeTurn(state, '0');
  assert.equal(result.ok, true);
  assert.equal(result.outcome, 'blocked');
  assert.equal(state.terrain.columns[7].height, 5);
  assert.equal(state.turn, 1);
  assert.equal(state.mode, 'playing');
  assert.equal(state.shotCount, 1);
});

test('a miss passes the turn and still counts the shot', () => {
  const state = flatState();
  // Pure constants are zeroed at launch; use a rising curve to leave the arena.
  const result = Combat.takeTurn(state, '50*x');
  assert.equal(result.ok, true);
  assert.equal(result.outcome, 'miss');
  assert.equal(state.turn, 1);
  assert.equal(state.shotCount, 1);
});