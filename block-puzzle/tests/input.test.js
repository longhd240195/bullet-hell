const { test } = require('node:test');
const assert = require('node:assert');
const Input = require('../js/input.js');
const Constants = require('../js/constants.js');

test('pixelToCell maps a point inside the grid to the right row/col', () => {
  const x = Constants.GRID_MARGIN + 3 * Constants.CELL_SIZE + 5;
  const y = Constants.GRID_MARGIN + 1 * Constants.CELL_SIZE + 5;
  assert.deepStrictEqual(Input.pixelToCell(x, y), { row: 1, col: 3 });
});

test('pixelToCell returns null outside the grid bounds', () => {
  assert.strictEqual(Input.pixelToCell(0, 0), null);
  assert.strictEqual(Input.pixelToCell(Constants.CANVAS_WIDTH, Constants.GRID_MARGIN), null);
});

test('traySlotAt finds the slot a point falls inside', () => {
  const y = Constants.TRAY_TOP + 5;
  const slot0X = Constants.TRAY_LEFT + 5;
  assert.strictEqual(Input.traySlotAt(slot0X, y), 0);

  const stride = Constants.TRAY_SLOT_SIZE + Constants.TRAY_GAP;
  const slot1X = Constants.TRAY_LEFT + stride + 5;
  assert.strictEqual(Input.traySlotAt(slot1X, y), 1);
});

test('traySlotAt returns null in the gap between slots and outside the tray band', () => {
  const y = Constants.TRAY_TOP + 5;
  const gapX = Constants.TRAY_LEFT + Constants.TRAY_SLOT_SIZE + Constants.TRAY_GAP / 2;
  assert.strictEqual(Input.traySlotAt(gapX, y), null);
  assert.strictEqual(Input.traySlotAt(Constants.TRAY_LEFT + 5, 0), null);
});

test('computeDropOrigin centers the shape bounding box under the pointer', () => {
  const shape = [[0, 0], [0, 1]]; // 1x2 domino
  const x = Constants.GRID_MARGIN + 3.5 * Constants.CELL_SIZE;
  const y = Constants.GRID_MARGIN + 2.5 * Constants.CELL_SIZE;
  const origin = Input.computeDropOrigin(x, y, shape);
  // box width 2 cells -> half width 1 cell, so top-left shifts left by 1 cell
  assert.strictEqual(origin.col, 2);
  assert.strictEqual(origin.row, 2);
});
