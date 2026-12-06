const assert = require('node:assert/strict');
const test = require('node:test');
const { circlesOverlap } = require('../js/collision.js');

test('overlapping circles return true', () => {
  assert.equal(circlesOverlap({x:0,y:0,radius:10}, {x:5,y:0,radius:10}), true);
});
test('circles exactly touching (distance == sum of radii) return false', () => {
  assert.equal(circlesOverlap({x:0,y:0,radius:5}, {x:10,y:0,radius:5}), false);
});
test('far-apart circles return false', () => {
  assert.equal(circlesOverlap({x:0,y:0,radius:5}, {x:100,y:0,radius:5}), false);
});
