const assert = require('node:assert/strict');
const test = require('node:test');
const { aimed, spread, circleBurst } = require('../js/patterns.js');

test('aimed points from origin to target at given speed', () => {
  const v = aimed({x:0,y:0}, {x:3,y:4}, 10); // 3-4-5 triangle
  assert.ok(Math.abs(v.x - 6) < 1e-9 && Math.abs(v.y - 8) < 1e-9);
});

test('spread with count=3 centers the middle shot on aimed()', () => {
  const origin = {x:0,y:0}, target = {x:10,y:0};
  const shots = spread(origin, target, 5, 3, Math.PI/6); // 30 degrees total
  assert.equal(shots.length, 3);
  const mid = aimed(origin, target, 5);
  assert.ok(Math.abs(shots[1].x - mid.x) < 1e-9 && Math.abs(shots[1].y - mid.y) < 1e-9);
  // outer shots have the same magnitude as the middle one
  for (const s of shots) {
    assert.ok(Math.abs(Math.hypot(s.x, s.y) - 5) < 1e-9);
  }
});

test('circleBurst with count=4 gives 4 evenly-spaced unit directions', () => {
  const shots = circleBurst(2, 4);
  assert.equal(shots.length, 4);
  assert.ok(Math.abs(shots[0].x - 2) < 1e-9 && Math.abs(shots[0].y - 0) < 1e-9); // angle 0
  assert.ok(Math.abs(shots[1].x - 0) < 1e-9 && Math.abs(shots[1].y - 2) < 1e-9); // angle 90deg
});
