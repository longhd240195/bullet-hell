# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A collection of browser games, each self-contained in its own top-level folder with its own `index.html`, assets, and tests. The root `index.html` is a landing page listing every game, driven by `games.js`.

## Adding a new game

When asked to build a new game from a spritesheet/tileset asset for this repo, use the personal skill `building-games-from-spritesheets` (and `reference/pitfalls.md` inside it) rather than improvising the pipeline from scratch — it already encodes the process and the mistakes to avoid below.

1. Build it in its own folder (e.g. `my-new-game/`), following the same conventions as the existing games: vanilla Canvas2D, no build step, no ES modules, no `fetch()` of local files (all blocked on `file://`) — plain `<script>` tags and dual-export (`window.X` + `module.exports`) logic modules so they're unit-testable with `node --test`.
2. Give that folder its own `CLAUDE.md` with its specific run/test commands and architecture notes.
3. Add one entry to the root `games.js` (`{title, path, description}`) so it shows up on the landing page. Do not add a build step or fetch-based data loading anywhere in this repo — every game here must keep working by double-clicking its `index.html`.
4. Keep the landing page's dark theme (`#10141a` background, `#1c2430` cards, `#48d8d8` teal accent (heading, card titles, hover border), `system-ui` font) — don't restyle it per game; a new game's own in-game palette can differ, that's independent of the landing page.

## Deployment

This repo is public on GitHub (`longhd240195/bullet-hell`) with GitHub Pages enabled, serving from branch `main`, path `/`. Pushing to `main` is the entire deploy step — nothing else to run.

- Landing page: <https://longhd240195.github.io/bullet-hell/>
- A new game at `<folder>/` is live at `https://longhd240195.github.io/bullet-hell/<folder>/` automatically once pushed; no Pages reconfiguration needed per game.

## Games

- `bullet-hell-tank-arena/` — top-down bullet-hell tank arena. See its own `CLAUDE.md`.
- `math-formular/` — turn-based math-trajectory duel. See its own `CLAUDE.md`.
- `block-puzzle/` — 7x7 line-clear block puzzle. See its own `CLAUDE.md`.
