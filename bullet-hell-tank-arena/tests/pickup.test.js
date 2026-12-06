const assert = require('node:assert/strict');
const test = require('node:test');
const Pickup = require('../js/pickup.js');
const Player = require('../js/player.js');
const C = require('../js/constants.js');

test('maybeDrop returns null when the first roll is above the drop chance', () => {
  const seq = [0.99];
  const rng = () => seq.shift();
  assert.equal(Pickup.maybeDrop(0, 0, rng), null);
});

test('maybeDrop picks heal/shield/speed by the second roll', () => {
  const mk = (a,b) => { const seq=[a,b]; return () => seq.shift(); };
  assert.equal(Pickup.maybeDrop(0,0, mk(0, 0)).type, 'heal');
  assert.equal(Pickup.maybeDrop(0,0, mk(0, 0.4)).type, 'shield');
  assert.equal(Pickup.maybeDrop(0,0, mk(0, 0.7)).type, 'speed');
});

test('applyEffect heal caps at PLAYER_MAX_HP', () => {
  const state = Player.create();
  state.hp = C.PLAYER_MAX_HP;
  Pickup.applyEffect('heal', state);
  assert.equal(state.hp, C.PLAYER_MAX_HP);
});

test('applyEffect shield/speed set the exact configured durations', () => {
  const state = Player.create();
  Pickup.applyEffect('shield', state);
  assert.equal(state.shieldTimer, C.SHIELD_DURATION);
  Pickup.applyEffect('speed', state);
  assert.equal(state.speedBoostTimer, C.SPEED_BOOST_DURATION);
});
