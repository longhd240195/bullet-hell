const assert = require('node:assert/strict');
const test = require('node:test');
const Spawner = require('../js/spawner.js');
const C = require('../js/constants.js');

test('no spawn before the first interval elapses', () => {
  const s = Spawner.create();
  const spawns = Spawner.update(s, 1.0, {width:C.CANVAS_WIDTH, height:C.CANVAS_HEIGHT}, () => 0);
  assert.deepEqual(spawns, []);
});

test('first spawn fires once elapsed crosses WAVE_INITIAL_INTERVAL, using the first archetype', () => {
  const s = Spawner.create();
  const spawns = Spawner.update(s, C.WAVE_INITIAL_INTERVAL + 0.1, {width:C.CANVAS_WIDTH, height:C.CANVAS_HEIGHT}, () => 0);
  assert.equal(spawns.length, 1);
  assert.equal(spawns[0].archetype, 'fighter');
});

test('spawn position lies exactly on one edge of the bounds', () => {
  const s = Spawner.create();
  const bounds = {width:C.CANVAS_WIDTH, height:C.CANVAS_HEIGHT};
  const spawns = Spawner.update(s, C.WAVE_INITIAL_INTERVAL + 0.1, bounds, () => 0);
  const p = spawns[0];
  const onEdge = p.x === 0 || p.x === bounds.width || p.y === 0 || p.y === bounds.height;
  assert.ok(onEdge);
});
