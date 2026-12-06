(function (root) {
  // Hand-curated from tools/scan-sprites.js output against assets/tiles.png
  // and assets/units.png. units.png is a clean 6x5 grid of 128x128 cells;
  // tiles.png entries are exact bounding boxes from the connected-component
  // scan. See docs/design.md for which pickup icon maps to which sprite.
  const Manifest = {
    sheets: {
      tiles: { path: 'assets/tiles.png', width: 704, height: 576 },
      units: { path: 'assets/units.png', width: 768, height: 640 }
    },
    sprites: {
      // units.png — 128x128 grid cells, col*128/row*128
      player_tank: { sheet: 'units', x: 640, y: 512, w: 128, h: 128 },
      enemy_fighter: { sheet: 'units', x: 0, y: 0, w: 128, h: 128 },
      enemy_bomber: { sheet: 'units', x: 256, y: 0, w: 128, h: 128 },
      enemy_interceptor: { sheet: 'units', x: 512, y: 128, w: 128, h: 128 },
      enemy_heli_body: { sheet: 'units', x: 384, y: 256, w: 128, h: 128 },
      enemy_heli_rotor: { sheet: 'units', x: 512, y: 256, w: 128, h: 128 },
      enemy_gunboat: { sheet: 'units', x: 256, y: 512, w: 128, h: 128 },

      // tiles.png — exact bounding boxes
      bullet_player: { sheet: 'tiles', x: 405, y: 277, w: 23, h: 22 },
      bullet_enemy_round: { sheet: 'tiles', x: 405, y: 341, w: 23, h: 22 },
      bullet_enemy_rocket: { sheet: 'tiles', x: 469, y: 267, w: 22, h: 42 },

      pickup_heal: { sheet: 'tiles', x: 522, y: 400, w: 44, h: 32 },
      pickup_shield: { sheet: 'tiles', x: 527, y: 334, w: 34, h: 36 },
      pickup_speed: { sheet: 'tiles', x: 595, y: 335, w: 27, h: 33 },

      explosion_smoke_1: { sheet: 'tiles', x: 263, y: 518, w: 49, h: 50 },
      explosion_smoke_2: { sheet: 'tiles', x: 334, y: 518, w: 49, h: 51 },
      explosion_burst: { sheet: 'tiles', x: 513, y: 513, w: 62, h: 62 },

      hud_corner: { sheet: 'tiles', x: 582, y: 390, w: 18, h: 19 },

      scenery_tree: { sheet: 'tiles', x: 72, y: 257, w: 48, h: 61 },
      scenery_palm: { sheet: 'tiles', x: 576, y: 199, w: 63, h: 51 },
      scenery_crate: { sheet: 'tiles', x: 8, y: 265, w: 48, h: 47 },
      scenery_hut: { sheet: 'tiles', x: 2, y: 198, w: 60, h: 53 }
    }
  };

  root.BH = root.BH || {};
  root.BH.Manifest = Manifest;
  if (typeof module !== 'undefined' && module.exports) module.exports = Manifest;
})(typeof window !== 'undefined' ? window : globalThis);
