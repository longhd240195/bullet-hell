(function (root) {
  const inNode = typeof module !== 'undefined' && module.exports;
  const C = inNode ? require('./constants.js') : root.BH.Constants;
  const Terrain = inNode ? require('./terrain.js') : root.BH.Terrain;
  const Decorations = inNode ? require('./decorations.js') : root.BH.Decorations;

  const Game = {
    create(rng) {
      return {
        mode: 'playing',
        turn: 0,
        shotCount: 0,
        winner: null,
        players: structuredClone(C.PLAYER_DEFS),
        terrain: Terrain.generate(rng),
        decorations: Decorations.generate(rng)
      };
    },

    endTurn(state) {
      if (state.mode === 'playing') {
        state.turn = 1 - state.turn;
      }
    },

    declareWinner(state, playerId) {
      if (state.mode !== 'playing') {
        return false;
      }
      state.mode = 'gameover';
      state.winner = playerId;
      return true;
    },

    restart(_state, rng) {
      return Game.create(rng);
    }
  };

  root.BH = root.BH || {};
  root.BH.Game = Game;
  if (inNode) module.exports = Game;
})(typeof window !== 'undefined' ? window : globalThis);