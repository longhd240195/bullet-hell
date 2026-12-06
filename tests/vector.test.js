const assert = require('node:assert/strict');
const test = require('node:test');
const { add, sub, scale, length, normalize, fromAngle } = require('../js/vector.js');

test('add/sub/scale', () => {
  assert.deepEqual(add({x:1,y:2}, {x:3,y:4}), {x:4,y:6});
  assert.deepEqual(sub({x:5,y:5}, {x:2,y:1}), {x:3,y:4});
  assert.deepEqual(scale({x:2,y:3}, 2), {x:4,y:6});
});

test('length of a 3-4-5 vector is 5', () => {
  assert.equal(length({x:3,y:4}), 5);
});

test('normalize returns a unit vector', () => {
  const n = normalize({x:3,y:4});
  assert.ok(Math.abs(length(n) - 1) < 1e-9);
  assert.ok(Math.abs(n.x - 0.6) < 1e-9 && Math.abs(n.y - 0.8) < 1e-9);
});

test('fromAngle(0, 10) points along +x', () => {
  const v = fromAngle(0, 10);
  assert.ok(Math.abs(v.x - 10) < 1e-9 && Math.abs(v.y - 0) < 1e-9);
});
