(function () {
  const C = BH.Constants;
  const Terrain = BH.Terrain;
  const Trajectory = BH.Trajectory;
  const Formula = BH.Formula;
  const Combat = BH.Combat;
  const VFX = BH.VFX;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const formulaInput = document.getElementById('formula-input');
  const fireButton = document.getElementById('fire-button');
  const turnLabel = document.getElementById('turn-label');
  const shotCounter = document.getElementById('shot-counter');
  const formulaError = document.getElementById('formula-error');
  const gameOverOverlay = document.getElementById('game-over-overlay');
  const gameOverWinner = document.getElementById('game-over-winner');
  const gameOverShots = document.getElementById('game-over-shots');
  const playAgainButton = document.getElementById('play-again-button');

  let state = BH.Game.create(Math.random);
  let activeAnimation = null;
  let previewPath = null;
  let effects = [];
  let lastFrameTime = 0;
  let rafId = 0;

  function columnCenterX(columnIndex) {
    return columnIndex * C.BLOCK_SIZE + C.BLOCK_SIZE / 2;
  }

  function pathPixelLength(path) {
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    }
    return total;
  }

  function turnLabelText(s) {
    const shape = s.players[s.turn].shape;
    const name = shape.charAt(0).toUpperCase() + shape.slice(1);
    return name + "'s turn";
  }

  function updateTurnLabel() {
    turnLabel.textContent = turnLabelText(state);
  }

  function updateShotCounter() {
    shotCounter.textContent = 'Shots: ' + state.shotCount;
  }

  function showFormulaError(message) {
    formulaError.textContent = message;
    formulaError.hidden = false;
  }

  function clearFormulaError() {
    formulaError.textContent = '';
    formulaError.hidden = true;
  }

  function shapeDisplayName(shape) {
    return shape.charAt(0).toUpperCase() + shape.slice(1);
  }

  function showGameOver(s) {
    const winner = s.players[s.winner];
    gameOverWinner.textContent = shapeDisplayName(winner.shape) + ' wins!';
    gameOverShots.textContent = 'Shots: ' + s.shotCount;
    gameOverOverlay.hidden = false;
  }

  function hideGameOver() {
    gameOverOverlay.hidden = true;
  }

  function shooterAndOpponentPositions(s) {
    const shooterDef = s.players[s.turn];
    const opponentDef = s.players[1 - s.turn];
    const shooterCol = s.terrain.columns[shooterDef.columnIndex];
    const opponentCol = s.terrain.columns[opponentDef.columnIndex];
    return {
      shooterDef,
      shooterPos: {
        x: columnCenterX(shooterDef.columnIndex),
        y: Terrain.characterCenterY(shooterCol),
        columnIndex: shooterDef.columnIndex
      },
      opponentPos: {
        x: columnCenterX(opponentDef.columnIndex),
        y: Terrain.characterCenterY(opponentCol),
        columnIndex: opponentDef.columnIndex
      }
    };
  }

  function updatePreview() {
    previewPath = null;
    if (state.mode !== 'playing' || activeAnimation) {
      return;
    }
    const text = formulaInput.value.trim();
    if (!text) {
      return;
    }
    const compiled = Formula.compile(text);
    if (!compiled.ok) {
      return;
    }
    const { shooterDef, shooterPos, opponentPos } = shooterAndOpponentPositions(state);
    const resolved = Trajectory.resolveShot(
      compiled.fn,
      shooterPos,
      opponentPos,
      state.terrain,
      shooterDef.direction
    );
    if (resolved.path && resolved.path.length > 0) {
      previewPath = resolved.path;
    }
  }

  function drawPreviewPath(path) {
    if (!path || path.length < 2) {
      return;
    }
    ctx.save();
    ctx.globalAlpha = C.PREVIEW_ALPHA;
    ctx.strokeStyle = '#ffeb3b';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function restartGame() {
    state = BH.Game.restart(state, Math.random);
    hideGameOver();
    formulaInput.value = '';
    clearFormulaError();
    previewPath = null;
    effects = [];
    updateTurnLabel();
    updateShotCounter();
    drawScene(null);
  }

  function drawScene(markerPoint) {
    ctx.clearRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);

    // Decorations intentionally omitted (DECORATION_COUNT = 0).

    const columns = activeAnimation ? activeAnimation.renderColumns : state.terrain.columns;
    for (let colIndex = 0; colIndex < columns.length; colIndex++) {
      const col = columns[colIndex];
      const cx = columnCenterX(colIndex);
      for (let b = 0; b < col.height; b++) {
        const cy = C.GROUND_Y - (b + 0.5) * C.BLOCK_SIZE;
        BH.SpriteSheet.draw(ctx, col.blockTextures[b], cx, cy, C.BLOCK_SIZE);
      }
    }

    for (let p = 0; p < state.players.length; p++) {
      const player = state.players[p];
      const col = columns[player.columnIndex];
      const x = columnCenterX(player.columnIndex);
      const y = Terrain.characterCenterY(col);
      BH.SpriteSheet.draw(ctx, player.sprite, x, y, C.CHARACTER_DRAW_SIZE);
    }

    if (!activeAnimation) {
      drawPreviewPath(previewPath);
    }

    if (markerPoint) {
      ctx.fillStyle = '#ffeb3b';
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(markerPoint.x, markerPoint.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (effects.length > 0) {
      VFX.draw(ctx, effects);
    }
  }

  function onShotResolved(result) {
    const impactPoint = result.path[result.path.length - 1];
    if (result.outcome === 'blocked') {
      effects = effects.concat(VFX.spawnBrickBreak(impactPoint.x, impactPoint.y));
    } else if (result.outcome === 'hit') {
      effects = effects.concat(VFX.spawnBulletHit(impactPoint.x, impactPoint.y));
    }
    if (result.gameOver) {
      showGameOver(state);
      return;
    }
    updateTurnLabel();
    updatePreview();
  }

  function tryFire() {
    if (state.mode !== 'playing' || activeAnimation) {
      return;
    }
    const value = formulaInput.value;
    const preShotColumns = state.terrain.columns.map(function (col) {
      return { height: col.height, destructible: col.destructible, blockTextures: col.blockTextures.slice() };
    });
    const result = Combat.takeTurn(state, value);
    if (!result.ok) {
      showFormulaError(result.error);
      return;
    }
    clearFormulaError();
    formulaInput.value = '';
    previewPath = null;
    updateShotCounter();
    const length = pathPixelLength(result.path);
    const durationSec = length > 0 ? length / C.SHOT_TRACE_SPEED_PX_PER_SEC : 0;
    activeAnimation = {
      path: result.path,
      elapsed: 0,
      durationSec,
      renderColumns: preShotColumns,
      afterward: function () {
        onShotResolved(result);
      }
    };
  }

  function frame(now) {
    if (!lastFrameTime) {
      lastFrameTime = now;
    }
    const dt = Math.min((now - lastFrameTime) / 1000, 1 / 30);
    lastFrameTime = now;

    let markerPoint = null;
    if (activeAnimation) {
      activeAnimation.elapsed += dt;
      let progress = 1;
      if (activeAnimation.durationSec > 0) {
        progress = Math.min(1, activeAnimation.elapsed / activeAnimation.durationSec);
      }
      markerPoint = activeAnimation.path.length > 0 ? Trajectory.pointAtProgress(activeAnimation.path, progress) : null;
      if (progress >= 1) {
        const afterward = activeAnimation.afterward;
        activeAnimation = null;
        afterward();
      }
    }

    if (effects.length > 0) {
      effects = VFX.update(effects, dt);
    }

    drawScene(markerPoint);
    rafId = requestAnimationFrame(frame);
  }

  fireButton.addEventListener('click', tryFire);
  playAgainButton.addEventListener('click', restartGame);
  formulaInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      tryFire();
    }
  });
  formulaInput.addEventListener('input', updatePreview);

  BH.SpriteSheet.loadAll(function () {
    updateTurnLabel();
    updateShotCounter();
    updatePreview();
    drawScene(null);
    rafId = requestAnimationFrame(frame);
  });
})();
