(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  function spawn(owner, x, y, velocity, damage, spriteName) {
    return { owner, x, y, vx: velocity.x, vy: velocity.y, damage, spriteName, alive: true };
  }

  function update(bullet, dt) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }

  function isOffscreen(bullet, bounds) {
    return bullet.x < -C.OFFSCREEN_MARGIN || bullet.x > bounds.width + C.OFFSCREEN_MARGIN ||
      bullet.y < -C.OFFSCREEN_MARGIN || bullet.y > bounds.height + C.OFFSCREEN_MARGIN;
  }

  function angle(bullet) {
    return Math.atan2(bullet.vy, bullet.vx) + Math.PI / 2;
  }

  function tintFor(bullet) {
    return bullet.owner === 'enemy' ? 'orange' : null;
  }

  const Bullet = { spawn, update, isOffscreen, angle, tintFor };

  root.BH = root.BH || {};
  root.BH.Bullet = Bullet;
  if (typeof module !== 'undefined' && module.exports) module.exports = Bullet;
})(typeof window !== 'undefined' ? window : globalThis);
