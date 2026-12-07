(function () {
  const G = window.MF.Game, M = window.MF.Manifest;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const CELL = canvas.width / G.SIZE;
  let g = G.create();
  const img = new Image();
  img.onload = render;
  img.src = M.sheet;

  function sprite(name, cx, cy, size) {
    const s = M.sprites[name], f = size / Math.max(s.w, s.h);
    ctx.drawImage(img, s.x, s.y, s.w, s.h, cx - s.w * f / 2, cy - s.h * f / 2, s.w * f, s.h * f);
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const over = g.phase === 'lost' || g.phase === 'won';
    for (let i = 0; i < G.CELLS; i++) {
      const x = (i % G.SIZE) * CELL, y = Math.floor(i / G.SIZE) * CELL;
      const cx = x + CELL / 2, cy = y + CELL / 2;
      const isMine = g.mineSet.includes(i), shown = g.revealed.includes(i);
      // After the round: unrevealed mines are highlighted (red + full colour),
      // every other untouched tile is greyed out.
      const missedMine = over && isMine && !shown;
      const dim = over && !shown && !isMine;
      ctx.fillStyle = shown ? (isMine ? '#5a2a2a' : '#1f4a3a') : (missedMine ? '#7a2a2a' : '#26313f');
      ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 8);
      if (missedMine) { ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3; ctx.strokeRect(x + 5.5, y + 5.5, CELL - 11, CELL - 11); }
      ctx.globalAlpha = dim ? .3 : 1;
      if (shown && isMine) sprite('mine', cx, cy, CELL * .8);
      else if (shown) sprite('safe', cx, cy, CELL * .6);
      else if (missedMine) sprite('bomb', cx, cy, CELL * .7);
      else sprite('hidden', cx, cy, CELL * .7);
      ctx.globalAlpha = 1;
    }
    $('balance').textContent = g.balance;
    const playing = g.phase === 'playing';
    $('mult').textContent = 'x' + (g.phase === 'idle' ? 0 : G.multiplier(g.safe, g.mines));
    $('payout').textContent = playing ? G.currentPayout(g) : (g.phase === 'won' ? g.payout : 0);
    cashoutScale();
    $('start').disabled = playing;
    $('cashout').disabled = !(playing && g.safe > 0);
    $('mines').disabled = $('bet').disabled = playing;
  }

  // Cash-out text grows from 1x to 3x as the value goes 0 -> 500 (capped).
  function cashoutScale() {
    const v = Number($('payout').textContent) || 0;
    $('payout').style.fontSize = (1 + 2 * Math.min(v, 500) / 500) + 'em';
  }

  function msg(t) { $('msg').textContent = t; }

  $('start').onclick = () => {
    if (g.balance < 1) { g = G.create(); msg('Points reset to ' + g.balance + '.'); render(); return; }
    const ok = G.start(g, parseInt($('bet').value, 10), parseInt($('mines').value, 10));
    msg(ok ? 'Click tiles — avoid the mines!' : 'Invalid bet (max ' + g.balance + ') or mines (1-24).');
    render();
  };
  $('cashout').onclick = () => { if (G.cashout(g)) msg('Cashed out ' + g.payout + ' points!'); render(); };
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const col = Math.floor((e.clientX - r.left) / r.width * G.SIZE);
    const row = Math.floor((e.clientY - r.top) / r.height * G.SIZE);
    const res = G.reveal(g, row * G.SIZE + col);
    if (res === 'mine') msg(g.balance < 1 ? 'Boom! Out of points — press Start to reset.' : 'Boom! You lost ' + g.bet + ' points.');
    else if (g.phase === 'won') msg('Board cleared! Won ' + g.payout + ' points!');
    render();
  });
  render();
})();
