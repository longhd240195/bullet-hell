(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const bounds = { width: BH.Constants.CANVAS_WIDTH, height: BH.Constants.CANVAS_HEIGHT };

  BH.Input.attach(canvas);
  const player = BH.Player.create();

  let lastTime = null;

  function frame(timestamp) {
    const dt = lastTime === null ? 0 : (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    BH.Player.update(player, BH.Input.state, dt, bounds);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    BH.SpriteSheet.draw(ctx, 'player_tank', player.x, player.y, BH.Player.aimAngle(player, BH.Input.state));

    requestAnimationFrame(frame);
  }

  BH.SpriteSheet.loadAll(() => {
    requestAnimationFrame(frame);
  });
})();
