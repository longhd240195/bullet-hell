(function (root) {
  const inNode = typeof module !== 'undefined' && module.exports;
  const Constants = inNode ? require('./constants.js') : root.BP.Constants;

  // One run = a car driving across one completed row or column, carrying a
  // snapshot of the colors it's "collecting" so the grid can keep rendering
  // them as filled until the car passes that cell.
  function spawnRun(effects, axis, index, colors) {
    effects.push({
      axis, // 'row' | 'col'
      index,
      colors, // array of GRID_SIZE colors, snapshot at clear time
      elapsedMs: 0,
      durationMs: Constants.CAR_DURATION_MS
    });
  }

  function update(effects, dtMs) {
    for (let i = effects.length - 1; i >= 0; i--) {
      effects[i].elapsedMs += dtMs;
      if (effects[i].elapsedMs >= effects[i].durationMs) effects.splice(i, 1);
    }
  }

  function progress(run) {
    return Math.min(1, run.elapsedMs / run.durationMs);
  }

  // Index (0..size-1) along the run's axis that the car has already passed
  // and should now render as empty/collected.
  function collectedUpTo(run, size) {
    return Math.floor(progress(run) * size);
  }

  function carPosition(run, size) {
    return progress(run) * size;
  }

  const Car = { spawnRun, update, progress, collectedUpTo, carPosition };

  root.BP = root.BP || {};
  root.BP.Car = Car;
  if (typeof module !== 'undefined' && module.exports) module.exports = Car;
})(typeof window !== 'undefined' ? window : globalThis);
