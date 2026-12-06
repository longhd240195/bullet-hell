(function (root) {
  const images = {};

  function loadAll(onReady) {
    const manifest = root.BH.Manifest;
    const sheetNames = Object.keys(manifest.sheets);
    let loaded = 0;
    sheetNames.forEach((name) => {
      const img = new Image();
      img.onload = () => {
        loaded += 1;
        if (loaded === sheetNames.length) onReady();
      };
      img.src = manifest.sheets[name].path;
      images[name] = img;
    });
  }

  function draw(ctx, name, x, y, size, alpha) {
    const sprite = root.BH.Manifest.sprites[name];
    const image = images[sprite.sheet];
    const drawAlpha = alpha === undefined ? 1 : alpha;
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = drawAlpha;
    ctx.drawImage(
      image,
      sprite.x,
      sprite.y,
      sprite.w,
      sprite.h,
      x - size / 2,
      y - size / 2,
      size,
      size
    );
    ctx.globalAlpha = prevAlpha;
  }

  const SpriteSheet = { loadAll, draw };

  root.BH = root.BH || {};
  root.BH.SpriteSheet = SpriteSheet;
})(typeof window !== 'undefined' ? window : globalThis);