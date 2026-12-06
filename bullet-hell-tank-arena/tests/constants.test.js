const assert = require('node:assert/strict');
const test = require('node:test');
const C = require('../js/constants.js');

test('core constants are pinned as specified', () => {
  assert.equal(C.CANVAS_WIDTH, 960);
  assert.equal(C.CANVAS_HEIGHT, 720);
  assert.equal(C.PLAYER_MAX_HP, 5);
  assert.equal(C.PLAYER_RADIUS, 28);
  assert.equal(C.PLAYER_TINT, '#2266ff');
  assert.equal(C.ENEMY_TINT, '#ff2222');
});
