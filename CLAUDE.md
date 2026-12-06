# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A collection of browser games, each self-contained in its own top-level folder with its own `index.html`, assets, and tests. The root `index.html` is a landing page listing every game, driven by `games.js`.

## Adding a new game

1. Build it in its own folder (e.g. `my-new-game/`), following the same conventions as the existing games: vanilla Canvas2D, no build step, no ES modules, no `fetch()` of local files (all blocked on `file://`) — plain `<script>` tags and dual-export (`window.X` + `module.exports`) logic modules so they're unit-testable with `node --test`.
2. Give that folder its own `CLAUDE.md` with its specific run/test commands and architecture notes.
3. Add one entry to the root `games.js` (`{title, path, description}`) so it shows up on the landing page. Do not add a build step or fetch-based data loading anywhere in this repo — every game here must keep working by double-clicking its `index.html`.

## Games

- `bullet-hell-tank-arena/` — top-down bullet-hell tank arena. See its own `CLAUDE.md`.
