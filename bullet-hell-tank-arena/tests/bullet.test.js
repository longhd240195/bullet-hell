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

test('angle rotates a nose-up bullet sprite to match its travel direction', () => {
  const down = Bullet.spawn('enemy', 0, 0, {x:0,y:1}, 1, 'bullet_enemy_round');
  const aDown = Bullet.angle(down);
  assert.ok(Math.abs(Math.cos(aDown) - (-1)) < 1e-9);
  assert.ok(Math.abs(Math.sin(aDown)) < 1e-9);

  const right = Bullet.spawn('enemy', 0, 0, {x:1,y:0}, 1, 'bullet_enemy_round');
  const aRight = Bullet.angle(right);
  assert.ok(Math.abs(Math.cos(aRight)) < 1e-9);
  assert.ok(Math.abs(Math.sin(aRight) - 1) < 1e-9);
});

test('tintFor tints enemy bullets orange and leaves player bullets untinted', () => {
  const enemyBullet = Bullet.spawn('enemy', 0, 0, {x:0,y:0}, 1, 'bullet_enemy_round');
  const playerBullet = Bullet.spawn('player', 0, 0, {x:0,y:0}, 1, 'bullet_player');
  assert.equal(Bullet.tintFor(enemyBullet), 'orange');
  assert.equal(Bullet.tintFor(playerBullet), null);
});
