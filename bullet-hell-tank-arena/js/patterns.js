(function (root) {
  const Vector = (typeof module !== 'undefined' && module.exports)
    ? require('./vector.js')
    : root.BH.Vector;

  function aimed(origin, target, speed) {
    const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
    return Vector.fromAngle(angle, speed);
  }

  function spread(origin, target, speed, count, spreadAngleRad) {
    const baseAngle = Math.atan2(target.y - origin.y, target.x - origin.x);
    const shots = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const angle = baseAngle - spreadAngleRad / 2 + t * spreadAngleRad;
      shots.push(Vector.fromAngle(angle, speed));
    }
    return shots;
  }

  function circleBurst(speed, count) {
    const shots = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI;
      shots.push(Vector.fromAngle(angle, speed));
    }
    return shots;
  }

  const Patterns = { aimed, spread, circleBurst };

  root.BH = root.BH || {};
  root.BH.Patterns = Patterns;
  if (typeof module !== 'undefined' && module.exports) module.exports = Patterns;
})(typeof window !== 'undefined' ? window : globalThis);
