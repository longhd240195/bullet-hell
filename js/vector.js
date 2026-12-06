(function (root) {
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function scale(v, s) { return { x: v.x * s, y: v.y * s }; }
  function length(v) { return Math.hypot(v.x, v.y); }
  function normalize(v) {
    const len = length(v);
    if (len === 0) return { x: 0, y: 0 };
    return { x: v.x / len, y: v.y / len };
  }
  function fromAngle(angleRad, magnitude) {
    return { x: Math.cos(angleRad) * magnitude, y: Math.sin(angleRad) * magnitude };
  }

  const Vector = { add, sub, scale, length, normalize, fromAngle };

  root.BH = root.BH || {};
  root.BH.Vector = Vector;
  if (typeof module !== 'undefined' && module.exports) module.exports = Vector;
})(typeof window !== 'undefined' ? window : globalThis);
