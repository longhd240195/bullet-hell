const assert = require('node:assert/strict');
const test = require('node:test');
const Bullet = require('../js/bullet.js');
const C = require('../js/constants.js');

test('spawn builds the expected shape', () => {
  const b = Bullet.spawn('player', 10, 20, {x:1,y:0}, 1, 'bullet_player');
  assert.deepEqual(b, {owner:'player', x:10, y:20, vx:1, vy:0, damage:1, spriteName:'bullet_player', alive:true});
});

test('update moves position by velocity*dt', () => {
  const b = Bullet.spawn('player', 0, 0, {x:10,y:0}, 1, 'bullet_player');
  Bullet.update(b, 0.5);
  assert.equal(b.x, 5);
  assert.equal(b.y, 0);
});

test('isOffscreen is true far outside bounds, false inside', () => {
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  assert.equal(Bullet.isOffscreen({x:-1000,y:0}, bounds), true);
  assert.equal(Bullet.isOffscreen({x:480,y:360}, bounds), false);
});
