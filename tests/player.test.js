const assert = require('node:assert/strict');
const test = require('node:test');
const Player = require('../js/player.js');
const C = require('../js/constants.js');

test('moving up decreases y by speed*dt', () => {
  const state = Player.create();
  const input = {up:true,down:false,left:false,right:false,mouseX:0,mouseY:0};
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  const startY = state.y;
  Player.update(state, input, 0.5, bounds);
  assert.ok(Math.abs(state.y - (startY - C.PLAYER_SPEED*0.5)) < 1e-9);
});

test('player cannot be pushed past the left/top clamp even with a large dt', () => {
  const state = Player.create();
  state.x = C.PLAYER_RADIUS; state.y = C.PLAYER_RADIUS;
  const input = {up:true,down:false,left:true,right:false,mouseX:0,mouseY:0};
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  Player.update(state, input, 1.0, bounds);
  assert.equal(state.x, C.PLAYER_RADIUS);
  assert.equal(state.y, C.PLAYER_RADIUS);
});

test('aimAngle points toward the mouse', () => {
  const state = Player.create();
  state.x = 0; state.y = 0;
  assert.ok(Math.abs(Player.aimAngle(state, {mouseX:100, mouseY:0})) < 1e-9);
  assert.ok(Math.abs(Player.aimAngle(state, {mouseX:0, mouseY:100}) - Math.PI/2) < 1e-9);
});

test('shouldFlash alternates in fixed intervals while invincible, off once the window ends', () => {
  const state = Player.create();
  state.invincibleTimer = C.FLASH_INTERVAL * 0.5; // first interval: visible
  assert.equal(Player.shouldFlash(state), false);
  state.invincibleTimer = C.FLASH_INTERVAL * 1.5; // second interval: hidden
  assert.equal(Player.shouldFlash(state), true);
  state.invincibleTimer = 0;
  assert.equal(Player.shouldFlash(state), false);
});

test('speedBoostTimer increases movement speed by the configured multiplier', () => {
  const state = Player.create();
  state.speedBoostTimer = 1.0;
  const input = {up:true,down:false,left:false,right:false,mouseX:0,mouseY:0};
  const bounds = {width:960, height:720};
  const startY = state.y;
  Player.update(state, input, 0.5, bounds);
  assert.ok(Math.abs(state.y - (startY - C.PLAYER_SPEED*C.SPEED_BOOST_MULTIPLIER*0.5)) < 1e-6);
});
