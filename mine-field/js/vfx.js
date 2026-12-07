(function (root) {
  // Explosion burst reused from bullet-hell-tank-arena/js/particles.js:
  // a ring of smoke/burst sprites flying outward, plus a big central flash.
  const NS = root.MF ? 'MF' : 'CL';
  const SPRITES = ['explosion_smoke_1', 'explosion_smoke_2', 'explosion_burst'];
  const COUNT = 10, SPEED = 170, LIFE = 0.55;

  function spawnExplosion(x, y, size) {
    const base = size || 60;
    const particles = [{ x, y, vx: 0, vy: 0, life: LIFE, maxLife: LIFE, spriteName: 'explosion_burst', size: base * 1.8 }];
    for (let i = 0; i < COUNT; i++) {
      const a = (i / COUNT) * 2 * Math.PI;
      particles.push({
        x, y, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED,
        life: LIFE, maxLife: LIFE, spriteName: SPRITES[i % 3], size: base * 0.7
      });
    }
    return particles;
  }

  function update(p, dt) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  function isDead(p) { return p.life <= 0; }
  function alpha(p) { return Math.max(0, p.life / p.maxLife); }

  const Vfx = { spawnExplosion, update, isDead, alpha, SPRITES, COUNT, LIFE };
  
  if (typeof module !== 'undefined' && module.exports) module.exports = Vfx;
  else root[NS].Vfx = Vfx;
})(typeof window !== 'undefined' ? window : globalThis);
