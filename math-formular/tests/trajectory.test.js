const assert = require('node:assert/strict');
const test = require('node:test');
const Trajectory = require('../js/trajectory.js');
const C = require('../js/constants.js');

function flatTerrain(overrides = {}) {
  const columns = [];
  for (let i = 0; i < C.TERRAIN_COLUMNS; i++) {
    if (i === 0 || i === C.TERRAIN_COLUMNS - 1) {
      columns.push({ height: C.PLATFORM_COLUMN_HEIGHT, destructible: false, blockTextures: [] });
    } else {
      columns.push({ height: 0, destructible: true, blockTextures: [] });
    }
  }
  Object.entries(overrides).forEach(([i, height]) => { columns[i].height = height; });
  return { columns };
}

const shooter = { x: 30, y: C.GROUND_Y - C.PLATFORM_COLUMN_HEIGHT * C.BLOCK_SIZE, columnIndex: 0 };
const opponentFeetY = C.GROUND_Y - C.PLATFORM_COLUMN_HEIGHT * C.BLOCK_SIZE;
const opponent = { x: 870, y: opponentFeetY - C.CHARACTER_RADIUS };

test('a flat shot aimed exactly at the opponent height scores a hit over clear terrain', () => {
  const fn = () => C.CHARACTER_RADIUS / C.PIXELS_PER_UNIT;
  const result = Trajectory.resolveShot(fn, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'hit');
  assert.equal(result.hitColumnIndex, null);
  assert.ok(result.path.length > 0);
});

test('a flat shot into a tall middle stack is blocked, not a hit or a pass-through', () => {
  const result = Trajectory.resolveShot(() => 0, shooter, opponent, flatTerrain({ 7: 6 }), 1);
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.hitColumnIndex, 7);
});

test('a shot that exits the arena horizontally with no target in range is a miss', () => {
  const result = Trajectory.resolveShot(() => 10, shooter, { x: -9999, y: -9999 }, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.equal(result.hitColumnIndex, null);
});

test('a formula producing a non-finite value resolves as an immediate miss, not a retry or a crash', () => {
  const result = Trajectory.resolveShot((x) => Math.sqrt(-x), shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.equal(result.path.length, 0);
});

test('a formula that flies far above the arena resolves as a miss once past the y margin', () => {
  const result = Trajectory.resolveShot(() => 1000, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.ok(result.path.length >= 1);
});

test('a steep instant dive ignores the shooter\'s own platform column but is still blocked by solid ground in the very next column', () => {
  const result = Trajectory.resolveShot(() => -10, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.hitColumnIndex, 1);
});

test('a flat shot that clips the opponent\'s own platform edge is blocked there, never a hit, even though the platform is non-destructible', () => {
  const result = Trajectory.resolveShot(() => 0, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.hitColumnIndex, C.TERRAIN_COLUMNS - 1);
});

test('pointAtProgress interpolates along the path by arc length', () => {
  const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  assert.deepEqual(Trajectory.pointAtProgress(path, 0), { x: 0, y: 0 });
  assert.deepEqual(Trajectory.pointAtProgress(path, 1), { x: 10, y: 10 });
  assert.deepEqual(Trajectory.pointAtProgress(path, 0.5), { x: 10, y: 0 });
});

test('pointAtProgress handles degenerate paths', () => {
  assert.deepEqual(Trajectory.pointAtProgress([], 0.5), { x: 0, y: 0 });
  assert.deepEqual(Trajectory.pointAtProgress([{ x: 5, y: 5 }], 0.5), { x: 5, y: 5 });
});
