(function () {
  const C = BH.Constants;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const bounds = { width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT };

  BH.Input.attach(canvas);
  const player = BH.Player.create();
  const bullets = [];

  let lastTime = null;

  function updatePlayerFiring(dt) {
    if (BH.Input.state.firing && player.fireTimer <= 0) {
      const speed = C.PLAYER_BULLET_SPEED;
      const cooldown = player.speedBoostTimer > 0 ? C.PLAYER_FIRE_COOLDOWN / C.FIRE_RATE_BOOST_MULTIPLIER : C.PLAYER_FIRE_COOLDOWN;
      const target = { x: BH.Input.state.mouseX, y: BH.Input.state.mouseY };
      const vel = BH.Patterns.aimed(player, target, speed);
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
      BH.SpriteSheet.draw(ctx, b.spriteName, b.x, b.y, 0);
    }
  }

  function frame(timestamp) {
    const dt = lastTime === null ? 0 : (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    BH.Player.update(player, BH.Input.state, dt, bounds);
    updatePlayerFiring(dt);
    updateBullets(dt);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBullets();
    BH.SpriteSheet.draw(ctx, 'player_tank', player.x, player.y, BH.Player.aimAngle(player, BH.Input.state));

    requestAnimationFrame(frame);
  }

  BH.SpriteSheet.loadAll(() => {
    requestAnimationFrame(frame);
  });
})();
