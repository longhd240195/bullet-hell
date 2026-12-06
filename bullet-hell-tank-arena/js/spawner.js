(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  const ORDER = ['fighter', 'bomber', 'interceptor', 'heli', 'gunboat'];

  function create() {
    return { elapsed: 0, nextSpawnAt: C.WAVE_INITIAL_INTERVAL, archetypeIndex: 0 };
  }

  function intervalAt(t) {
    const clampedT = Math.min(t, C.WAVE_RAMP_DURATION);
    return Math.max(
      C.WAVE_MIN_INTERVAL,
      C.WAVE_INITIAL_INTERVAL - (C.WAVE_INITIAL_INTERVAL - C.WAVE_MIN_INTERVAL) * clampedT / C.WAVE_RAMP_DURATION
    );
  }

  function edgePosition(bounds, rng) {
    const edge = Math.floor(rng() * 4);
    const along = rng();
    switch (edge) {
      case 0: return { x: along * bounds.width, y: 0 };
      case 1: return { x: along * bounds.width, y: bounds.height };
      case 2: return { x: 0, y: along * bounds.height };
      default: return { x: bounds.width, y: along * bounds.height };
    }
  }

  function update(spawnerState, dt, bounds, rng) {
    spawnerState.elapsed += dt;
    if (spawnerState.elapsed < spawnerState.nextSpawnAt) return [];

    const archetype = ORDER[spawnerState.archetypeIndex % ORDER.length];
    const pos = edgePosition(bounds, rng);
    spawnerState.nextSpawnAt += intervalAt(spawnerState.elapsed);
    spawnerState.archetypeIndex += 1;

    return [{ archetype, x: pos.x, y: pos.y }];
  }

  const Spawner = { create, update };

  root.BH = root.BH || {};
  root.BH.Spawner = Spawner;
  if (typeof module !== 'undefined' && module.exports) module.exports = Spawner;
})(typeof window !== 'undefined' ? window : globalThis);
