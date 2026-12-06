(function (root) {
  const inNode = typeof module !== 'undefined' && module.exports;
  const Grid = inNode ? require('./grid.js') : root.BP.Grid;
  const Shapes = inNode ? require('./shapes.js') : root.BP.Shapes;
  const Constants = inNode ? require('./constants.js') : root.BP.Constants;

  function fillTray(rng) {
    const tray = [];
    for (let i = 0; i < Constants.TRAY_COUNT; i++) {
      tray.push({
        shape: Shapes.pickRandomShape(rng),
        color: Shapes.pickRandomColor(Constants.BLOCK_COLORS, rng)
      });
    }
    return tray;
  }

  function createGame(rng) {
    const random = rng || Math.random;
    return {
      mode: 'playing',
      grid: Grid.createEmptyGrid(Constants.GRID_SIZE),
      tray: fillTray(random),
      score: 0,
      rng: random
    };
  }

  function trayShapes(tray) {
    return tray.filter((slot) => slot !== null).map((slot) => slot.shape);
  }

  // Idempotent: transitions mode at most once, reports whether it just did.
  function checkGameOver(state) {
    if (state.mode !== 'playing') return false;
    const shapes = trayShapes(state.tray);
    if (shapes.length > 0 && !Grid.anyPlacementExists(state.grid, shapes)) {
      state.mode = 'gameover';
      return true;
    }
    return false;
  }

  // Pure: returns a new state plus info about what happened, never mutates
  // the state passed in.
  function placePieceAt(state, trayIndex, row, col) {
    if (state.mode !== 'playing') {
      return { state, placed: false, clearedRows: [], clearedCols: [], linesCleared: 0 };
    }
    const slot = state.tray[trayIndex];
    if (!slot || !Grid.canPlace(state.grid, slot.shape, row, col)) {
      return { state, placed: false, clearedRows: [], clearedCols: [], linesCleared: 0 };
    }

    const gridBeforeClear = Grid.placePiece(state.grid, slot.shape, row, col, slot.color);
    const { rows, cols } = Grid.findCompletedLines(gridBeforeClear);
    const linesCleared = rows.length + cols.length;
    const grid = linesCleared > 0 ? Grid.clearLines(gridBeforeClear, rows, cols) : gridBeforeClear;

    let tray = state.tray.slice();
    tray[trayIndex] = null;
    if (tray.every((s) => s === null)) tray = fillTray(state.rng);

    const next = {
      mode: state.mode,
      grid,
      tray,
      score: state.score + linesCleared * Constants.SCORE_PER_LINE,
      rng: state.rng
    };
    checkGameOver(next);

    return {
      state: next,
      placed: true,
      clearedRows: rows,
      clearedCols: cols,
      linesCleared,
      gridBeforeClear
    };
  }

  const Game = { createGame, placePieceAt, checkGameOver, fillTray };

  root.BP = root.BP || {};
  root.BP.Game = Game;
  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
})(typeof window !== 'undefined' ? window : globalThis);
