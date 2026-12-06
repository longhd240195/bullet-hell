(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  function makePlatformColumn() {
    return {
      height: C.PLATFORM_COLUMN_HEIGHT,
      destructible: false,
      blockTextures: Array(C.PLATFORM_COLUMN_HEIGHT).fill('block_brick')
    };
  }

  function makeMiddleColumn(rng) {
    const height = C.MIN_STACK_HEIGHT + Math.floor(rng() * (C.MAX_STACK_HEIGHT - C.MIN_STACK_HEIGHT + 1));
    const blockTextures = [];
    for (let b = 0; b < height; b++) {
      blockTextures.push(C.BLOCK_TEXTURES[Math.floor(rng() * C.BLOCK_TEXTURES.length)]);
    }
    return { height, destructible: true, blockTextures };
  }

  function platformColumnIndexes() {
    return C.PLAYER_DEFS.map((p) => p.columnIndex);
  }

  function makeEmptyColumn() {
    return { height: 0, destructible: false, blockTextures: [] };
  }

  const Terrain = {
    generate(rng) {
      const platforms = platformColumnIndexes();
      const leftPlat = Math.min(...platforms);
      const rightPlat = Math.max(...platforms);
      const columns = [];
      for (let i = 0; i < C.TERRAIN_COLUMNS; i++) {
        if (i === leftPlat || i === rightPlat) {
          columns.push(makePlatformColumn());
        } else if (i > leftPlat && i < rightPlat) {
          columns.push(makeMiddleColumn(rng));
        } else {
          columns.push(makeEmptyColumn());
        }
      }
      return { columns };
    },

    topY(column) {
      return C.GROUND_Y - column.height * C.BLOCK_SIZE;
    },

    characterCenterY(column) {
      return C.GROUND_Y - column.height * C.BLOCK_SIZE - C.CHARACTER_DRAW_SIZE / 2;
    },

    destroyTopBlock(state, columnIndex) {
      const col = state.columns[columnIndex];
      if (!col.destructible || col.height === 0) {
        return false;
      }
      col.height -= 1;
      col.blockTextures.pop();
      return true;
    }
  };

  root.BH = root.BH || {};
  root.BH.Terrain = Terrain;
  if (typeof module !== 'undefined' && module.exports) module.exports = Terrain;
})(typeof window !== 'undefined' ? window : globalThis);