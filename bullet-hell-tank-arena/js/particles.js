(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;
  const Vector = (typeof module !== 'undefined' && module.exports) ? require('./vector.js') : root.BH.Vector;

  const SPRITES = ['explosion_smoke_1', 'explosion_smoke_2', 'explosion_burst'];

  function spawnExplosion(x, y) {
    const particles = [];
    for (let i = 0; i < C.PARTICLE_COUNT; i++) {
      const angle = (i / C.PARTICLE_COUNT) * 2 * Math.PI;
      const v = Vector.fromAngle(angle, C.PARTICLE_SPEED);
      particles.push({
        x, y,
        vx: v.x, vy: v.y,
        life: C.PARTICLE_LIFE,
        spriteName: SPRITES[i % 3]
      });
    }
    return particles;
  }

  function spawnHitSpark(x, y) {
    const particles = [];
    for (let i = 0; i < C.HIT_SPARK_COUNT; i++) {
      const angle = (i / C.HIT_SPARK_COUNT) * 2 * Math.PI;
      const v = Vector.fromAngle(angle, C.HIT_SPARK_SPEED);
      particles.push({
        x, y,
        vx: v.x, vy: v.y,
        life: C.HIT_SPARK_LIFE,
        spriteName: 'explosion_burst',
        scale: C.HIT_SPARK_SCALE
      });
    }
    return particles;
  }

  function update(particle, dt) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }

  function isDead(particle) {
    return particle.life <= 0;
  }

  const Particles = { spawnExplosion, spawnHitSpark, update, isDead };

  root.BH = root.BH || {};
  root.BH.Particles = Particles;
  if (typeof module !== 'undefined' && module.exports) module.exports = Particles;
})(typeof window !== 'undefined' ? window : globalThis);
