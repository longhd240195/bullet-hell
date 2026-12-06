(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;
  const Vector = (typeof module !== 'undefined' && module.exports) ? require('./vector.js') : root.BH.Vector;
  const Patterns = (typeof module !== 'undefined' && module.exports) ? require('./patterns.js') : root.BH.Patterns;

  const archetypes = {
    fighter: { hp: 2, speed: 180, fireCooldown: 1.2 },
    bomber: { hp: 5, speed: 70, fireCooldown: 2.0 },
    interceptor: { hp: 2, speed: 220, fireCooldown: 0.7 },
    heli: { hp: 4, speed: 90, fireCooldown: 2.5 },
    gunboat: { hp: 6, speed: 60, fireCooldown: 1.8 }
  };

  function create(name, x, y) {
    let spawnX = x, spawnY = y;
    if (name === 'gunboat') {
      spawnX = Math.min(Math.max(x, C.GUNBOAT_PATROL_MIN_X), C.GUNBOAT_PATROL_MAX_X);
      spawnY = Math.min(Math.max(y, C.GUNBOAT_Y_MARGIN), C.CANVAS_HEIGHT - C.GUNBOAT_Y_MARGIN);
    }
    return {
      name, x: spawnX, y: spawnY,
      hp: archetypes[name].hp,
      spawnX, spawnY,
      elapsed: 0,
      fireTimer: archetypes[name].fireCooldown,
      holding: false,
      vx: archetypes[name].speed
    };
  }

  function isOffscreen(state, bounds, margin) {
    return state.x < -margin || state.x > bounds.width + margin ||
      state.y < -margin || state.y > bounds.height + margin;
  }

  function facingAngle(state) {
    if (state.name === 'gunboat') {
      return Math.atan2(0, state.vx) + Math.PI / 2;
    }
    if (state.name === 'heli' && !state.holding && state.holdPoint) {
      const toHold = Vector.sub(state.holdPoint, state);
      if (Vector.length(toHold) > 0) {
        return Math.atan2(toHold.y, toHold.x) + Math.PI / 2;
      }
    }
    if (state.heading) {
      return Math.atan2(state.heading.y, state.heading.x) + Math.PI / 2;
    }
    return Math.PI / 2;
  }

  function update(state, playerPos, dt) {
    const archetype = archetypes[state.name];
    const firstCall = state.elapsed === 0;

    if (state.name === 'fighter' || state.name === 'bomber') {
      if (firstCall) {
        state.heading = Vector.normalize(Vector.sub(playerPos, { x: state.spawnX, y: state.spawnY }));
      }
      state.x += state.heading.x * archetype.speed * dt;
      state.y += state.heading.y * archetype.speed * dt;
    } else if (state.name === 'interceptor') {
      if (firstCall) {
        state.heading = Vector.normalize(Vector.sub(playerPos, { x: state.spawnX, y: state.spawnY }));
      }
      const totalElapsed = state.elapsed + dt;
      const base = {
        x: state.spawnX + state.heading.x * archetype.speed * totalElapsed,
        y: state.spawnY + state.heading.y * archetype.speed * totalElapsed
      };
      const perp = { x: -state.heading.y, y: state.heading.x };
      const lateral = Math.sin(totalElapsed * 4) * 40;
      state.x = base.x + perp.x * lateral;
      state.y = base.y + perp.y * lateral;
    } else if (state.name === 'heli') {
      if (firstCall) {
        state.heading = Vector.normalize(Vector.sub(playerPos, { x: state.spawnX, y: state.spawnY }));
        state.holdPoint = {
          x: state.spawnX + state.heading.x * 150,
          y: state.spawnY + state.heading.y * 150
        };
      }
      if (!state.holding) {
        const toHold = Vector.sub(state.holdPoint, state);
        const dist = Vector.length(toHold);
        if (dist <= 10) {
          state.holding = true;
        } else {
          const step = Math.min(archetype.speed * dt, dist);
          const dir = Vector.normalize(toHold);
          state.x += dir.x * step;
          state.y += dir.y * step;
        }
      }
    } else if (state.name === 'gunboat') {
      state.x += state.vx * dt;
      if (state.x > C.GUNBOAT_PATROL_MAX_X) { state.x = C.GUNBOAT_PATROL_MAX_X; state.vx = -Math.abs(state.vx); }
      if (state.x < C.GUNBOAT_PATROL_MIN_X) { state.x = C.GUNBOAT_PATROL_MIN_X; state.vx = Math.abs(state.vx); }
      state.y = state.spawnY;
    }

    state.elapsed += dt;
    state.fireTimer -= dt;
  }

  function wantsToFire(state) {
    return state.fireTimer <= 0;
  }

  function fireBullets(state, playerPos) {
    const pos = { x: state.x, y: state.y };
    switch (state.name) {
      case 'fighter':
      case 'interceptor':
        return [{ velocity: Patterns.aimed(pos, playerPos, C.ENEMY_BULLET_SPEED), spriteName: 'bullet_enemy_round' }];
      case 'bomber':
        return Patterns.spread(pos, playerPos, C.ENEMY_BULLET_SPEED, 3, 30 * Math.PI / 180)
          .map((v) => ({ velocity: v, spriteName: 'bullet_enemy_rocket' }));
      case 'heli':
        return Patterns.circleBurst(C.ENEMY_BULLET_SPEED, 10)
          .map((v) => ({ velocity: v, spriteName: 'bullet_enemy_round' }));
      case 'gunboat':
        return Patterns.spread(pos, playerPos, C.ENEMY_BULLET_SPEED, 2, C.GUNBOAT_SHOT_SPREAD)
          .map((v) => ({ velocity: v, spriteName: 'bullet_enemy_round' }));
      default:
        return [];
    }
  }

  function applyDamage(state, dmg) {
    state.hp -= dmg;
  }

  function isDead(state) {
    return state.hp <= 0;
  }

  const Enemy = { archetypes, create, update, wantsToFire, fireBullets, applyDamage, isDead, isOffscreen, facingAngle };

  root.BH = root.BH || {};
  root.BH.Enemy = Enemy;
  if (typeof module !== 'undefined' && module.exports) module.exports = Enemy;
})(typeof window !== 'undefined' ? window : globalThis);
