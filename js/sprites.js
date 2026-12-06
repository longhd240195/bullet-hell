(function (root) {
  const images = {};
  let tintCanvas = null;
  let tintCtx = null;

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

  function draw(ctx, name, x, y, angleRad, tint) {
    const sprite = root.BH.Manifest.sprites[name];
    const image = images[sprite.sheet];
    let source = image;
    let sx = sprite.x, sy = sprite.y;

    if (tint) {
      if (!tintCanvas) {
        tintCanvas = document.createElement('canvas');
        tintCtx = tintCanvas.getContext('2d');
      }
      tintCanvas.width = sprite.w;
      tintCanvas.height = sprite.h;
      tintCtx.clearRect(0, 0, sprite.w, sprite.h);
      tintCtx.globalCompositeOperation = 'source-over';
      tintCtx.drawImage(image, sprite.x, sprite.y, sprite.w, sprite.h, 0, 0, sprite.w, sprite.h);
      tintCtx.globalCompositeOperation = 'source-atop';
      tintCtx.fillStyle = tint;
      tintCtx.fillRect(0, 0, sprite.w, sprite.h);
      source = tintCanvas;
      sx = 0; sy = 0;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad || 0);
    ctx.drawImage(source, sx, sy, sprite.w, sprite.h, -sprite.w / 2, -sprite.h / 2, sprite.w, sprite.h);
    ctx.restore();
  }

  const SpriteSheet = { loadAll, draw };

  root.BH = root.BH || {};
  root.BH.SpriteSheet = SpriteSheet;
})(typeof window !== 'undefined' ? window : globalThis);
