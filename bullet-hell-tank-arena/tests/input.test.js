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

test('stickAnchor returns a fixed point inset from the matching bottom corner', () => {
  assert.deepEqual(Input.stickAnchor('move'), { x: C.TOUCH_STICK_MARGIN, y: C.CANVAS_HEIGHT - C.TOUCH_STICK_MARGIN });
  assert.deepEqual(Input.stickAnchor('aim'), { x: C.CANVAS_WIDTH - C.TOUCH_STICK_MARGIN, y: C.CANVAS_HEIGHT - C.TOUCH_STICK_MARGIN });
});

test('a touch in the move zone sets moveVector immediately, relative to the fixed base, even with no drag', () => {
  const anchor = Input.stickAnchor('move');
  Input.handleTouchStart(1, anchor.x, anchor.y + 70); // straight below the fixed base, no drag yet
  assert.deepEqual(Input.state.moveVector, { x: 0, y: 1 });
  Input.handleTouchEnd(1);
  assert.deepEqual(Input.state.moveVector, { x: 0, y: 0 });
});

test('dragging a move touch recomputes relative to the fixed base, not the original touch-down point', () => {
  const anchor = Input.stickAnchor('move');
  Input.handleTouchStart(1, anchor.x - 40, anchor.y); // touches down left of the base
  assert.deepEqual(Input.state.moveVector, { x: -1, y: 0 });
  Input.handleTouchMove(1, anchor.x, anchor.y + 70); // drags far below the base instead
  assert.deepEqual(Input.state.moveVector, { x: 0, y: 1 });
  Input.handleTouchEnd(1);
});

test('a touch right on the aim base seeds a default direction until dragged past the deadzone', () => {
  const anchor = Input.stickAnchor('aim');
  Input.handleTouchStart(2, anchor.x, anchor.y); // dead center, within the deadzone
  assert.equal(Input.state.firing, true);
  assert.deepEqual(Input.state.aimVector, { x: 1, y: 0 });
  Input.handleTouchMove(2, anchor.x, anchor.y - 50); // dragged up past the deadzone
  assert.deepEqual(Input.state.aimVector, { x: 0, y: -1 });
  Input.handleTouchEnd(2);
  assert.equal(Input.state.firing, false);
});

test('a touch already far from the aim base fires with that direction immediately', () => {
  const anchor = Input.stickAnchor('aim');
  Input.handleTouchStart(3, anchor.x, anchor.y + 70);
  assert.deepEqual(Input.state.aimVector, { x: 0, y: 1 });
  Input.handleTouchEnd(3);
});

test('two simultaneous touches (move + aim) track independently against their own fixed bases', () => {
  const moveAnchor = Input.stickAnchor('move');
  const aimAnchor = Input.stickAnchor('aim');
  Input.handleTouchStart(10, moveAnchor.x - 40, moveAnchor.y);
  Input.handleTouchStart(11, aimAnchor.x, aimAnchor.y - 50);
  assert.deepEqual(Input.state.moveVector, { x: -1, y: 0 });
  assert.deepEqual(Input.state.aimVector, { x: 0, y: -1 });
  Input.handleTouchEnd(10);
  Input.handleTouchEnd(11);
});
