(function (root) {
  root.MF = root.MF || {};
  root.MF.Manifest = {
    sheet: 'assets/tiles.png',
    sprites: {
      hidden: { x: 14, y: 334, w: 36, h: 36 },      // crate
      safe: { x: 527, y: 334, w: 34, h: 36 },      // shield
      mine: { x: 513, y: 513, w: 62, h: 62 },      // explosion burst
      explosion_smoke_1: { x: 263, y: 518, w: 49, h: 50 },
      explosion_smoke_2: { x: 334, y: 518, w: 49, h: 51 },
      explosion_burst: { x: 513, y: 513, w: 62, h: 62 },
      bomb: { x: 469, y: 267, w: 22, h: 42 }       // bomb
    }
  };
})(window);
