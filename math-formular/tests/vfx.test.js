const assert = require('node:assert/strict');
const test = require('node:test');
const VFX = require('../js/vfx.js');

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

test('spawnBrickBreak returns debris particles rooted at the impact point with positive life', () => {
  const particles = VFX.spawnBrickBreak(100, 200, lcg(1));
  assert.ok(particles.length > 0);
  for (const p of particles) {
    assert.equal(p.type, 'debris');
    assert.equal(p.x, 100);
    assert.equal(p.y, 200);
    assert.ok(p.life > 0);
    assert.equal(p.life, p.maxLife);
  }
});

test('spawnBulletHit returns spark particles plus a single expanding ring', () => {
  const particles = VFX.spawnBulletHit(50, 60, lcg(2));
  const sparks = particles.filter((p) => p.type === 'spark');
  const rings = particles.filter((p) => p.type === 'ring');
  assert.ok(sparks.length > 0);
  assert.equal(rings.length, 1);
  for (const p of particles) {
    assert.equal(p.x, 50);
    assert.equal(p.y, 60);
  }
});

test('update advances particles, applies gravity, and drops expired ones', () => {
  const particles = [
    { type: 'debris', x: 0, y: 0, vx: 10, vy: 0, gravity: 100, life: 0.5, maxLife: 0.5 },
    { type: 'spark', x: 0, y: 0, vx: 0, vy: 0, gravity: 0, life: 0.01, maxLife: 0.01 }
  ];
  const alive = VFX.update(particles, 0.1);
  assert.equal(alive.length, 1);
  const p = alive[0];
  assert.equal(p.x, 1);
  assert.ok(p.vy > 0);
  assert.ok(p.life < 0.5);
});

test('update grows ring radius over time', () => {
  const particles = [
    { type: 'ring', x: 0, y: 0, vx: 0, vy: 0, gravity: 0, radius: 6, growth: 200, life: 0.3, maxLife: 0.3 }
  ];
  const alive = VFX.update(particles, 0.1);
  assert.equal(alive.length, 1);
  assert.ok(Math.abs(alive[0].radius - 26) < 1e-9);
});
