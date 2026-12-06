(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  function resolveShot(fn, shooter, opponent, terrainState, direction) {
    const mathStep = C.SAMPLE_STEP_PX / C.PIXELS_PER_UNIT;
    let mathX = mathStep;
    const path = [];
    const r2 = C.CHARACTER_RADIUS * C.CHARACTER_RADIUS;
    for (let i = 0; i < C.MAX_SAMPLES; i++) {
      const canvasX = shooter.x + direction * mathX * C.PIXELS_PER_UNIT;
      if (canvasX < -C.ARENA_MARGIN_PX || canvasX > C.CANVAS_WIDTH + C.ARENA_MARGIN_PX) {
        return { outcome: 'miss', path, hitColumnIndex: null };
      }
      const y = fn(mathX);
      if (!Number.isFinite(y)) return { outcome: 'miss', path, hitColumnIndex: null };
      const canvasY = shooter.y - y * C.PIXELS_PER_UNIT;
      path.push({ x: canvasX, y: canvasY });
      if (canvasY < -C.Y_MARGIN_PX || canvasY > C.CANVAS_HEIGHT + C.Y_MARGIN_PX) {
        return { outcome: 'miss', path, hitColumnIndex: null };
      }
      const dx = canvasX - opponent.x;
      const dy = canvasY - opponent.y;
      if (dx * dx + dy * dy <= r2) return { outcome: 'hit', path, hitColumnIndex: null };
      const columnIndex = Math.floor(canvasX / C.BLOCK_SIZE);
      if (columnIndex >= 0 && columnIndex < C.TERRAIN_COLUMNS && columnIndex !== shooter.columnIndex) {
        const topY = C.GROUND_Y - terrainState.columns[columnIndex].height * C.BLOCK_SIZE;
        if (canvasY >= topY) return { outcome: 'blocked', path, hitColumnIndex: columnIndex };
      }
      mathX += mathStep;
    }
    return { outcome: 'miss', path, hitColumnIndex: null };
  }

  function pointAtProgress(path, progress) {
    if (path.length === 0) return { x: 0, y: 0 };
    if (path.length === 1) return path[0];
    const p = Math.min(1, Math.max(0, progress));
    if (p <= 0) return path[0];
    if (p >= 1) return path[path.length - 1];
    const lens = [];
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      const l = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
      lens.push(l);
      total += l;
    }
    if (total === 0) return path[0];
    let target = p * total;
    for (let i = 0; i < lens.length; i++) {
      if (target <= lens[i] && lens[i] > 0) {
        const t = target / lens[i];
        return {
          x: path[i].x + (path[i + 1].x - path[i].x) * t,
          y: path[i].y + (path[i + 1].y - path[i].y) * t
        };
      }
      target -= lens[i];
    }
    return path[path.length - 1];
  }

  const Trajectory = { resolveShot, pointAtProgress };
  root.BH = root.BH || {};
  root.BH.Trajectory = Trajectory;
  if (typeof module !== 'undefined' && module.exports) module.exports = Trajectory;
})(typeof window !== 'undefined' ? window : globalThis);
