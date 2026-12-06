(function (root) {
  const inNode = typeof module !== 'undefined' && module.exports;

  function spawnBrickBreak(x, y, rng) {
    const rand = rng || Math.random;
    const colors = ['#8a5a3c', '#6e4530', '#a9733f', '#c98f52'];
    const particles = [];
    const count = 10;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (rand() - 0.5) * Math.PI * 1.4;
      const speed = 90 + rand() * 160;
      const life = 0.45 + rand() * 0.35;
      particles.push({
        type: 'debris',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 420,
        size: 4 + rand() * 5,
        rotation: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 10,
        color: colors[Math.floor(rand() * colors.length)],
        life,
        maxLife: life
      });
    }
    return particles;
  }

  function spawnBulletHit(x, y, rng) {
    const rand = rng || Math.random;
    const colors = ['#fff176', '#ffeb3b', '#ff9800', '#ffffff'];
    const particles = [];
    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      const speed = 160 + rand() * 220;
      const life = 0.22 + rand() * 0.18;
      particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0,
        size: 2 + rand() * 2,
        color: colors[Math.floor(rand() * colors.length)],
        life,
        maxLife: life
      });
    }
    const ringLife = 0.3;
    particles.push({
      type: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      gravity: 0,
      radius: 6,
      growth: 220,
      size: 3,
      color: '#fff9c4',
      life: ringLife,
      maxLife: ringLife
    });
    return particles;
  }

  function update(particles, dt) {
    const alive = [];
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vrot) p.rotation = (p.rotation || 0) + p.vrot * dt;
      if (p.type === 'ring') p.radius += p.growth * dt;
      p.life -= dt;
      if (p.life > 0) alive.push(p);
    }
    return alive;
  }

  function draw(ctx, particles) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.type === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
  }

  const VFX = { spawnBrickBreak, spawnBulletHit, update, draw };

  root.BH = root.BH || {};
  root.BH.VFX = VFX;
  if (inNode) module.exports = VFX;
})(typeof window !== 'undefined' ? window : globalThis);
