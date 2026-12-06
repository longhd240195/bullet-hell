const assert = require('node:assert/strict');
const test = require('node:test');
const manifest = require('../assets/sprite-manifest.js');

const REQUIRED = ['player_tank','enemy_fighter','enemy_bomber','enemy_interceptor',
  'enemy_heli_body','enemy_heli_rotor','enemy_gunboat','bullet_player',
  'bullet_enemy_round','bullet_enemy_rocket','pickup_heal','pickup_shield',
  'pickup_speed','explosion_smoke_1','explosion_smoke_2','explosion_burst',
  'hud_corner','scenery_tree','scenery_palm','scenery_crate','scenery_hut'];

test('manifest has both sheets with known dimensions', () => {
  assert.equal(manifest.sheets.tiles.width, 704);
  assert.equal(manifest.sheets.tiles.height, 576);
  assert.equal(manifest.sheets.units.width, 768);
  assert.equal(manifest.sheets.units.height, 640);
});

test('pickup_shield and pickup_speed point at the shield/lightning icons, not the explosion-smoke puffs', () => {
  // Regression test for a review finding: these two entries pointed at
  // explosion_smoke-row crops (531,449,42,63) and (595,455,27,46). The real
  // icons, confirmed by rendering the crops, sit one row up at y=334/335.
  assert.deepEqual(manifest.sprites.pickup_shield, { sheet: 'tiles', x: 527, y: 334, w: 34, h: 36 });
  assert.deepEqual(manifest.sprites.pickup_speed, { sheet: 'tiles', x: 595, y: 335, w: 27, h: 33 });
});

test('manifest defines every required sprite with sane bounds', () => {
  for (const name of REQUIRED) {
    const s = manifest.sprites[name];
    assert.ok(s, `missing sprite: ${name}`);
    assert.ok(s.sheet === 'tiles' || s.sheet === 'units');
    assert.ok(s.w > 0 && s.h > 0);
    const sheet = manifest.sheets[s.sheet];
    assert.ok(s.x >= 0 && s.y >= 0);
    assert.ok(s.x + s.w <= sheet.width);
    assert.ok(s.y + s.h <= sheet.height);
  }
});
