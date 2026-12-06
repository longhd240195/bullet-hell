(function () {
  const C = window.BP.Constants;
  const Shapes = window.BP.Shapes;
  const Grid = window.BP.Grid;
  const Game = window.BP.Game;
  const Car = window.BP.Car;
  const Input = window.BP.Input;
  const Sprites = window.BP.SpriteSheet;

  // Source art (car.png) faces left by default; flip this if a different
  // car asset is dropped in and it turns out to face right instead.
  const CAR_FACES_LEFT = true;

  const canvas = document.getElementById('game');
  canvas.width = C.CANVAS_WIDTH;
  canvas.height = C.CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');

  const scoreValueEl = document.getElementById('score-value');
  const gameOverOverlay = document.getElementById('game-over-overlay');
  const gameOverScoreEl = document.getElementById('game-over-score');
  const playAgainButton = document.getElementById('play-again-button');

  let game = Game.createGame(Math.random);
  let carEffects = [];
  let drag = null; // { trayIndex, shape, color, x, y }

  function resetGame() {
    game = Game.createGame(Math.random);
    carEffects = [];
    gameOverOverlay.hidden = true;
  }

  playAgainButton.addEventListener('click', resetGame);

  function visualColorAt(row, col) {
    for (const run of carEffects) {
      const pos = run.axis === 'row' ? col : row;
      const onThisLine = run.axis === 'row' ? run.index === row : run.index === col;
      if (onThisLine && pos >= Car.collectedUpTo(run, C.GRID_SIZE)) return run.colors[pos];
    }
    return game.grid[row][col];
  }

  function cellCenter(row, col) {
    return {
      x: C.GRID_MARGIN + col * C.CELL_SIZE + C.CELL_SIZE / 2,
      y: C.GRID_MARGIN + row * C.CELL_SIZE + C.CELL_SIZE / 2
    };
  }

  function drawGrid() {
    for (let r = 0; r < C.GRID_SIZE; r++) {
      for (let c = 0; c < C.GRID_SIZE; c++) {
        const { x, y } = cellCenter(r, c);
        const color = visualColorAt(r, c);
        if (color) {
          Sprites.draw(ctx, Sprites.colorToSpriteName(color), x, y, C.CELL_SIZE - 2);
        } else {
          ctx.fillStyle = '#273144';
          ctx.fillRect(x - C.CELL_SIZE / 2 + 2, y - C.CELL_SIZE / 2 + 2, C.CELL_SIZE - 4, C.CELL_SIZE - 4);
        }
      }
    }
  }

  function drawDragGhost() {
    if (!drag) return;
    const origin = Input.computeDropOrigin(drag.x, drag.y, drag.shape);
    const valid = Grid.canPlace(game.grid, drag.shape, origin.row, origin.col);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = valid ? '#4caf7d' : '#c0506b';
    drag.shape.forEach(([dr, dc]) => {
      const r = origin.row + dr;
      const c = origin.col + dc;
      if (r < 0 || r >= C.GRID_SIZE || c < 0 || c >= C.GRID_SIZE) return;
      const { x, y } = cellCenter(r, c);
      ctx.fillRect(x - C.CELL_SIZE / 2 + 2, y - C.CELL_SIZE / 2 + 2, C.CELL_SIZE - 4, C.CELL_SIZE - 4);
    });
    ctx.globalAlpha = 1;
  }

  function drawPieceCells(shape, color, originX, originY, cellSize) {
    const box = Shapes.boundingBox(shape);
    const offsetX = ((C.TRAY_SLOT_CELLS - box.width) * cellSize) / 2;
    const offsetY = ((C.TRAY_SLOT_CELLS - box.height) * cellSize) / 2;
    shape.forEach(([dr, dc]) => {
      const x = originX + offsetX + dc * cellSize + cellSize / 2;
      const y = originY + offsetY + dr * cellSize + cellSize / 2;
      Sprites.draw(ctx, Sprites.colorToSpriteName(color), x, y, cellSize - 2);
    });
  }

  function drawTray() {
    const stride = C.TRAY_SLOT_SIZE + C.TRAY_GAP;
    game.tray.forEach((slot, i) => {
      const slotX = C.TRAY_LEFT + i * stride;
      const slotY = C.TRAY_TOP;
      ctx.fillStyle = '#202a38';
      ctx.fillRect(slotX, slotY, C.TRAY_SLOT_SIZE, C.TRAY_SLOT_SIZE);
      ctx.strokeStyle = '#3a4a5c';
      ctx.lineWidth = 1;
      ctx.strokeRect(slotX + 0.5, slotY + 0.5, C.TRAY_SLOT_SIZE - 1, C.TRAY_SLOT_SIZE - 1);
      if (slot && !(drag && drag.trayIndex === i)) {
        drawPieceCells(slot.shape, slot.color, slotX, slotY, C.TRAY_CELL_SIZE);
      }
    });
  }

  function drawCars() {
    carEffects.forEach((run) => {
      const pos = Car.carPosition(run, C.GRID_SIZE);
      const size = C.CELL_SIZE * C.CAR_SPRITE_SCALE;
      if (run.axis === 'row') {
        const { y } = cellCenter(run.index, 0);
        const x = C.GRID_MARGIN + pos * C.CELL_SIZE;
        const scaleX = CAR_FACES_LEFT ? -1 : 1;
        Sprites.draw(ctx, 'car', x, y, size, 0, scaleX, 1);
      } else {
        const { x } = cellCenter(0, run.index);
        const y = C.GRID_MARGIN + pos * C.CELL_SIZE;
        // Rotating a left-facing sprite -90rad (canvas' clockwise-positive
        // rotation) points its nose down the +y axis.
        const angle = CAR_FACES_LEFT ? -Math.PI / 2 : Math.PI / 2;
        Sprites.draw(ctx, 'car', x, y, size, angle, 1, 1);
      }
    });
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawDragGhost();
    drawCars();
    drawTray();
  }

  function updateHud() {
    scoreValueEl.textContent = String(game.score);
  }

  function spawnClearEffects(result) {
    result.clearedRows.forEach((r) => {
      Car.spawnRun(carEffects, 'row', r, result.gridBeforeClear[r].slice());
    });
    result.clearedCols.forEach((c) => {
      const colors = result.gridBeforeClear.map((row) => row[c]);
      Car.spawnRun(carEffects, 'col', c, colors);
    });
  }

  function showGameOverIfNeeded() {
    if (game.mode === 'gameover' && gameOverOverlay.hidden) {
      gameOverScoreEl.textContent = 'Score: ' + game.score;
      gameOverOverlay.hidden = false;
    }
  }

  function pointerDown(e) {
    const p = Input.canvasPoint(canvas, e.clientX, e.clientY);
    const slotIndex = Input.traySlotAt(p.x, p.y);
    if (slotIndex === null || game.mode !== 'playing') return;
    const slot = game.tray[slotIndex];
    if (!slot) return;
    drag = { trayIndex: slotIndex, shape: slot.shape, color: slot.color, x: p.x, y: p.y };
    canvas.setPointerCapture(e.pointerId);
  }

  function pointerMove(e) {
    if (!drag) return;
    const p = Input.canvasPoint(canvas, e.clientX, e.clientY);
    drag.x = p.x;
    drag.y = p.y;
  }

  function pointerUp() {
    if (!drag) return;
    const origin = Input.computeDropOrigin(drag.x, drag.y, drag.shape);
    if (Grid.canPlace(game.grid, drag.shape, origin.row, origin.col)) {
      const result = Game.placePieceAt(game, drag.trayIndex, origin.row, origin.col);
      if (result.placed) {
        game = result.state;
        spawnClearEffects(result);
        updateHud();
        showGameOverIfNeeded();
      }
    }
    drag = null;
  }

  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', () => { drag = null; });

  let lastTime = null;
  function loop(timestamp) {
    if (lastTime === null) lastTime = timestamp;
    const dt = Math.min(timestamp - lastTime, 1000 / 30);
    lastTime = timestamp;

    Car.update(carEffects, dt);
    render();

    requestAnimationFrame(loop);
  }

  Sprites.loadAll(() => {
    updateHud();
    requestAnimationFrame(loop);
  });
})();
