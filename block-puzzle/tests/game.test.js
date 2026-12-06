const { test } = require('node:test');
const assert = require('node:assert');
const Game = require('../js/game.js');
const Constants = require('../js/constants.js');

function constRng(value) {
  return () => value;
}

test('createGame starts with an empty grid, full tray, and score 0', () => {
  const state = Game.createGame(constRng(0));
  assert.strictEqual(state.mode, 'playing');
  assert.strictEqual(state.score, 0);
  assert.strictEqual(state.tray.length, Constants.TRAY_COUNT);
  state.tray.forEach((slot) => assert.ok(slot && slot.shape && slot.color));
  state.grid.forEach((row) => row.forEach((cell) => assert.strictEqual(cell, null)));
});

test('placePieceAt places the tray piece onto the grid and clears that tray slot', () => {
  const state = Game.createGame(constRng(0)); // rng=0 -> shape [[0,0]] (single), color orange
  const result = Game.placePieceAt(state, 0, 3, 3);
  assert.ok(result.placed);
  assert.strictEqual(result.state.grid[3][3], 'orange');
  assert.strictEqual(result.state.tray[0], null);
  // original state untouched
  assert.strictEqual(state.grid[3][3], null);
});

test('placePieceAt refuses an out-of-bounds or occupied placement and returns the same state', () => {
  const state = Game.createGame(constRng(0));
  const result = Game.placePieceAt(state, 0, -1, 0);
  assert.strictEqual(result.placed, false);
  assert.strictEqual(result.state, state);
});

test('completing a row awards one point per line and clears it', () => {
  let state = Game.createGame(constRng(0)); // single-cell orange piece
  state.tray = [{ shape: [[0, 0]], color: 'orange' }, null, null];
  // Pre-fill row 2 except column 6.
  for (let c = 0; c < 6; c++) state.grid[2][c] = 'red';

  const result = Game.placePieceAt(state, 0, 2, 6);
  assert.strictEqual(result.linesCleared, 1);
  assert.deepStrictEqual(result.clearedRows, [2]);
  assert.strictEqual(result.state.score, Constants.SCORE_PER_LINE);
  assert.ok(result.state.grid[2].every((cell) => cell === null));
});

test('completing a row and a column at the same placement scores both lines', () => {
  let state = Game.createGame(constRng(0));
  state.tray = [{ shape: [[0, 0]], color: 'orange' }, null, null];
  for (let c = 0; c < 7; c++) if (c !== 3) state.grid[0][c] = 'red';
  for (let r = 1; r < 7; r++) state.grid[r][3] = 'green';

  const result = Game.placePieceAt(state, 0, 0, 3);
  assert.strictEqual(result.linesCleared, 2);
  assert.strictEqual(result.state.score, 2 * Constants.SCORE_PER_LINE);
});

test('emptying the whole tray refills it with a fresh set of pieces', () => {
  let state = Game.createGame(constRng(0));
  state.tray = [
    { shape: [[0, 0]], color: 'orange' },
    null,
    null
  ];
  const result = Game.placePieceAt(state, 0, 5, 5);
  assert.ok(result.state.tray.every((slot) => slot !== null));
});

test('checkGameOver transitions to gameover exactly once when no tray piece fits', () => {
  const state = Game.createGame(constRng(0));
  // Fill every cell except one, leaving no room for any remaining tray shape.
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) state.grid[r][c] = 'orange';
  state.grid[0][0] = null;
  state.tray = [{ shape: [[0, 0], [0, 1]], color: 'red' }, null, null];

  const firstCheck = Game.checkGameOver(state);
  assert.strictEqual(firstCheck, true);
  assert.strictEqual(state.mode, 'gameover');

  const secondCheck = Game.checkGameOver(state);
  assert.strictEqual(secondCheck, false);
});

test('placePieceAt does nothing once the game is over', () => {
  const state = Game.createGame(constRng(0));
  state.mode = 'gameover';
  const result = Game.placePieceAt(state, 0, 0, 0);
  assert.strictEqual(result.placed, false);
  assert.strictEqual(result.state, state);
});
