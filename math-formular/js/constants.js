(function (root) {
  const Constants = {
    CANVAS_WIDTH: 900,
    CANVAS_HEIGHT: 600,
    GROUND_Y: 560,
    BLOCK_SIZE: 60,
    TERRAIN_COLUMNS: 15,
    PLATFORM_COLUMN_HEIGHT: 4,
    MIN_STACK_HEIGHT: 1,
    MAX_STACK_HEIGHT: 6,
    CHARACTER_RADIUS: 24,
    CHARACTER_DRAW_SIZE: 72,
    PIXELS_PER_UNIT: 40,
    SAMPLE_STEP_PX: 4,
    MAX_SAMPLES: 5000,
    ARENA_MARGIN_PX: 60,
    Y_MARGIN_PX: 600,
    DECORATION_COUNT: 0,
    DECORATION_ALPHA: 0.5,
    PREVIEW_ALPHA: 0.7,
    SHOT_TRACE_SPEED_PX_PER_SEC: 900,
    BLOCK_TEXTURES: ['block_brick', 'block_bars', 'block_hatch', 'block_plain'],
    DECORATION_POOL: ['deco_cloud', 'deco_tree', 'deco_castle', 'deco_mountain', 'deco_pine', 'deco_heart', 'deco_gem', 'deco_flag'],
    PLAYER_DEFS: [
      { id: 0, shape: 'circle', sprite: 'face_circle_orange', columnIndex: 2, direction: 1 },
      { id: 1, shape: 'square', sprite: 'face_square_purple', columnIndex: 12, direction: -1 }
    ]
  };

  root.BH = root.BH || {};
  root.BH.Constants = Constants;
  if (typeof module !== 'undefined' && module.exports) module.exports = Constants;
})(typeof window !== 'undefined' ? window : globalThis);
