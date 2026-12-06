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
