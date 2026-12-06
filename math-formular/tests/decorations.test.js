const assert = require('node:assert/strict');
const test = require('node:test');
const Decorations = require('../js/decorations.js');
const C = require('../js/constants.js');

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

test('generate returns exactly DECORATION_COUNT entries from the pool, within bounds', () => {
  const decos = Decorations.generate(lcg(3));
  assert.equal(decos.length, C.DECORATION_COUNT);
  for (const d of decos) {
    assert.ok(C.DECORATION_POOL.includes(d.sprite));
    assert.ok(d.x >= 0 && d.x <= C.CANVAS_WIDTH);
    assert.ok(d.y >= 0 && d.y <= C.GROUND_Y);
  }
});