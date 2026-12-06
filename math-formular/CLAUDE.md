# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A turn-based, local hot-seat formula-trajectory duel built with vanilla Canvas2D — no framework, no build step, no ES modules. Player 1 (circle) and player 2 (square) alternate typing a `y = f(x)` expression to arc a shot over randomly stacked, destructible block terrain at the opponent. Visuals come entirely from `assets/spritesheet_default.png`, sliced via the hand-curated `assets/sprite-manifest.js`. Runs by opening `index.html` directly, or via this repo's GitHub Pages deployment.

## Commands

- **Run:** open `index.html` directly in a browser (double-click — no server needed).
- **Test:** `node --test` from this folder (Node's built-in test runner, nothing to install) — runs every `tests/*.test.js` file.

## Architecture

- Every file under `js/` uses a dual-export pattern (`window.BH.X` *and* `module.exports`) so the same file works as a browser `<script>` tag and a `require()`-able Node test subject.
- `index.html` loads every `js/` file via plain `<script>` tags in a fixed dependency order — no ES modules, no `fetch()` of local files (both are blocked on `file://`).
- `js/constants.js` — all tuned numeric values and player/terrain definitions; no magic numbers elsewhere.
- `js/formula.js` — hand-written tokenizer, parser, and evaluator for the restricted `y = f(x)` grammar (never `eval()` on player text).
- `js/terrain.js` — generates the column stack map and is the single source of truth for destructible block heights (`destroyBlock`).
- `js/decorations.js` — places random cosmetic background sprites at match start.
- `js/game.js` — pure match state: turn order, shot count, winner, `create` / `endTurn` / `declareWinner`.
- `js/trajectory.js` — samples a compiled curve from the shooter outward and classifies the first hit (opponent kill, block destroy, or miss).
- `js/combat.js` — `takeTurn`: compiles the formula, runs trajectory resolution, applies terrain damage, advances game state.
- `js/sprites.js` — loads manifest sheets and draws named sprites to the canvas (browser-only; manual visual check).
- `js/vfx.js` — spawn/update of impact-particle effects (block-break debris, bullet-hit sparks + shockwave ring); spawn/update are pure and tested, `draw` is browser-only.
- `js/main.js` — browser-only glue: `requestAnimationFrame` loop, formula input/fire/restart DOM wiring, shot-trace animation, overlays.
- See `docs/design.md` for the full design spec and `docs/superpowers/plans/2026-12-06-math-formular.md` for the original TDD implementation plan.