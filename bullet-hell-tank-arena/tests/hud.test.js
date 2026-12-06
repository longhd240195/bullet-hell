const assert = require('node:assert/strict');
const test = require('node:test');
const Hud = require('../js/hud.js');

test('heartsDisplay splits hp/maxHp into filled/empty, never negative', () => {
  assert.deepEqual(Hud.heartsDisplay(3, 5), {filled:3, empty:2});
  assert.deepEqual(Hud.heartsDisplay(0, 5), {filled:0, empty:5});
});

test('activePowerUpLabel prioritizes shield over speed', () => {
  assert.equal(Hud.activePowerUpLabel({shieldTimer:1.0, speedBoostTimer:1.0}), 'shield');
  assert.equal(Hud.activePowerUpLabel({shieldTimer:0, speedBoostTimer:1.0}), 'speed');
  assert.equal(Hud.activePowerUpLabel({shieldTimer:0, speedBoostTimer:0}), null);
});
