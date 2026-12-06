const assert = require('node:assert/strict');
const test = require('node:test');
const Enemy = require('../js/enemy.js');
const C = require('../js/constants.js');

test('create sets hp from the archetype table', () => {
  assert.equal(Enemy.create('fighter', 0, 0).hp, 2);
  assert.equal(Enemy.create('bomber', 0, 0).hp, 5);
  assert.equal(Enemy.create('gunboat', 0, 0).hp, 6);
});

test('fighter moves in a straight line toward the player', () => {
  const e = Enemy.create('fighter', 0, 0);
  Enemy.update(e, {x:0, y:100}, 1.0); // player straight below spawn
  assert.ok(Math.abs(e.x - 0) < 1e-6);
  assert.ok(Math.abs(e.y - 180) < 1e-6); // speed 180 * 1.0s toward +y
});

test('gunboat reverses direction at the x bounds', () => {
  const e = Enemy.create('gunboat', 850, 300);
  e.vx = 60; // moving right, about to hit the 860 bound
  Enemy.update(e, {x:0,y:0}, 1.0);
  assert.ok(e.x <= 860);
  Enemy.update(e, {x:0,y:0}, 5.0); // long enough to have bounced
  assert.ok(e.vx < 0);
});

test('fireBullets returns the right pattern size per archetype', () => {
  assert.equal(Enemy.fireBullets(Enemy.create('fighter',0,0), {x:0,y:100}).length, 1);
  assert.equal(Enemy.fireBullets(Enemy.create('bomber',0,0), {x:0,y:100}).length, 3);
  assert.equal(Enemy.fireBullets(Enemy.create('heli',0,0), {x:0,y:100}).length, 10);
  assert.equal(Enemy.fireBullets(Enemy.create('gunboat',0,0), {x:0,y:100}).length, 2);
});

test('isOffscreen is true well past the bounds, false within the margin', () => {
  const bounds = { width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT };
  const e = Enemy.create('fighter', 0, 0);
  e.x = -200; e.y = 300;
  assert.equal(Enemy.isOffscreen(e, bounds, 128), true);
  e.x = 400;
  assert.equal(Enemy.isOffscreen(e, bounds, 128), false);
});

test('gunboat spawn position is clamped into its patrol band, never created at the bare edge', () => {
  const e = Enemy.create('gunboat', 960, 0);
  assert.ok(e.x <= C.GUNBOAT_PATROL_MAX_X);
  assert.ok(e.y >= C.GUNBOAT_Y_MARGIN && e.y <= C.CANVAS_HEIGHT - C.GUNBOAT_Y_MARGIN);
});

test("facingAngle rotates a nose-up fighter sprite to match its heading", () => {
  const e = Enemy.create('fighter', 0, 0);
  Enemy.update(e, { x: 100, y: 0 }, 1.0); // heading (1,0), straight right
  assert.ok(Math.abs(Enemy.facingAngle(e) - Math.PI / 2) < 1e-9);
});

test("facingAngle rotates a nose-up gunboat sprite to match its direction of travel", () => {
  const right = Enemy.create('gunboat', 500, 300);
  right.vx = 60;
  const angleRight = Enemy.facingAngle(right);
  assert.ok(Math.abs(Math.cos(angleRight) - 0) < 1e-9);
  assert.ok(Math.abs(Math.sin(angleRight) - 1) < 1e-9);

  const left = Enemy.create('gunboat', 500, 300);
  left.vx = -60;
  const angleLeft = Enemy.facingAngle(left);
  assert.ok(Math.abs(Math.cos(angleLeft) - 0) < 1e-9);
  assert.ok(Math.abs(Math.sin(angleLeft) - (-1)) < 1e-9);
});

test("gunboat's two shots diverge instead of overlapping exactly", () => {
  const shots = Enemy.fireBullets(Enemy.create('gunboat', 0, 0), { x: 0, y: 100 });
  assert.equal(shots.length, 2);
  assert.notDeepEqual(shots[0].velocity, shots[1].velocity);
});

test('applyDamage and isDead', () => {
  const e = Enemy.create('fighter', 0, 0);
  Enemy.applyDamage(e, 1);
  assert.equal(e.hp, 1);
  assert.equal(Enemy.isDead(e), false);
  Enemy.applyDamage(e, 1);
  assert.equal(Enemy.isDead(e), true);
});
