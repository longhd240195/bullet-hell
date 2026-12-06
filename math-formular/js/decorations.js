(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  const Decorations = {
    generate(rng) {
      const decos = [];
      for (let i = 0; i < C.DECORATION_COUNT; i++) {
        decos.push({
          sprite: C.DECORATION_POOL[Math.floor(rng() * C.DECORATION_POOL.length)],
          x: rng() * C.CANVAS_WIDTH,
          y: rng() * C.GROUND_Y
        });
      }
      return decos;
    }
  };

  root.BH = root.BH || {};
  root.BH.Decorations = Decorations;
  if (typeof module !== 'undefined' && module.exports) module.exports = Decorations;
})(typeof window !== 'undefined' ? window : globalThis);