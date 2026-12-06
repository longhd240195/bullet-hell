(function () {
  const C = BH.Constants;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const bounds = { width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT };

  BH.Input.attach(canvas);
  const scenery = BH.Scenery.generate(bounds, C.SCENERY_PROP_COUNT, Math.random);
  const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  let player, bullets, enemies, particles, pickups, spawnerState, game;

  function resetWorld() {
    player = BH.Player.create();
    bullets = [];
    enemies = [];
    particles = [];
    pickups = [];
    spawnerState = BH.Spawner.create();
    game = BH.Game.create();
  }

  resetWorld();

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && game.mode === 'gameover') resetWorld();
  });
  window.addEventListener('mousedown', () => {
    if (game.mode === 'gameover') resetWorld();
  });
  window.addEventListener('touchstart', () => {
    if (game.mode === 'gameover') resetWorld();
  });

  let lastTime = null;

  function updatePlayerFiring(dt) {
    if (BH.Input.state.firing && player.fireTimer <= 0) {
      const speed = C.PLAYER_BULLET_SPEED;
      const cooldown = player.speedBoostTimer > 0 ? C.PLAYER_FIRE_COOLDOWN / C.FIRE_RATE_BOOST_MULTIPLIER : C.PLAYER_FIRE_COOLDOWN;
      const angle = BH.Player.aimAngle(player, BH.Input.state);
      const vel = BH.Vector.fromAngle(angle, speed);
      bullets.push(BH.Bullet.spawn('player', player.x, player.y, vel, C.PLAYER_BULLET_DAMAGE, 'bullet_player'));
      player.fireTimer = cooldown;
    }
  }

  function updateBullets(dt) {
    for (const b of bullets) BH.Bullet.update(b, dt);
    for (let i = bullets.length - 1; i >= 0; i--) {
      if (BH.Bullet.isOffscreen(bullets[i], bounds)) bullets.splice(i, 1);
    }
  }

  function drawBullets() {
    for (const b of bullets) {
      BH.SpriteSheet.draw(ctx, b.spriteName, b.x, b.y, BH.Bullet.angle(b), BH.Bullet.tintFor(b));
    }
  }

  function updateSpawner(dt) {
    const spawns = BH.Spawner.update(spawnerState, dt, bounds, Math.random);
    for (const s of spawns) {
      enemies.push(BH.Enemy.create(s.archetype, s.x, s.y));
    }
  }

  function updateEnemies(dt) {
    for (const e of enemies) {
      BH.Enemy.update(e, player, dt);
      if (BH.Enemy.wantsToFire(e)) {
        const shots = BH.Enemy.fireBullets(e, player);
        for (const shot of shots) {
          bullets.push(BH.Bullet.spawn('enemy', e.x, e.y, shot.velocity, C.ENEMY_BULLET_DAMAGE, shot.spriteName));
        }
        e.fireTimer = BH.Enemy.archetypes[e.name].fireCooldown;
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (BH.Enemy.isOffscreen(enemies[i], bounds, C.ENEMY_OFFSCREEN_MARGIN)) enemies.splice(i, 1);
    }
  }

  function drawEnemies() {
    for (const e of enemies) {
      const angle = BH.Enemy.facingAngle(e);
      if (e.name === 'heli') {
        BH.SpriteSheet.draw(ctx, 'enemy_heli_body', e.x, e.y, angle, C.ENEMY_TINT, C.UNIT_SPRITE_SCALE, 'additive');
        BH.SpriteSheet.draw(ctx, 'enemy_heli_rotor', e.x, e.y, e.elapsed * 10, C.ENEMY_TINT, C.UNIT_SPRITE_SCALE, 'additive');
      } else {
        BH.SpriteSheet.draw(ctx, 'enemy_' + e.name, e.x, e.y, angle, C.ENEMY_TINT, C.UNIT_SPRITE_SCALE, 'additive');
      }
    }
  }

  function drawPlayer() {
    if (player.shieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#66ccff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, C.PLAYER_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (BH.Player.shouldFlash(player)) return;
    BH.SpriteSheet.draw(ctx, 'player_tank', player.x, player.y, BH.Player.aimAngle(player, BH.Input.state) + Math.PI / 2, C.PLAYER_TINT, C.UNIT_SPRITE_SCALE, 'additive');
  }

  function drawStick(zone) {
    const r = C.TOUCH_STICK_VISUAL_RADIUS;
    const anchor = BH.Input.stickAnchor(zone);
    let knobX = anchor.x, knobY = anchor.y;

    for (const id in BH.Input.activeTouches) {
      const touch = BH.Input.activeTouches[id];
      if (touch.zone !== zone) continue;
      const dx = touch.current.x - anchor.x;
      const dy = touch.current.y - anchor.y;
      const dist = Math.min(Math.hypot(dx, dy), r);
      const angle = Math.atan2(dy, dx);
      knobX = anchor.x + Math.cos(angle) * dist;
      knobY = anchor.y + Math.sin(angle) * dist;
      break;
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(knobX, knobY, r / 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTouchControls() {
    if (!isTouchDevice) return;
    drawStick('move');
    drawStick('aim');
  }

  function drawWorld() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of scenery) BH.SpriteSheet.draw(ctx, s.name, s.x, s.y, 0);
    for (const p of pickups) BH.SpriteSheet.draw(ctx, 'pickup_' + p.type, p.x, p.y, 0);
    drawPlayer();
    drawEnemies();
    drawBullets();
    for (const p of particles) BH.SpriteSheet.draw(ctx, p.spriteName, p.x, p.y, 0, null, p.scale);
    BH.Hud.draw(ctx, player, game.score);
    drawTouchControls();
  }

  function drawGameOverOverlay() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over — Score: ' + game.score + ' — press R to restart', canvas.width / 2, canvas.height / 2);
    ctx.textAlign = 'left';
  }

  function frame(timestamp) {
    const rawDt = lastTime === null ? 0 : (timestamp - lastTime) / 1000;
    const dt = Math.min(rawDt, C.MAX_DT);
    lastTime = timestamp;

    if (game.mode === 'playing') {
      BH.Player.update(player, BH.Input.state, dt, bounds);
      updatePlayerFiring(dt);
      updateSpawner(dt);
      updateEnemies(dt);
      updateBullets(dt);
      const deathEvents = BH.Combat.resolve(player, bullets, enemies, dt);
      for (let i = bullets.length - 1; i >= 0; i--) {
        if (!bullets[i].alive) {
          particles.push(...BH.Particles.spawnHitSpark(bullets[i].x, bullets[i].y));
          bullets.splice(i, 1);
        }
      }

      for (const death of deathEvents) {
        particles.push(...BH.Particles.spawnExplosion(death.x, death.y));
        const drop = BH.Pickup.maybeDrop(death.x, death.y, Math.random);
        if (drop) pickups.push(drop);
        BH.Game.addScore(game, 10);
      }
      for (const p of particles) BH.Particles.update(p, dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        if (BH.Particles.isDead(particles[i])) particles.splice(i, 1);
      }

      for (let i = pickups.length - 1; i >= 0; i--) {
        const pickup = pickups[i];
        if (BH.Collision.circlesOverlap({ x: player.x, y: player.y, radius: C.PLAYER_RADIUS }, pickup)) {
          BH.Pickup.applyEffect(pickup.type, player);
          pickups.splice(i, 1);
        }
      }

      BH.Game.checkGameOver(game, player.hp);

      drawWorld();
    } else {
      drawWorld();
      drawGameOverOverlay();
    }

    requestAnimationFrame(frame);
  }

  BH.SpriteSheet.loadAll(() => {
    requestAnimationFrame(frame);
  });
})();
