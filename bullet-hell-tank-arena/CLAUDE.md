# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A top-down bullet-hell tank arena, built from scratch with vanilla Canvas2D — no framework, no build step, no ES modules. Runs by opening `index.html` directly, or via this repo's GitHub Pages deployment.

- Player is a tank fixed at the center of a static single-screen arena: the camera never moves, the player is clamped to the canvas bounds.
- Desktop: WASD to move, mouse to aim, hold left click to fire.
- Mobile/touch: two fixed on-screen joysticks in the bottom corners — left moves (floating-stick direction), right aims and fires continuously while held.
- Visuals come entirely from `assets/tiles.png` and `assets/units.png`, sliced via the hand-curated `assets/sprite-manifest.js`.

## Commands

- **Run:** open `index.html` directly in a browser (double-click — no server needed).
- **Test:** `node --test` from this folder (Node's built-in test runner, nothing to install) — runs every `tests/*.test.js` file.
- **Regenerate sprite-crop candidates:** `node tools/scan-sprites.js assets/tiles.png assets/units.png` (dev-only, not loaded by the game). Always visually confirm each crop before trusting it — a bounds-only sanity check already let two wrong pickup icons ship once.

## Architecture

- Every file under `js/` uses a dual-export pattern (`window.BH.X` *and* `module.exports`) so the same file works as a browser `<script>` tag and a `require()`-able Node test subject.
- `index.html` loads every `js/` file via plain `<script>` tags in a fixed dependency order — no ES modules, no `fetch()` of local files (both are blocked on `file://`).
- `js/constants.js` holds every tuned numeric value, named — no magic numbers elsewhere.
- `js/main.js` is the only browser-only glue file (the `requestAnimationFrame` loop and DOM wiring); almost everything else is pure, unit-tested logic (entities, combat, spawning, input math).
- `js/sprites.js` draws from the manifest, supports runtime tinting (multiply blue/red into white on player/enemies, replace-tint orange on enemy bullets) and a draw-time scale factor.
- See `docs/design.md` for the full design spec and `docs/superpowers/plans/` for the original TDD implementation plan.
