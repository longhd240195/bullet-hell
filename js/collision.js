(function (root) {
  const Vector = (typeof module !== 'undefined' && module.exports)
    ? require('./vector.js')
    : root.BH.Vector;

  function circlesOverlap(a, b) {
    return Vector.length(Vector.sub(a, b)) < a.radius + b.radius;
  }

  const Collision = { circlesOverlap };

  root.BH = root.BH || {};
  root.BH.Collision = Collision;
  if (typeof module !== 'undefined' && module.exports) module.exports = Collision;
})(typeof window !== 'undefined' ? window : globalThis);
