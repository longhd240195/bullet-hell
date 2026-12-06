(function (root) {
  // Reused from math-formular/assets/spritesheet_default.png (same sheet,
  // same coordinates) — visually confirmed crops, see docs/design.md.
  const Manifest = {
    sheets: {
      spritesheet_default: { path: 'assets/spritesheet_default.png', width: 704, height: 704 },
      car: { path: 'assets/car.png', width: 512, height: 360 }
    },
    sprites: {
      block_plain: { sheet: 'spritesheet_default', x: 320, y: 576, w: 64, h: 64 },
      block_orange: { sheet: 'spritesheet_default', x: 576, y: 0, w: 64, h: 64 },
      block_red: { sheet: 'spritesheet_default', x: 576, y: 64, w: 64, h: 64 },
      block_purple: { sheet: 'spritesheet_default', x: 576, y: 128, w: 64, h: 64 },
      block_green: { sheet: 'spritesheet_default', x: 576, y: 192, w: 64, h: 64 },
      car: { sheet: 'car', x: 0, y: 0, w: 512, h: 360 }
    }
  };

  root.BP = root.BP || {};
  root.BP.Manifest = Manifest;
  if (typeof module !== 'undefined' && module.exports) module.exports = Manifest;
})(typeof window !== 'undefined' ? window : globalThis);
