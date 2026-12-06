const { test } = require('node:test');
const assert = require('node:assert');
const Shapes = require('../js/shapes.js');

test('every shape is already normalized (min row and col are 0)', () => {
  Shapes.SHAPES.forEach((cells, i) => {
    const minRow = Math.min(...cells.map((c) => c[0]));
    const minCol = Math.min(...cells.map((c) => c[1]));
    assert.strictEqual(minRow, 0, `shape ${i} minRow`);
    assert.strictEqual(minCol, 0, `shape ${i} minCol`);
  });
});

test('every shape fits within a 4x4 bounding box (tray slot size)', () => {
  Shapes.SHAPES.forEach((cells, i) => {
    const box = Shapes.boundingBox(cells);
    assert.ok(box.width <= 4, `shape ${i} width ${box.width}`);
    assert.ok(box.height <= 4, `shape ${i} height ${box.height}`);
  });
});

test('normalize shifts cells so min row/col become 0', () => {
  const shifted = [[2, 3], [3, 3], [3, 4]];
  const normalized = Shapes.normalize(shifted);
  assert.deepStrictEqual(normalized, [[0, 0], [1, 0], [1, 1]]);
});

test('pickRandomShape with rng=0 returns the first shape', () => {
  const shape = Shapes.pickRandomShape(() => 0);
  assert.deepStrictEqual(shape, Shapes.SHAPES[0]);
});

test('pickRandomShape with rng just under 1 returns the last shape', () => {
  const shape = Shapes.pickRandomShape(() => 0.999999);
  assert.deepStrictEqual(shape, Shapes.SHAPES[Shapes.SHAPES.length - 1]);
});

test('pickRandomShape returns a copy, not the same array reference', () => {
  const shape = Shapes.pickRandomShape(() => 0);
  shape[0][0] = 99;
  assert.strictEqual(Shapes.SHAPES[0][0][0], 0);
});

test('pickRandomColor picks from the given color list deterministically', () => {
  const colors = ['a', 'b', 'c', 'd'];
  assert.strictEqual(Shapes.pickRandomColor(colors, () => 0), 'a');
  assert.strictEqual(Shapes.pickRandomColor(colors, () => 0.99), 'd');
});
