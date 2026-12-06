(function (root) {
  const inNode = typeof module !== 'undefined' && module.exports;
  const C = inNode ? require('./constants.js') : root.BH.Constants;
  const Formula = inNode ? require('./formula.js') : root.BH.Formula;
  const Trajectory = inNode ? require('./trajectory.js') : root.BH.Trajectory;
  const Terrain = inNode ? require('./terrain.js') : root.BH.Terrain;
  const Game = inNode ? require('./game.js') : root.BH.Game;

  const Combat = {
    takeTurn(state, formulaText) {
      const compiled = Formula.compile(formulaText);
      if (!compiled.ok) {
        return { ok: false, error: compiled.error };
      }

      state.shotCount += 1;

      const shooterDef = state.players[state.turn];
      const opponentDef = state.players[1 - state.turn];

      const shooterCol = state.terrain.columns[shooterDef.columnIndex];
      const opponentCol = state.terrain.columns[opponentDef.columnIndex];

      const shooterPos = {
        x: shooterDef.columnIndex * C.BLOCK_SIZE + C.BLOCK_SIZE / 2,
        y: Terrain.characterCenterY(shooterCol),
        columnIndex: shooterDef.columnIndex
      };
      const opponentPos = {
        x: opponentDef.columnIndex * C.BLOCK_SIZE + C.BLOCK_SIZE / 2,
        y: Terrain.characterCenterY(opponentCol),
        columnIndex: opponentDef.columnIndex
      };

      const { outcome, path, hitColumnIndex } = Trajectory.resolveShot(
        compiled.fn,
        shooterPos,
        opponentPos,
        state.terrain,
        shooterDef.direction
      );

      let gameOver;
      if (outcome === 'hit') {
        gameOver = Game.declareWinner(state, shooterDef.id);
      } else {
        if (outcome === 'blocked' && hitColumnIndex !== null) {
          Terrain.destroyTopBlock(state.terrain, hitColumnIndex);
        }
        Game.endTurn(state);
        gameOver = false;
      }

      return { ok: true, outcome, path, gameOver };
    }
  };

  root.BH = root.BH || {};
  root.BH.Combat = Combat;
  if (inNode) module.exports = Combat;
})(typeof window !== 'undefined' ? window : globalThis);