(function () {
  const G = window.CL.Game, M = window.CL.Manifest;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const SLOTS = 5, ROW_H = canvas.height / SLOTS, PAD = 12;
  const V = window.CL.Vfx;
  let g = G.create();
  let particles = [], lastT = 0, animating = false;
  let shake = 0;
  const img = new Image();
  img.onload = render;
  img.src = M.sheet;

  function sprite(name, cx, cy, size) {
    const s = M.sprites[name], f = size / Math.max(s.w, s.h);
    ctx.drawImage(img, s.x, s.y, s.w, s.h, cx - s.w * f / 2, cy - s.h * f / 2, s.w * f, s.h * f);
  }

  function cellRect(slot, col, width) {
    const w = (canvas.width - PAD * 2) / width;
    return { x: PAD + col * w, y: slot * ROW_H, w: w, h: ROW_H };
  }

  // Slot 0 = next (locked) row, slot 1 = current row, slots 2.. = past rows, newest first.
  function drawRow(slot, width, state, label) {
    ctx.globalAlpha = slot === 0 ? 0.35 : 1;
    for (let c = 0; c < width; c++) {
      const r = cellRect(slot, c, width), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      const size = Math.min(r.w, r.h) - 8;
      let fill = '#26313f', icon = 'hidden', iconSize = size * .7;
      if (state) {
        if (c === state.bomb) { fill = '#5a2a2a'; icon = state.pick === c ? 'mine' : 'bomb'; iconSize = size * (state.pick === c ? .9 : .6); }
        else if (c === state.pick) { fill = '#1f4a3a'; icon = 'safe'; iconSize = size * .6; }
      }
      ctx.fillStyle = (state && c === state.bomb && state.pick !== c) ? '#7a2a2a' : fill;
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
      if (state && c === state.bomb && state.pick !== c) { ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3; ctx.strokeRect(r.x + 5.5, r.y + 5.5, r.w - 11, r.h - 11); }
      if (!(state && c !== state.bomb && c !== state.pick)) sprite(icon, cx, cy, iconSize);
      else { ctx.globalAlpha *= .4; sprite('hidden', cx, cy, iconSize); ctx.globalAlpha = slot === 0 ? .35 : 1; }
    }
    ctx.globalAlpha = 1;
    if (label) { ctx.fillStyle = '#aab4c0'; ctx.font = '12px system-ui'; ctx.fillText(label, 2, slot * ROW_H + 14); }
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const w = g.width || +$('width').value || 3;
    const playing = g.phase === 'playing';
    const lost = g.phase === 'lost';
    const done = lost || g.phase === 'won';
    if (playing) drawRow(0, w, null);
    // current row: while playing, an unrevealed row; once lost, the row just played
    let past = g.rows.slice().reverse();
    if (lost) { drawRow(1, w, past[0]); past = past.slice(1); }
    else if (playing) drawRow(1, w, null);
    const base = (playing || lost) ? 2 : 0;
    if (!playing && !lost) past.forEach((row, i) => { if (i < SLOTS) drawRow(i, w, row); });
    else past.forEach((row, i) => { if (base + i < SLOTS) drawRow(base + i, w, row); });
    for (const p of particles) {
      ctx.globalAlpha = V.alpha(p);
      sprite(p.spriteName, p.x, p.y, p.size * (1.3 - 0.3 * V.alpha(p)));
    }
    ctx.globalAlpha = 1;
    $('balance').textContent = g.balance;
    $('level').textContent = g.safe;
    $('mult').textContent = 'x' + (g.phase === 'idle' ? 0 : G.multiplier(g.safe, g.width));
    $('payout').textContent = playing ? G.currentPayout(g) : (g.phase === 'won' ? g.payout : 0);
    cashoutScale();
    $('start').disabled = playing;
    $('cashout').disabled = !(playing && g.safe > 0);
    $('width').disabled = $('bet').disabled = playing;
    void done;
  }

  // Cash-out text grows from 1x to 3x as the value goes 0 -> 500 (capped).
  function cashoutScale() {
    const v = Number($('payout').textContent) || 0;
    $('payout').style.fontSize = (1 + 2 * Math.min(v, 500) / 500) + 'em';
  }

  function explode(x, y, size) {
    particles = particles.concat(V.spawnExplosion(x, y, size));
    shake = 0.35;
    if (!animating) { animating = true; lastT = performance.now(); requestAnimationFrame(tick); }
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    particles.forEach((p) => V.update(p, dt));
    particles = particles.filter((p) => !V.isDead(p));
    shake = Math.max(0, shake - dt);
    canvas.style.transform = shake > 0 ? 'translate(' + ((Math.random() - .5) * 10 * shake / .35).toFixed(1) + 'px,' + ((Math.random() - .5) * 10 * shake / .35).toFixed(1) + 'px)' : '';
    render();
    if (particles.length || shake > 0) requestAnimationFrame(tick); else animating = false;
  }

  function msg(t) { $('msg').textContent = t; }

  $('width').addEventListener('input', render);
  $('start').onclick = () => {
    if (g.balance < 1) { g = G.create(); msg('Points reset to ' + g.balance + '.'); render(); return; }
    const ok = G.start(g, parseInt($('bet').value, 10), parseInt($('width').value, 10));
    msg(ok ? 'Pick a tile in the current row — one hides a bomb!' : 'Invalid bet (max ' + g.balance + ') or tiles per row (2-4).');
    render();
  };
  $('cashout').onclick = () => { if (G.cashout(g)) msg('Cashed out ' + g.payout + ' points!'); render(); };
  canvas.addEventListener('pointerdown', (e) => {
    if (g.phase !== 'playing') return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * canvas.width, y = (e.clientY - r.top) / r.height * canvas.height;
    if (y < ROW_H || y >= ROW_H * 2) return; // only the current row (slot 1) is clickable
    const col = Math.floor((x - PAD) / ((canvas.width - PAD * 2) / g.width));
    const res = G.pick(g, col);
    if (res === 'bomb') { const cr = cellRect(1, col, g.width); explode(cr.x + cr.w / 2, cr.y + cr.h / 2, Math.min(cr.w, cr.h)); }
    if (res === 'bomb') msg(g.balance < 1 ? 'Boom! Out of points — press Start to reset.' : 'Boom! You lost ' + g.bet + ' points.');
    else if (res === 'safe') msg('Safe! Level ' + g.safe + ' — climb on or cash out.');
    render();
  });
  render();
})();
