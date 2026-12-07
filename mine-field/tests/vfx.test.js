const { test } = require('node:test');
const assert = require('node:assert');
const V = require('../js/vfx.js');

test('spawnExplosion makes a central flash plus a ring of particles', () => {
  const ps = V.spawnExplosion(10, 20);
  assert.strictEqual(ps.length, V.COUNT + 1);
  ps.forEach((p) => { assert.strictEqual(p.x, 10); assert.strictEqual(p.y, 20); });
  assert.ok(ps.slice(1).every((p) => V.SPRITES.includes(p.spriteName)));
});

test('update moves particles and they die after their life', () => {
  const [, p] = V.spawnExplosion(0, 0);
  V.update(p, 0.1);
  assert.ok(Math.hypot(p.x, p.y) > 0);
  assert.ok(!V.isDead(p));
  V.update(p, V.LIFE);
  assert.ok(V.isDead(p));
  assert.strictEqual(V.alpha(p), 0);
});
