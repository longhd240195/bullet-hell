(function (root) {
  const images = {};

  function loadAll(onReady) {
    const manifest = root.BP.Manifest;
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

  function colorToSpriteName(color) {
    return 'block_' + color;
  }

  // Draws a named sprite centered at (x, y), fit (aspect-preserved) inside a
  // size x size box, rotated by angleRad and mirrored/scaled by scaleX/scaleY.
  function draw(ctx, name, x, y, size, angleRad, scaleX, scaleY) {
    const sprite = root.BP.Manifest.sprites[name];
    const image = images[sprite.sheet];
    const fit = size / Math.max(sprite.w, sprite.h);
    const dw = sprite.w * fit;
    const dh = sprite.h * fit;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad || 0);
    ctx.scale(scaleX === undefined ? 1 : scaleX, scaleY === undefined ? 1 : scaleY);
    ctx.drawImage(image, sprite.x, sprite.y, sprite.w, sprite.h, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  const SpriteSheet = { loadAll, draw, colorToSpriteName };

  root.BP = root.BP || {};
  root.BP.SpriteSheet = SpriteSheet;
})(typeof window !== 'undefined' ? window : globalThis);
