(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  function heartsDisplay(hp, maxHp) {
    const filled = Math.max(0, Math.min(hp, maxHp));
    return { filled, empty: maxHp - filled };
  }

  function activePowerUpLabel(playerState) {
    if (playerState.shieldTimer > 0) return 'shield';
    if (playerState.speedBoostTimer > 0) return 'speed';
    return null;
  }

  function draw(ctx, playerState, score) {
    const SpriteSheet = root.BH.SpriteSheet;
    const boxX = C.HUD_MARGIN, boxY = C.HUD_MARGIN, boxW = 220, boxH = 48;

    SpriteSheet.draw(ctx, 'hud_corner', boxX, boxY, 0);
    SpriteSheet.draw(ctx, 'hud_corner', boxX + boxW, boxY, Math.PI / 2);
    SpriteSheet.draw(ctx, 'hud_corner', boxX + boxW, boxY + boxH, Math.PI);
    SpriteSheet.draw(ctx, 'hud_corner', boxX, boxY + boxH, -Math.PI / 2);

    const hearts = heartsDisplay(playerState.hp, C.PLAYER_MAX_HP);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.textBaseline = 'top';
    const heartsText = '♥'.repeat(hearts.filled) + '♡'.repeat(hearts.empty);
    ctx.fillText(heartsText, boxX + 12, boxY + 8);
    ctx.fillText('Score: ' + score, boxX + 12, boxY + 28);

    const powerUp = activePowerUpLabel(playerState);
    if (powerUp) {
      SpriteSheet.draw(ctx, 'pickup_' + powerUp, boxX + boxW - 20, boxY + boxH / 2, 0);
    }
  }

  const Hud = { heartsDisplay, activePowerUpLabel, draw };

  root.BH = root.BH || {};
  root.BH.Hud = Hud;
  if (typeof module !== 'undefined' && module.exports) module.exports = Hud;
})(typeof window !== 'undefined' ? window : globalThis);
