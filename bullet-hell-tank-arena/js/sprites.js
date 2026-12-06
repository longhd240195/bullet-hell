(function (root) {
  const images = {};
  const tintedCache = {};

  function loadAll(onReady) {
    const manifest = root.BH.Manifest;
    const sheetNames = Object.keys(manifest.sheets);
    let loaded = 0;
    sheetNames.forEach((name) => {
      const img = new Image();
      img.onload = () => {
        loaded++;
        if (loaded === sheetNames.length) onReady();
      };
      img.src = manifest.sheets[name].path;
      images[name] = img;
    });
  }

  function tintedSource(name, sprite, tint) {
    const key = name + '|' + tint;
    const cached = tintedCache[key];
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = sprite.w;
    canvas.height = sprite.h;
    const tintCtx = canvas.getContext('2d');
    tintCtx.drawImage(images[sprite.sheet], sprite.x, sprite.y, sprite.w, sprite.h, 0, 0, sprite.w, sprite.h);
    tintCtx.globalCompositeOperation = 'source-atop';
    tintCtx.fillStyle = tint;
    tintCtx.fillRect(0, 0, sprite.w, sprite.h);
    tintedCache[key] = canvas;
    return canvas;
  }

  function draw(ctx, name, x, y, angleRad, tint, scale) {
    const sprite = root.BH.Manifest.sprites[name];
    let source = images[sprite.sheet];
    let sx = sprite.x, sy = sprite.y;

    if (tint) {
      source = tintedSource(name, sprite, tint);
      sx = 0; sy = 0;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad || 0);
    ctx.scale(scale || 1, scale || 1);
    ctx.drawImage(source, sx, sy, sprite.w, sprite.h, -sprite.w / 2, -sprite.h / 2, sprite.w, sprite.h);
    ctx.restore();
  }

  const SpriteSheet = { loadAll, draw };

  root.BH = root.BH || {};
  root.BH.SpriteSheet = SpriteSheet;
})(typeof window !== 'undefined' ? window : globalThis);
