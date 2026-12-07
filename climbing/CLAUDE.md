# CLAUDE.md

Climbing: row-by-row bomb-dodging betting game, vanilla Canvas2D, no build step. Open `index.html` directly. Test: `node --test` in this folder.

- Rules: choose tiles per row (2-4) and a bet (deducted on Start). Each row hides one bomb; picking it loses the bet, otherwise you climb to a new row. Cash out pays `floor(bet * safe_rows ^ (5 - tiles_per_row))` (fewer tiles = riskier = bigger exponent). Rows are endless.
- `js/game.js` — pure logic (`window.CL.Game` + `module.exports`), unit-tested. Bomb column for the next row is chosen when the previous row is cleared.
- `js/main.js` — browser glue (canvas: slot 0 = locked next row, slot 1 = current clickable row, below = past rows).
- Sprites from `assets/tiles.png` (copied from bullet-hell-tank-arena). Responsive/touch CSS is shared in spirit with `mine-field/`.
