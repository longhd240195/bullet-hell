(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  const POOL = ['scenery_tree', 'scenery_palm', 'scenery_crate', 'scenery_hut'];

  function generate(bounds, count, rng) {
    const props = [];
    for (let i = 0; i < count; i++) {
      const name = POOL[Math.floor(rng() * POOL.length) % POOL.length];
      const x = C.SCENERY_MARGIN + rng() * (bounds.width - 2 * C.SCENERY_MARGIN);
      const y = C.SCENERY_MARGIN + rng() * (bounds.height - 2 * C.SCENERY_MARGIN);
      props.push({ name, x, y });
    }
    return props;
  }

  const Scenery = { generate };

  root.BH = root.BH || {};
  root.BH.Scenery = Scenery;
  if (typeof module !== 'undefined' && module.exports) module.exports = Scenery;
})(typeof window !== 'undefined' ? window : globalThis);
