const assert = require('node:assert/strict');
const test = require('node:test');
const Input = require('../js/input.js');
const C = require('../js/constants.js');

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

test('zoneForX splits the canvas at the midline, left is move and right is aim', () => {
  assert.equal(Input.zoneForX(100), 'move');
  assert.equal(Input.zoneForX(C.CANVAS_WIDTH - 100), 'aim');
});

test('computeStickVector is zero within the deadzone, a unit vector beyond it', () => {
  const anchor = { x: 100, y: 100 };
  assert.deepEqual(Input.computeStickVector(anchor, { x: 105, y: 100 }, C.TOUCH_STICK_DEADZONE), { x: 0, y: 0 });
  assert.deepEqual(Input.computeStickVector(anchor, { x: 100, y: 200 }, C.TOUCH_STICK_DEADZONE), { x: 0, y: 1 });
});

test('a touch on the left half drives moveVector from the drag, and zeroes it on release', () => {
  Input.handleTouchStart(1, 100, 300);
  Input.handleTouchMove(1, 100, 340); // dragged straight down past the deadzone
  assert.deepEqual(Input.state.moveVector, { x: 0, y: 1 });
  Input.handleTouchEnd(1);
  assert.deepEqual(Input.state.moveVector, { x: 0, y: 0 });
});

test('a touch on the right half fires immediately and aims along the drag direction', () => {
  Input.handleTouchStart(2, 700, 300);
  assert.equal(Input.state.firing, true);
  assert.ok(Input.state.aimVector); // seeded with a default direction before any drag
  Input.handleTouchMove(2, 700, 260); // dragged straight up past the deadzone
  assert.deepEqual(Input.state.aimVector, { x: 0, y: -1 });
  Input.handleTouchEnd(2);
  assert.equal(Input.state.firing, false);
});

test('two simultaneous touches (move + aim) track independently', () => {
  Input.handleTouchStart(10, 50, 50);
  Input.handleTouchStart(11, 900, 50);
  Input.handleTouchMove(10, 90, 50); // right past the deadzone
  Input.handleTouchMove(11, 900, 10); // up past the deadzone
  assert.deepEqual(Input.state.moveVector, { x: 1, y: 0 });
  assert.deepEqual(Input.state.aimVector, { x: 0, y: -1 });
  Input.handleTouchEnd(10);
  Input.handleTouchEnd(11);
});
