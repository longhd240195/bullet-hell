const assert = require('node:assert/strict');
const test = require('node:test');
const C = require('../js/constants.js');

test('core constants are pinned as specified', () => {
  assert.equal(C.CANVAS_WIDTH, 900);
  assert.equal(C.CANVAS_HEIGHT, 600);
  assert.equal(C.GROUND_Y, 560);
  assert.equal(C.BLOCK_SIZE, 60);
  assert.equal(C.TERRAIN_COLUMNS, 15);
  assert.equal(C.PLATFORM_COLUMN_HEIGHT, 4);
  assert.equal(C.CHARACTER_RADIUS, 24);
  assert.equal(C.CHARACTER_DRAW_SIZE, 72);
  assert.ok(C.CHARACTER_RADIUS < C.CHARACTER_DRAW_SIZE / 2);
});

test('player defs name opposite columns and opposite directions', () => {
  assert.equal(C.PLAYER_DEFS[0].columnIndex, 0);
  assert.equal(C.PLAYER_DEFS[1].columnIndex, C.TERRAIN_COLUMNS - 1);
  assert.equal(C.PLAYER_DEFS[0].direction, 1);
  assert.equal(C.PLAYER_DEFS[1].direction, -1);
});

test('block textures and decoration pool are non-empty arrays of strings', () => {
  assert.ok(Array.isArray(C.BLOCK_TEXTURES) && C.BLOCK_TEXTURES.length > 0);
  assert.ok(Array.isArray(C.DECORATION_POOL) && C.DECORATION_POOL.length > 0);
});
