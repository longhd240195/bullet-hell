# CLAUDE.md

Mine Field: 5x5 mine-sweeper betting game, vanilla Canvas2D, no build step. Open `index.html` directly. Test: `node --test` in this folder.

- Rules: choose mine count (1-24) and bet; the bet is deducted on Start. Each safe tile revealed raises the multiplier to `safe ^ mines`; Cash out pays `floor(bet * safe^mines)`. Hitting a mine loses the bet. Clearing all safe tiles auto-cashes out.
- `js/game.js` — pure logic (dual export `window.MF.Game` + `module.exports`), unit-tested.
- `js/main.js` — browser glue (canvas render + DOM controls).
- Sprites come from `assets/tiles.png` (copied from bullet-hell-tank-arena) via `assets/sprite-manifest.js`.
