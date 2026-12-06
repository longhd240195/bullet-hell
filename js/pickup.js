(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  function maybeDrop(x, y, rng) {
    if (rng() >= C.PICKUP_DROP_CHANCE) return null;
    const roll = rng();
    const type = roll < 1 / 3 ? 'heal' : roll < 2 / 3 ? 'shield' : 'speed';
    return { type, x, y, radius: C.PICKUP_RADIUS };
  }

  function applyEffect(type, playerState) {
    if (type === 'heal') {
      playerState.hp = Math.min(playerState.hp + 1, C.PLAYER_MAX_HP);
    } else if (type === 'shield') {
      playerState.shieldTimer = C.SHIELD_DURATION;
    } else if (type === 'speed') {
      playerState.speedBoostTimer = C.SPEED_BOOST_DURATION;
    }
  }

  const Pickup = { maybeDrop, applyEffect };

  root.BH = root.BH || {};
  root.BH.Pickup = Pickup;
  if (typeof module !== 'undefined' && module.exports) module.exports = Pickup;
})(typeof window !== 'undefined' ? window : globalThis);
