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

const platformTopY = C.GROUND_Y - C.PLATFORM_COLUMN_HEIGHT * C.BLOCK_SIZE;
const centerY = platformTopY - C.CHARACTER_DRAW_SIZE / 2;
const shooter = { x: 30, y: centerY, columnIndex: 0 };
const opponent = { x: 870, y: centerY, columnIndex: C.TERRAIN_COLUMNS - 1 };

test('a flat shot aimed exactly at the opponent height scores a hit over clear terrain', () => {
  const fn = () => 0;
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
  // Constant offsets are zeroed (c=0), so a pure constant is a flat shot at launch height.
  const result = Trajectory.resolveShot(() => 10, shooter, { x: -9999, y: -9999 }, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.equal(result.hitColumnIndex, null);
});

test('a formula producing a non-finite value resolves as an immediate miss, not a retry or a crash', () => {
  const result = Trajectory.resolveShot((x) => Math.sqrt(-x), shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  // Path still roots at the shooter body even when the first sample is non-finite.
  assert.equal(result.path.length, 1);
  assert.deepEqual(result.path[0], { x: shooter.x, y: shooter.y });
});

test('path always roots at the shooter body center and ignores constant offset', () => {
  const result = Trajectory.resolveShot((x) => -x * x + 5, shooter, { x: -9999, y: -9999 }, flatTerrain(), 1);
  assert.deepEqual(result.path[0], { x: shooter.x, y: shooter.y });
  // With c forced to 0, early samples stay near launch height (not +5 units up).
  assert.ok(Math.abs(result.path[1].y - shooter.y) < C.PIXELS_PER_UNIT);
});

test('a formula that flies far above the arena resolves as a miss once past the y margin', () => {
  // Must grow with x — a pure constant is zeroed to a flat shot.
  const result = Trajectory.resolveShot((x) => 1000 * (x + 1), shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.ok(result.path.length >= 1);
});

test('a steep instant dive ignores the shooter\'s own platform column but is still blocked by solid ground in the very next column', () => {
  const result = Trajectory.resolveShot((x) => -10 * x, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.hitColumnIndex, 1);
});

test('a shot dipping onto the opponent platform edge is blocked there, never a hit, even though the platform is non-destructible', () => {
  const result = Trajectory.resolveShot((x) => (x < 20 ? 0 : -3), shooter, { x: -9999, y: -9999 }, flatTerrain(), 1);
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

test('a steep high-frequency curve crossing the opponent is not skipped between samples', () => {
  // amplitude 6 units (240px) oscillating fast: consecutive samples jump far more than the hit radius
  const fn = (x) => 6 * Math.sin(x * 40);
  const target = { x: 400, y: centerY };
  const result = Trajectory.resolveShot(fn, shooter, target, flatTerrain(), 1);
  assert.equal(result.outcome, 'hit');
});
