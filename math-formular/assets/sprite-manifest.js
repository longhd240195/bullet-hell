(function (root) {
  // Hand-curated from the visual asset recon in docs/design.md (Asset Recon).
  // All sprites live on the single spritesheet_default.png sheet.
  const Manifest = {
    sheets: {
      spritesheet_default: { path: 'assets/spritesheet_default.png', width: 704, height: 704 }
    },
    sprites: {
      // character faces — column x=576, one per row
      face_square_orange: { sheet: 'spritesheet_default', x: 576, y: 0, w: 64, h: 64 },
      face_square_red: { sheet: 'spritesheet_default', x: 576, y: 64, w: 64, h: 64 },
      face_square_purple: { sheet: 'spritesheet_default', x: 576, y: 128, w: 64, h: 64 },
      face_square_green: { sheet: 'spritesheet_default', x: 576, y: 192, w: 64, h: 64 },
      face_circle_orange: { sheet: 'spritesheet_default', x: 576, y: 256, w: 64, h: 64 },
      face_circle_red: { sheet: 'spritesheet_default', x: 576, y: 320, w: 64, h: 64 },
      face_circle_purple: { sheet: 'spritesheet_default', x: 576, y: 384, w: 64, h: 64 },
      face_circle_green: { sheet: 'spritesheet_default', x: 576, y: 448, w: 64, h: 64 },

      // blocks
      block_brick: { sheet: 'spritesheet_default', x: 320, y: 320, w: 64, h: 64 },
      block_bars: { sheet: 'spritesheet_default', x: 256, y: 384, w: 64, h: 64 },
      block_hatch: { sheet: 'spritesheet_default', x: 256, y: 192, w: 64, h: 64 },
      block_plain: { sheet: 'spritesheet_default', x: 320, y: 576, w: 64, h: 64 },

      // decoration
      deco_cloud: { sheet: 'spritesheet_default', x: 0, y: 0, w: 128, h: 128 },
      deco_tree: { sheet: 'spritesheet_default', x: 640, y: 64, w: 64, h: 64 },
      deco_castle: { sheet: 'spritesheet_default', x: 640, y: 320, w: 64, h: 64 },
      deco_mountain: { sheet: 'spritesheet_default', x: 192, y: 64, w: 64, h: 64 },
      deco_pine: { sheet: 'spritesheet_default', x: 128, y: 320, w: 64, h: 64 },
      deco_heart: { sheet: 'spritesheet_default', x: 192, y: 320, w: 64, h: 64 },
      deco_gem: { sheet: 'spritesheet_default', x: 192, y: 512, w: 64, h: 64 },
      deco_flag: { sheet: 'spritesheet_default', x: 192, y: 576, w: 64, h: 64 }
    }
  };

  root.BH = root.BH || {};
  root.BH.Manifest = Manifest;
  if (typeof module !== 'undefined' && module.exports) module.exports = Manifest;
})(typeof window !== 'undefined' ? window : globalThis);
