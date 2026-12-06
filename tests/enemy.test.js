const assert = require('node:assert/strict');
const test = require('node:test');
const Enemy = require('../js/enemy.js');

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

test('applyDamage and isDead', () => {
  const e = Enemy.create('fighter', 0, 0);
  Enemy.applyDamage(e, 1);
  assert.equal(e.hp, 1);
  assert.equal(Enemy.isDead(e), false);
  Enemy.applyDamage(e, 1);
  assert.equal(Enemy.isDead(e), true);
});
