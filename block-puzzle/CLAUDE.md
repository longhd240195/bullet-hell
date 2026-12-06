# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A single-player, endless block-placement line-clear puzzle (*Block Blast* / *1010!* family) on a 7x7 grid, built with vanilla Canvas2D — no framework, no build step, no ES modules. Drag one of three tray pieces onto the grid each turn; completing a row or column clears it, scores a point, and plays a car-sprite driving across that line. Runs by opening `index.html` directly, or via this repo's GitHub Pages deployment.

## Commands

- **Run:** open `index.html` directly in a browser (double-click — no server needed).
- **Test:** `node --test` from this folder (Node's built-in test runner, nothing to install) — runs every `tests/*.test.js` file.

## Architecture

- Every file under `js/` uses a dual-export pattern (`window.BP.X` *and* `module.exports`) so the same file works as a browser `<script>` tag and a `require()`-able Node test subject.
- `index.html` loads every `js/` file via plain `<script>` tags in a fixed dependency order — no ES modules, no `fetch()` of local files (both are blocked on `file://`).
- `js/constants.js` — grid size (7), cell/tray pixel geometry (derived once from a few base numbers), timing; no magic numbers elsewhere.
- `js/shapes.js` — the polyomino shape pool (single cell up to a 3x3 square) and RNG-injectable random shape/color pickers.
- `js/grid.js` — pure 7x7 grid state: placement validity, placing a piece, finding/clearing completed lines.
- `js/game.js` — pure top-level state: tray of 3, score, `placePieceAt` (place → detect/clear lines → score → refill empty tray → idempotent game-over check when no tray piece fits anywhere).
- `js/car.js` — pure line-clear animation progress (spawn/update/progress), rendered by `main.js`; a clear is logical (grid + score) the instant a piece is placed, the car's drive only delays how the cleared cells are *drawn*.
- `js/input.js` — pure pixel ↔ grid-cell / pixel ↔ tray-slot math, shared by dragging and rendering.
- `js/sprites.js` — loads `assets/spritesheet_default.png` (reused from `math-formular/assets/`, same coordinates) and `assets/car.png`, draws a named sprite aspect-fit into a box with optional rotation/mirror.
- `js/main.js` — browser-only glue: canvas setup, the pointer-driven drag state machine, the `requestAnimationFrame` loop.
- See `docs/design.md` for the full design spec, including the asset choices and the car sprite's assumed facing direction.

## Known limitation

No piece-rotation control (pieces are used in the orientation dealt — the shape pool includes separate entries for shapes where orientation matters). This agent's environment can't open a real browser, so dragging feel and the car animation need a human playtest — see `docs/design.md`'s last section.
