const assert = require('node:assert/strict');
const test = require('node:test');
const Combat = require('../js/combat.js');
const Enemy = require('../js/enemy.js');
const Player = require('../js/player.js');
const Bullet = require('../js/bullet.js');

test('a player bullet hits exactly one of two overlapping enemies, and is consumed', () => {
  const enemies = [Enemy.create('fighter', 100, 100), Enemy.create('fighter', 102, 100)];
  const bullets = [Bullet.spawn('player', 100, 100, {x:0,y:0}, 1, 'bullet_player')];
  const player = Player.create();
  Combat.resolve(player, bullets, enemies, 0.016);
  const hpSum = enemies[0].hp + (enemies[1] ? enemies[1].hp : 0);
  assert.equal(bullets[0].alive, false);
  assert.equal(hpSum, 2 + 2 - 1); // exactly one point of damage dealt in total
});

test('enemy bullet damages the player once, then i-frames block a second hit', () => {
  const player = Player.create();
  player.x = 100; player.y = 100;
  const b1 = Bullet.spawn('enemy', 100, 100, {x:0,y:0}, 1, 'bullet_enemy_round');
  Combat.resolve(player, [b1], [], 0.016);
  assert.equal(player.hp, 4);
  assert.ok(player.invincibleTimer > 0);
  const b2 = Bullet.spawn('enemy', 100, 100, {x:0,y:0}, 1, 'bullet_enemy_round');
  Combat.resolve(player, [b2], [], 0.016);
  assert.equal(player.hp, 4); // unchanged, still invincible
});

test('contact damage from an enemy applies and does not kill the enemy', () => {
  const player = Player.create();
  player.x = 100; player.y = 100;
  const enemies = [Enemy.create('fighter', 100, 100)];
  Combat.resolve(player, [], enemies, 0.016);
  assert.equal(player.hp, 4);
  assert.equal(enemies.length, 1);
});

test('player hp never goes below 0', () => {
  const player = Player.create();
  player.hp = 1; player.x = 0; player.y = 0; player.invincibleTimer = 0;
  const bullets = [Bullet.spawn('enemy', 0, 0, {x:0,y:0}, 99, 'bullet_enemy_round')];
  Combat.resolve(player, bullets, [], 0.016);
  assert.equal(player.hp, 0);
});

test('a dead enemy is removed and reported in the death-events array exactly once', () => {
  const enemies = [Enemy.create('fighter', 100, 100)];
  enemies[0].hp = 1;
  const bullets = [Bullet.spawn('player', 100, 100, {x:0,y:0}, 1, 'bullet_player')];
  const deaths = Combat.resolve(Player.create(), bullets, enemies, 0.016);
  assert.equal(enemies.length, 0);
  assert.deepEqual(deaths, [{x:100, y:100}]);
});

test('shieldTimer blocks damage the same way invincibleTimer does', () => {
  const player = Player.create();
  player.x = 0; player.y = 0; player.shieldTimer = 1.0;
  const b = Bullet.spawn('enemy', 0, 0, {x:0,y:0}, 1, 'bullet_enemy_round');
  Combat.resolve(player, [b], [], 0.016);
  assert.equal(player.hp, 5);
});
