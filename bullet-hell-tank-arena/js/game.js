(function (root) {
  function create() {
    return { mode: 'playing', score: 0 };
  }

  function isGameOver(hp) {
    return hp <= 0;
  }

  function addScore(state, points) {
    state.score += points;
  }

  function checkGameOver(state, hp) {
    if (state.mode === 'playing' && isGameOver(hp)) {
      state.mode = 'gameover';
      return true;
    }
    return false;
  }

  function reset() {
    return { mode: 'playing', score: 0 };
  }

  const Game = { create, isGameOver, addScore, reset, checkGameOver };

  root.BH = root.BH || {};
  root.BH.Game = Game;
  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
})(typeof window !== 'undefined' ? window : globalThis);
