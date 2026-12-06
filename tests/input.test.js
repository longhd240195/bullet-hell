const assert = require('node:assert/strict');
const test = require('node:test');
const Input = require('../js/input.js');

test('WASD key handlers toggle the right directions', () => {
  Input.handleKeyDown('KeyW');
  assert.equal(Input.state.up, true);
  Input.handleKeyUp('KeyW');
  assert.equal(Input.state.up, false);
});

test('left mouse button toggles firing', () => {
  Input.handleMouseDown(0);
  assert.equal(Input.state.firing, true);
  Input.handleMouseUp(0);
  assert.equal(Input.state.firing, false);
});

test('mouse move updates stored position', () => {
  Input.handleMouseMove(123, 456);
  assert.equal(Input.state.mouseX, 123);
  assert.equal(Input.state.mouseY, 456);
});
