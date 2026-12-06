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

  function tintedSource(name, sprite, tint, mode) {
    const tintMode = mode || 'replace';
    const key = name + '|' + tint + '|' + tintMode;
    const cached = tintedCache[key];
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = sprite.w;
    canvas.height = sprite.h;
    const tintCtx = canvas.getContext('2d');
    tintCtx.drawImage(images[sprite.sheet], sprite.x, sprite.y, sprite.w, sprite.h, 0, 0, sprite.w, sprite.h);

    if (tintMode === 'additive') {
      // Multiply = tint into white (light areas pick up the color, black stays black).
      const overlay = document.createElement('canvas');
      overlay.width = sprite.w;
      overlay.height = sprite.h;
      const octx = overlay.getContext('2d');
      octx.drawImage(canvas, 0, 0);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = tint;
      octx.fillRect(0, 0, sprite.w, sprite.h);
      tintCtx.globalCompositeOperation = 'multiply';
      tintCtx.drawImage(overlay, 0, 0);
    } else {
      tintCtx.globalCompositeOperation = 'source-atop';
      tintCtx.fillStyle = tint;
      tintCtx.fillRect(0, 0, sprite.w, sprite.h);
    }

    tintedCache[key] = canvas;
    return canvas;
  }

  function draw(ctx, name, x, y, angleRad, tint, scale, tintMode) {
    const sprite = root.BH.Manifest.sprites[name];
    let source = images[sprite.sheet];
    let sx = sprite.x, sy = sprite.y;

    if (tint) {
      source = tintedSource(name, sprite, tint, tintMode);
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
