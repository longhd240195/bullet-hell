(function (root) {
  const inNode = typeof module !== 'undefined' && module.exports;
  const Constants = inNode ? require('./constants.js') : root.BP.Constants;
  const Shapes = inNode ? require('./shapes.js') : root.BP.Shapes;

  function canvasPoint(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  // Raw cell coordinates for a pixel, with no bounds check (may be negative
  // or >= GRID_SIZE — callers decide what that means, e.g. Grid.canPlace).
  function pixelToCellRaw(x, y) {
    return {
      row: Math.floor((y - Constants.GRID_MARGIN) / Constants.CELL_SIZE),
      col: Math.floor((x - Constants.GRID_MARGIN) / Constants.CELL_SIZE)
    };
  }

  function pixelToCell(x, y) {
    const { row, col } = pixelToCellRaw(x, y);
    if (row < 0 || row >= Constants.GRID_SIZE || col < 0 || col >= Constants.GRID_SIZE) return null;
    return { row, col };
  }

  // Which tray slot index (0..TRAY_COUNT-1) a pixel falls in, or null.
  function traySlotAt(x, y) {
    if (y < Constants.TRAY_TOP || y > Constants.TRAY_TOP + Constants.TRAY_SLOT_SIZE) return null;
    const relX = x - Constants.TRAY_LEFT;
    if (relX < 0) return null;
    const stride = Constants.TRAY_SLOT_SIZE + Constants.TRAY_GAP;
    const index = Math.floor(relX / stride);
    if (index < 0 || index >= Constants.TRAY_COUNT) return null;
    const posInSlot = relX - index * stride;
    if (posInSlot > Constants.TRAY_SLOT_SIZE) return null;
    return index;
  }

  // Grid origin (row, col) a dragged shape would land on if its bounding
  // box is centered under pointer (x, y) in canvas pixels. Not bounds
  // checked — pass to Grid.canPlace to validate.
  function computeDropOrigin(x, y, shape) {
    const box = Shapes.boundingBox(shape);
    const topLeftX = x - (box.width * Constants.CELL_SIZE) / 2;
    const topLeftY = y - (box.height * Constants.CELL_SIZE) / 2;
    return pixelToCellRaw(topLeftX, topLeftY);
  }

  const Input = { canvasPoint, pixelToCellRaw, pixelToCell, traySlotAt, computeDropOrigin };

  root.BP = root.BP || {};
  root.BP.Input = Input;
  if (typeof module !== 'undefined' && module.exports) module.exports = Input;
})(typeof window !== 'undefined' ? window : globalThis);
