(function (root) {
  const Constants = {
    GRID_SIZE: 7,
    CELL_SIZE: 56,
    GRID_MARGIN: 20,

    TRAY_COUNT: 3,
    TRAY_CELL_SIZE: 26,
    TRAY_SLOT_CELLS: 4, // largest shape bounding box is 4x4
    TRAY_GAP: 16,
    TRAY_TOP_GAP: 28,

    BLOCK_COLORS: ['orange', 'red', 'purple', 'green'],

    SCORE_PER_LINE: 1,

    CAR_DURATION_MS: 550,

    // card.js effects use this to size the car sprite relative to one grid cell
    CAR_SPRITE_SCALE: 1.6
  };

  Constants.CANVAS_WIDTH = Constants.GRID_MARGIN * 2 + Constants.GRID_SIZE * Constants.CELL_SIZE;

  const traySlotSize = Constants.TRAY_SLOT_CELLS * Constants.TRAY_CELL_SIZE;
  Constants.TRAY_SLOT_SIZE = traySlotSize;
  const trayTotalWidth = Constants.TRAY_COUNT * traySlotSize + (Constants.TRAY_COUNT - 1) * Constants.TRAY_GAP;
  Constants.TRAY_TOTAL_WIDTH = trayTotalWidth;
  Constants.TRAY_LEFT = (Constants.CANVAS_WIDTH - trayTotalWidth) / 2;
  Constants.TRAY_TOP = Constants.GRID_MARGIN + Constants.GRID_SIZE * Constants.CELL_SIZE + Constants.TRAY_TOP_GAP;
  Constants.CANVAS_HEIGHT = Constants.TRAY_TOP + traySlotSize + Constants.GRID_MARGIN;

  root.BP = root.BP || {};
  root.BP.Constants = Constants;
  if (typeof module !== 'undefined' && module.exports) module.exports = Constants;
})(typeof window !== 'undefined' ? window : globalThis);
