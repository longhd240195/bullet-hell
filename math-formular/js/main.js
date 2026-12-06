(function () {
  const C = BH.Constants;
  const Terrain = BH.Terrain;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  function columnCenterX(columnIndex) {
    return columnIndex * C.BLOCK_SIZE + C.BLOCK_SIZE / 2;
  }

  function renderStatic(state) {
    ctx.clearRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);

    for (let i = 0; i < state.decorations.length; i++) {
      const deco = state.decorations[i];
      BH.SpriteSheet.draw(ctx, deco.sprite, deco.x, deco.y, 64, C.DECORATION_ALPHA);
    }

    const columns = state.terrain.columns;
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
      const y = Terrain.topY(col) - C.CHARACTER_DRAW_SIZE / 2;
      BH.SpriteSheet.draw(ctx, player.sprite, x, y, C.CHARACTER_DRAW_SIZE);
    }
  }

  const state = BH.Game.create(Math.random);
  BH.SpriteSheet.loadAll(() => renderStatic(state));
})();