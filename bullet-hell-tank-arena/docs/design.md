# Bullet Hell Tank Arena — Design

## Intent

A single-screen, top-down bullet-hell game for the browser, keyboard + mouse
controlled. The player drives a tank confined to a static arena; enemy
vehicles converge from the edges and fire bullet patterns; the player dodges
and shoots back. Built entirely from two provided spritesheets
(`assets/tiles.png`, `assets/units.png`).

## Goals

- Playable by opening `index.html` directly in a browser — no install, no
  build step.
- WASD moves the tank; the mouse cursor sets aim direction; holding the left
  mouse button fires continuously toward the cursor.
- Real bullet-hell density: several enemies on screen firing patterned bullets
  (spread, aimed, circular burst) that the player must weave through.
- Entirely sprite-driven from the two provided sheets — no placeholder art.
- HP-based survival (not instant death), score, and pickups (heal / brief
  invincibility / fire-rate-speed boost).
- Smooth at 60fps with dozens of bullets active at once.

## Non-goals

- No camera movement or scrolling — one static arena only, no multiple
  levels/stages.
- No multiplayer, no save/load, no persistent progression between sessions.
- No mobile/touch support.
- No audio requirement (fine to add later if trivial, not required for v1).
- No build tooling, bundler, or game framework.

## Anti-goals

(Things that would make this a failure even if it technically runs.)

- Player or enemy bullets that are hard to tell apart at a glance — in a
  bullet-hell game, readability of incoming fire is the core mechanic.
- The player tank able to leave the visible arena, or bullets/enemies
  behaving inconsistently at the arena's bounds.
- Enemy vehicle types that are only reskins with identical behavior — each
  vehicle type should move and attack differently.
- Sprite-sheet coordinates hardcoded ad hoc throughout the code instead of
  coming from one data-driven source of truth, making later retuning painful.

## Constraints

- Plain web stack: HTML + CSS + vanilla JS, Canvas2D rendering, no npm/build
  step, no framework.
- Input: keyboard (WASD) for movement, mouse for aim + fire.
- Must be built from the two given spritesheets only:
  - `assets/tiles.png` — 704×576, mostly a 64×64 grid, plus four oversized
    multi-cell "world" set-pieces (island, crystal/sun ring, fortress, radar
    tower). Contains environment props (trees, palms, tents, huts, houses,
    crates/barrels), a person icon, power-up icons (shield, lightning, cross),
    bullet/rocket shapes in two palettes (plain/gray and orange), smoke-cloud
    and starburst explosion frames, and four UI corner-bracket pieces.
  - `assets/units.png` — 768×640, a 6×5 grid of 128×128 cells (partially
    filled, ~28 sprites): assorted fixed-wing planes, two helicopter
    bodies + two rotor crosses, a stealth-bomber shape, two airships, a boat,
    a torpedo/submarine shape, a radar dish, and a square tank.
- Repository is currently empty aside from these assets — from-scratch build,
  no existing code, no git repo yet.

## Approaches considered

Only one approach was seriously in play, confirmed with the project owner:

- **Chosen: vanilla Canvas2D + plain JS.** One `index.html` plus a handful of
  plain `<script>` files (no ES modules — Chromium and Safari refuse to load
  `type="module"` scripts from a `file://` URL at all, which would break
  "double-click and play" in the two most common browsers; Firefox is the
  only major one that allows it), a `requestAnimationFrame` loop, zero
  dependencies. Matches "just a web game," fits the empty/buildless repo, and
  gives full control over the custom collision and bullet-pattern code this
  genre needs.
- **Rejected: a game framework (Phaser, PixiJS, etc.).** Would add a
  dependency and a build/packaging story for no real benefit at this scope
  (one arena, two spritesheets, no need for physics/scene-graph machinery).
- **Rejected: a bundler/build step (Vite, webpack, etc.).** Nothing here
  needs transpilation or module bundling; a handful of native ES modules
  loaded directly keeps "open the HTML file and play" true.

## Decided (from conversation with the project owner)

- The arena is one static screen; the camera never moves; the player tank
  cannot leave the canvas bounds.
- Player sprite: the tank icon from `units.png`.
- Movement: WASD. Aim + fire: mouse position sets aim direction; holding the
  left mouse button fires continuously toward the cursor.
- Enemy roster: the other vehicle sprites in `units.png` (planes,
  helicopters, boats, blimp/airship, etc.), each a distinct archetype with
  its own movement behavior and bullet pattern — not just reskins.
- Bullets: `tiles.png` has the simple pellet/line bullet shapes twice — a
  plain/gray set and an orange set. The finned-rocket and casing shapes only
  exist in gray. Plain shapes = player bullets as-is; any shape used for
  enemy fire that lacks an orange twin is tinted orange at runtime (a cheap
  canvas composite operation) so player vs. enemy fire stays readable at a
  glance regardless of which shape an archetype uses.
- Survival: the player has an HP pool (a few hits), shown as hearts in the
  HUD — not one-hit-kill. Enemy vehicles also deal contact/ramming damage on
  touching the player (not just their bullets), so enemies can simply drive
  at the player rather than needing to steer clear.
- Scenery: environment props from `tiles.png` (trees, huts, crates, the four
  big set-pieces) may be scattered in the arena as random decoration only —
  purely visual, no collision with the player, enemies, or bullets.
- Pickups: cross icon = heal, shield icon = brief invincibility, lightning
  icon = fire-rate/speed boost.
- Spawning: enemies appear in waves at the arena's edges (pop/fade in — there
  is no off-screen world to scroll in from), with density and variety
  increasing over time.
- HUD: built from the corner-bracket sprites in `tiles.png`, showing HP
  hearts, score, and the currently active power-up.

## What's left to the builder

- The exact sprite-slicing map (pixel coordinates per sprite, per sheet) —
  should be produced as one data file (e.g. JSON) that the rest of the code
  reads from, not scattered magic numbers. A connected-component scan of both
  sheets was done once during design (not checked in); the manifest itself
  is a one-off build artifact to hand-finish and commit — no scanning tool
  needs to ship alongside the game, since nothing at runtime needs to
  regenerate it.
- Canvas resolution / aspect ratio for the arena (no responsive scaling
  required for v1).
- Per-enemy-type movement + bullet-pattern pairings (e.g. which vehicle
  sweeps vs. hovers vs. drifts, and which fires spread vs. aimed vs.
  circle-burst) — builder's call, tune by feel.
- Wave/difficulty curve numbers (spawn rate, enemy HP scaling over time) —
  builder's call.
- Pickup drop mechanics (drop chance on enemy death vs. a periodic spawn
  timer) — builder's call.
- Game-over / restart flow (e.g. an overlay showing final score with a
  restart action).
- File/module layout — left to the implementation plan.
