const { test } = require('node:test');
const assert = require('node:assert');
const Grid = require('../js/grid.js');

function fillRow(grid, row, colorExceptCol) {
  for (let c = 0; c < grid.length; c++) {
    if (c !== colorExceptCol) grid[row][c] = 'orange';
  }
}

test('createEmptyGrid makes a size x size grid of nulls', () => {
  const grid = Grid.createEmptyGrid(7);
  assert.strictEqual(grid.length, 7);
  grid.forEach((row) => {
    assert.strictEqual(row.length, 7);
    row.forEach((cell) => assert.strictEqual(cell, null));
  });
});

test('canPlace is true for an empty area in bounds', () => {
  const grid = Grid.createEmptyGrid(7);
  assert.ok(Grid.canPlace(grid, [[0, 0], [0, 1]], 2, 2));
});

test('canPlace is false when a cell would go out of bounds', () => {
  const grid = Grid.createEmptyGrid(7);
  assert.ok(!Grid.canPlace(grid, [[0, 0], [0, 1]], 0, 6));
  assert.ok(!Grid.canPlace(grid, [[0, 0], [1, 0]], 6, 0));
  assert.ok(!Grid.canPlace(grid, [[0, 0]], -1, 0));
});

test('canPlace is false when a target cell is already occupied', () => {
  let grid = Grid.createEmptyGrid(7);
  grid = Grid.placePiece(grid, [[0, 0]], 3, 3, 'red');
  assert.ok(!Grid.canPlace(grid, [[0, 0], [0, 1]], 3, 3));
});

test('placePiece returns a new grid without mutating the original', () => {
  const grid = Grid.createEmptyGrid(7);
  const next = Grid.placePiece(grid, [[0, 0], [0, 1]], 1, 1, 'green');
  assert.strictEqual(grid[1][1], null);
  assert.strictEqual(next[1][1], 'green');
  assert.strictEqual(next[1][2], 'green');
});

test('findCompletedLines finds a fully-filled row', () => {
  let grid = Grid.createEmptyGrid(7);
  fillRow(grid, 2, -1);
  const { rows, cols } = Grid.findCompletedLines(grid);
  assert.deepStrictEqual(rows, [2]);
  assert.deepStrictEqual(cols, []);
});

test('findCompletedLines finds a fully-filled column', () => {
  let grid = Grid.createEmptyGrid(7);
  for (let r = 0; r < 7; r++) grid[r][4] = 'purple';
  const { rows, cols } = Grid.findCompletedLines(grid);
  assert.deepStrictEqual(rows, []);
  assert.deepStrictEqual(cols, [4]);
});

test('findCompletedLines finds a cell that completes both its row and column at once', () => {
  let grid = Grid.createEmptyGrid(7);
  fillRow(grid, 0, 0);
  for (let r = 1; r < 7; r++) grid[r][0] = 'orange';
  grid[0][0] = 'orange';
  const { rows, cols } = Grid.findCompletedLines(grid);
  assert.deepStrictEqual(rows, [0]);
  assert.deepStrictEqual(cols, [0]);
});

test('clearLines empties every cell in the given rows and columns, nothing else', () => {
  let grid = Grid.createEmptyGrid(7);
  fillRow(grid, 3, -1);
  grid[0][0] = 'red';
  const next = Grid.clearLines(grid, [3], []);
  assert.ok(next[3].every((cell) => cell === null));
  assert.strictEqual(next[0][0], 'red');
});

test('anyPlacementExists is true on an empty grid for a single-cell shape', () => {
  const grid = Grid.createEmptyGrid(7);
  assert.ok(Grid.anyPlacementExists(grid, [[[0, 0]]]));
});

test('anyPlacementExists is false on a full grid', () => {
  let grid = Grid.createEmptyGrid(7);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) grid[r][c] = 'orange';
  assert.ok(!Grid.anyPlacementExists(grid, [[[0, 0]]]));
});

test('anyPlacementExists is false when remaining gaps are too small for every shape', () => {
  let grid = Grid.createEmptyGrid(7);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) grid[r][c] = 'orange';
  grid[3][3] = null; // single isolated empty cell
  const domino = [[0, 0], [0, 1]];
  assert.ok(!Grid.anyPlacementExists(grid, [domino]));
  assert.ok(Grid.anyPlacementExists(grid, [[[0, 0]]]));
});
