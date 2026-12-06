(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;
  const Vector = (typeof module !== 'undefined' && module.exports) ? require('./vector.js') : root.BH.Vector;

  function create() {
    return {
      x: C.CANVAS_WIDTH / 2,
      y: C.CANVAS_HEIGHT / 2,
      hp: C.PLAYER_MAX_HP,
      invincibleTimer: 0,
      fireTimer: 0,
      shieldTimer: 0,
      speedBoostTimer: 0
    };
  }

  function update(state, inputState, dt, bounds) {
    let dir;
    if (inputState.moveVector) {
      dir = inputState.moveVector;
    } else {
      dir = { x: 0, y: 0 };
      if (inputState.up) dir.y -= 1;
      if (inputState.down) dir.y += 1;
      if (inputState.left) dir.x -= 1;
      if (inputState.right) dir.x += 1;
      if (dir.x !== 0 || dir.y !== 0) dir = Vector.normalize(dir);
    }

    const currentSpeed = state.speedBoostTimer > 0 ? C.PLAYER_SPEED * C.SPEED_BOOST_MULTIPLIER : C.PLAYER_SPEED;
    state.x += dir.x * currentSpeed * dt;
    state.y += dir.y * currentSpeed * dt;

    state.x = Math.min(Math.max(state.x, C.PLAYER_RADIUS), bounds.width - C.PLAYER_RADIUS);
    state.y = Math.min(Math.max(state.y, C.PLAYER_RADIUS), bounds.height - C.PLAYER_RADIUS);

    state.invincibleTimer = Math.max(0, state.invincibleTimer - dt);
    state.fireTimer = Math.max(0, state.fireTimer - dt);
    state.shieldTimer = Math.max(0, state.shieldTimer - dt);
    state.speedBoostTimer = Math.max(0, state.speedBoostTimer - dt);

    return state;
  }

  function aimAngle(state, inputState) {
    if (inputState.aimVector) {
      return Math.atan2(inputState.aimVector.y, inputState.aimVector.x);
    }
    return Math.atan2(inputState.mouseY - state.y, inputState.mouseX - state.x);
  }

  function shouldFlash(state) {
    if (state.invincibleTimer <= 0) return false;
    return Math.floor(state.invincibleTimer / C.FLASH_INTERVAL) % 2 === 1;
  }

  const Player = { create, update, aimAngle, shouldFlash };

  root.BH = root.BH || {};
  root.BH.Player = Player;
  if (typeof module !== 'undefined' && module.exports) module.exports = Player;
})(typeof window !== 'undefined' ? window : globalThis);
