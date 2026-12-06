const assert = require('node:assert/strict');
const test = require('node:test');
const Particles = require('../js/particles.js');
const C = require('../js/constants.js');

test('spawnExplosion returns PARTICLE_COUNT evenly-spaced particles', () => {
  const ps = Particles.spawnExplosion(10, 20);
  assert.equal(ps.length, C.PARTICLE_COUNT);
  assert.ok(Math.abs(ps[0].vx - C.PARTICLE_SPEED) < 1e-6 && Math.abs(ps[0].vy - 0) < 1e-6);
  assert.equal(ps[0].life, C.PARTICLE_LIFE);
});

test('spawnHitSpark returns HIT_SPARK_COUNT evenly-spaced, quick-lived burst particles', () => {
  const ps = Particles.spawnHitSpark(5, 7);
  assert.equal(ps.length, C.HIT_SPARK_COUNT);
  assert.ok(Math.abs(ps[0].vx - C.HIT_SPARK_SPEED) < 1e-6 && Math.abs(ps[0].vy - 0) < 1e-6);
  assert.equal(ps[0].life, C.HIT_SPARK_LIFE);
  assert.equal(ps[0].spriteName, 'explosion_burst');
  assert.equal(ps[0].scale, C.HIT_SPARK_SCALE);
  assert.equal(ps[0].x, 5);
  assert.equal(ps[0].y, 7);
});

test('update moves by velocity*dt and decays life', () => {
  const p = {x:0,y:0,vx:10,vy:0,life:0.4,spriteName:'explosion_smoke_1'};
  Particles.update(p, 0.1);
  assert.equal(p.x, 1);
  assert.ok(Math.abs(p.life - 0.3) < 1e-9);
});

test('isDead is true once life reaches 0', () => {
  assert.equal(Particles.isDead({life: 0}), true);
  assert.equal(Particles.isDead({life: 0.1}), false);
});
