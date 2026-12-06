const assert = require('node:assert/strict');
const test = require('node:test');
const manifest = require('../assets/sprite-manifest.js');

const REQUIRED = ['face_square_orange','face_square_red','face_square_purple','face_square_green',
  'face_circle_orange','face_circle_red','face_circle_purple','face_circle_green',
  'block_brick','block_bars','block_hatch','block_plain',
  'deco_cloud','deco_tree','deco_castle','deco_mountain','deco_pine','deco_heart','deco_gem','deco_flag'];

test('manifest has the one sheet with known dimensions', () => {
  assert.equal(manifest.sheets.spritesheet_default.width, 704);
  assert.equal(manifest.sheets.spritesheet_default.height, 704);
});

test('manifest defines every required sprite within sheet bounds', () => {
  for (const name of REQUIRED) {
    const s = manifest.sprites[name];
    assert.ok(s, `missing sprite: ${name}`);
    assert.equal(s.sheet, 'spritesheet_default');
    assert.ok(s.w > 0 && s.h > 0);
    const sheet = manifest.sheets[s.sheet];
    assert.ok(s.x >= 0 && s.y >= 0);
    assert.ok(s.x + s.w <= sheet.width);
    assert.ok(s.y + s.h <= sheet.height);
  }
});

test('the 8 character sprites sit in the confirmed column, one per row 0-7', () => {
  const names = ['face_square_orange','face_square_red','face_square_purple','face_square_green',
    'face_circle_orange','face_circle_red','face_circle_purple','face_circle_green'];
  names.forEach((name, row) => {
    assert.equal(manifest.sprites[name].x, 576);
    assert.equal(manifest.sprites[name].y, row * 64);
  });
});
