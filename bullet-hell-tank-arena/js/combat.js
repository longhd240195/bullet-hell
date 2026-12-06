(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;
  const Collision = (typeof module !== 'undefined' && module.exports) ? require('./collision.js') : root.BH.Collision;
  const Enemy = (typeof module !== 'undefined' && module.exports) ? require('./enemy.js') : root.BH.Enemy;

  function playerIsInvincible(player) {
    return player.invincibleTimer > 0 || player.shieldTimer > 0;
  }

  function damagePlayer(player, amount) {
    player.hp = Math.max(0, player.hp - amount);
    player.invincibleTimer = C.PLAYER_INVINCIBILITY_AFTER_HIT;
  }

  function resolve(player, bullets, enemies, dt) {
    for (const bullet of bullets) {
      if (!bullet.alive || bullet.owner !== 'player') continue;
      for (const enemy of enemies) {
        if (Collision.circlesOverlap(
          { x: bullet.x, y: bullet.y, radius: C.PLAYER_BULLET_RADIUS },
          { x: enemy.x, y: enemy.y, radius: C.ENEMY_RADIUS }
        )) {
          Enemy.applyDamage(enemy, bullet.damage);
          bullet.alive = false;
          break;
        }
      }
    }

    for (const bullet of bullets) {
      if (!bullet.alive || bullet.owner !== 'enemy') continue;
      if (Collision.circlesOverlap(
        { x: bullet.x, y: bullet.y, radius: C.ENEMY_BULLET_RADIUS },
        { x: player.x, y: player.y, radius: C.PLAYER_RADIUS }
      )) {
        bullet.alive = false;
        if (!playerIsInvincible(player)) {
          damagePlayer(player, bullet.damage);
        }
      }
    }

    for (const enemy of enemies) {
      if (Collision.circlesOverlap(
        { x: enemy.x, y: enemy.y, radius: C.ENEMY_RADIUS },
        { x: player.x, y: player.y, radius: C.PLAYER_RADIUS }
      )) {
        if (!playerIsInvincible(player)) {
          damagePlayer(player, C.ENEMY_CONTACT_DAMAGE);
        }
      }
    }

    const deathEvents = [];
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (Enemy.isDead(enemies[i])) {
        deathEvents.unshift({ x: enemies[i].x, y: enemies[i].y });
        enemies.splice(i, 1);
      }
    }

    return deathEvents;
  }

  const Combat = { resolve };

  root.BH = root.BH || {};
  root.BH.Combat = Combat;
  if (typeof module !== 'undefined' && module.exports) module.exports = Combat;
})(typeof window !== 'undefined' ? window : globalThis);
