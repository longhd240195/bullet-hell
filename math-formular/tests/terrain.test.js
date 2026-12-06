const assert = require('node:assert/strict');
const test = require('node:test');
const Terrain = require('../js/terrain.js');
const C = require('../js/constants.js');

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

test('generate produces TERRAIN_COLUMNS columns with fixed, non-destructible player platforms', () => {
  const state = Terrain.generate(lcg(1));
  assert.equal(state.columns.length, C.TERRAIN_COLUMNS);
  const left = C.PLAYER_DEFS[0].columnIndex;
  const right = C.PLAYER_DEFS[1].columnIndex;
  assert.equal(state.columns[left].height, C.PLATFORM_COLUMN_HEIGHT);
  assert.equal(state.columns[left].destructible, false);
  assert.equal(state.columns[right].height, C.PLATFORM_COLUMN_HEIGHT);
  assert.equal(state.columns[right].destructible, false);
  for (let i = 0; i < left; i++) {
    assert.equal(state.columns[i].height, 0);
    assert.equal(state.columns[i].destructible, false);
  }
  for (let i = right + 1; i < C.TERRAIN_COLUMNS; i++) {
    assert.equal(state.columns[i].height, 0);
    assert.equal(state.columns[i].destructible, false);
  }
});

test('middle columns are destructible, within the configured height range, with one texture per block', () => {
  const state = Terrain.generate(lcg(7));
  const left = C.PLAYER_DEFS[0].columnIndex;
  const right = C.PLAYER_DEFS[1].columnIndex;
  for (let i = left + 1; i < right; i++) {
    const col = state.columns[i];
    assert.equal(col.destructible, true);
    assert.ok(col.height >= C.MIN_STACK_HEIGHT && col.height <= C.MAX_STACK_HEIGHT);
    assert.equal(col.blockTextures.length, col.height);
    for (const tex of col.blockTextures) assert.ok(C.BLOCK_TEXTURES.includes(tex));
  }
});

test('topY: a height-4 column sits 4 blocks above GROUND_Y; height-0 column is bare ground', () => {
  assert.equal(Terrain.topY({ height: 4 }), C.GROUND_Y - 4 * C.BLOCK_SIZE);
  assert.equal(Terrain.topY({ height: 0 }), C.GROUND_Y);
});

test('destroyTopBlock shrinks a destructible column by exactly one block and returns true', () => {
  const state = { columns: [{ height: 3, destructible: true, blockTextures: ['a', 'b', 'c'] }] };
  assert.equal(Terrain.destroyTopBlock(state, 0), true);
  assert.equal(state.columns[0].height, 2);
  assert.deepEqual(state.columns[0].blockTextures, ['a', 'b']);
});

test('destroyTopBlock on a non-destructible or already-empty column is a no-op and returns false', () => {
  const platform = { columns: [{ height: 4, destructible: false, blockTextures: ['x', 'x', 'x', 'x'] }] };
  assert.equal(Terrain.destroyTopBlock(platform, 0), false);
  assert.equal(platform.columns[0].height, 4);

  const empty = { columns: [{ height: 0, destructible: true, blockTextures: [] }] };
  assert.equal(Terrain.destroyTopBlock(empty, 0), false);
});