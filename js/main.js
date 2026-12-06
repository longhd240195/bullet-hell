(function () {
  BH.Input.attach(document.getElementById('game'));
  BH.SpriteSheet.loadAll(() => {
    const ctx = document.getElementById('game').getContext('2d');
    BH.SpriteSheet.draw(ctx, 'player_tank', 480, 360, 0);
  });
})();
