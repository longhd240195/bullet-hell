(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  function segmentHitsCircle(a, b, c, r2) {
    let x1 = b.x - c.x;
    let y1 = b.y - c.y;
    if (x1 * x1 + y1 * y1 <= r2) return true;
    if (!a) return false;
    const x0 = a.x - c.x;
    const y0 = a.y - c.y;
    const ex = x1 - x0;
    const ey = y1 - y0;
    const len2 = ex * ex + ey * ey;
    if (len2 === 0) return false;
    const t = Math.max(0, Math.min(1, -(x0 * ex + y0 * ey) / len2));
    const px = x0 + ex * t;
    const py = y0 + ey * t;
    return px * px + py * py <= r2;
  }

  function resolveShot(fn, shooter, opponent, terrainState, direction) {
    const mathStep = C.SAMPLE_STEP_PX / C.PIXELS_PER_UNIT;
    let mathX = mathStep;
    // Always root the path at the shooter's body center.
    // Force constant term to 0: plot y_eff = fn(x) - fn(0) so `-x^2+5`
    // leaves the character instead of jumping up by 5 units at launch.
    const path = [{ x: shooter.x, y: shooter.y }];
    const rawY0 = fn(0);
    const y0 = Number.isFinite(rawY0) ? rawY0 : 0;
    const r2 = C.CHARACTER_RADIUS * C.CHARACTER_RADIUS;
    for (let i = 0; i < C.MAX_SAMPLES; i++) {
      const canvasX = shooter.x + direction * mathX * C.PIXELS_PER_UNIT;
      if (canvasX < -C.ARENA_MARGIN_PX || canvasX > C.CANVAS_WIDTH + C.ARENA_MARGIN_PX) {
        return { outcome: 'miss', path, hitColumnIndex: null };
      }
      const rawY = fn(mathX);
      if (!Number.isFinite(rawY)) return { outcome: 'miss', path, hitColumnIndex: null };
      const y = rawY - y0;
      const canvasY = shooter.y - y * C.PIXELS_PER_UNIT;
      const prev = path[path.length - 1];
      path.push({ x: canvasX, y: canvasY });
      if (canvasY < -C.Y_MARGIN_PX || canvasY > C.CANVAS_HEIGHT + C.Y_MARGIN_PX) {
        return { outcome: 'miss', path, hitColumnIndex: null };
      }
      if (segmentHitsCircle(prev, { x: canvasX, y: canvasY }, opponent, r2)) return { outcome: 'hit', path, hitColumnIndex: null };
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
