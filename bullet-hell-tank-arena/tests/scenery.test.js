const assert = require('node:assert/strict');
const test = require('node:test');
const Scenery = require('../js/scenery.js');
const C = require('../js/constants.js');

test('generate returns the requested count, all in bounds, all from the known pool', () => {
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  const pool = ['scenery_tree','scenery_palm','scenery_crate','scenery_hut'];
  const props = Scenery.generate(bounds, 10, () => 0.5);
  assert.equal(props.length, 10);
  for (const p of props) {
    assert.ok(pool.includes(p.name));
    assert.ok(p.x >= C.SCENERY_MARGIN && p.x <= bounds.width - C.SCENERY_MARGIN);
    assert.ok(p.y >= C.SCENERY_MARGIN && p.y <= bounds.height - C.SCENERY_MARGIN);
  }
});
