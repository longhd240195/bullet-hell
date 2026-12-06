(function (root) {
  function createEmptyGrid(size) {
    const grid = [];
    for (let r = 0; r < size; r++) {
      grid.push(new Array(size).fill(null));
    }
    return grid;
  }

  function cloneGrid(grid) {
    return grid.map((row) => row.slice());
  }

  function canPlace(grid, shape, originRow, originCol) {
    const size = grid.length;
    for (const [dr, dc] of shape) {
      const r = originRow + dr;
      const c = originCol + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) return false;
      if (grid[r][c] !== null) return false;
    }
    return true;
  }

  function placePiece(grid, shape, originRow, originCol, color) {
    const next = cloneGrid(grid);
    for (const [dr, dc] of shape) {
      next[originRow + dr][originCol + dc] = color;
    }
    return next;
  }

  function findCompletedLines(grid) {
    const size = grid.length;
    const rows = [];
    const cols = [];
    for (let r = 0; r < size; r++) {
      if (grid[r].every((cell) => cell !== null)) rows.push(r);
    }
    for (let c = 0; c < size; c++) {
      let full = true;
      for (let r = 0; r < size; r++) {
        if (grid[r][c] === null) { full = false; break; }
      }
      if (full) cols.push(c);
    }
    return { rows, cols };
  }

  function clearLines(grid, rows, cols) {
    const next = cloneGrid(grid);
    const rowSet = new Set(rows);
    const colSet = new Set(cols);
    const size = grid.length;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (rowSet.has(r) || colSet.has(c)) next[r][c] = null;
      }
    }
    return next;
  }

  function anyPlacementExists(grid, shapes) {
    const size = grid.length;
    for (const shape of shapes) {
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (canPlace(grid, shape, r, c)) return true;
        }
      }
    }
    return false;
  }

  const Grid = {
    createEmptyGrid,
    cloneGrid,
    canPlace,
    placePiece,
    findCompletedLines,
    clearLines,
    anyPlacementExists
  };

  root.BP = root.BP || {};
  root.BP.Grid = Grid;
  if (typeof module !== 'undefined' && module.exports) module.exports = Grid;
})(typeof window !== 'undefined' ? window : globalThis);
