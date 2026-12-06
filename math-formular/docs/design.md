# Formula Duel — Design

## Intent

A turn-based, local hot-seat 2-player artillery duel for the browser, built
entirely from one provided spritesheet (`assets/spritesheet_default.png`).
Player 1 is a circle, player 2 is a square. Between them sits a row of
randomly stacked blocks. On each player's turn they type a trajectory
formula — `y = ...` in terms of `x` — into an on-screen box; the game fires
a shot that traces that exact curve from their character outward. A curve
that reaches the opponent eliminates them instantly (sudden death, no HP).
A curve that hits a solid block destroys that block and stops there (a
miss, turn passes). The match counts how many shots were fired.

## Goals

- Playable by opening `index.html` directly — no build step, no server.
- A fresh, randomly generated map every match: a row of columns, each
  stacked with a random number of blocks (varied tile art per block for
  visual texture), with the circle and square characters standing on the
  stacks at opposite ends.
- A persistent on-screen formula box (`y = `) where the active player types
  an expression and submits it (e.g. Enter or a "Fire" button) to take
  their shot.
- A safe, hand-written expression evaluator — never raw `eval()`/`Function()`
  on player text. Supports `+ - * / ^`, parentheses, unary minus, and
  `sin cos tan sqrt abs`, plus the constants `pi` and `e`.
- The fired shot is rendered tracing the submitted curve (e.g. a dot/arrow
  animating along the plotted path) so both players can see exactly what
  it did.
- Collision, checked by sampling along the curve from the shooter outward:
  - Touches the opponent's circle/square hitbox → that player is
    eliminated immediately, match ends, game-over overlay shown.
  - Touches a solid stacked block first → that block is destroyed (removed
    from the stack, with some visual feedback) and the shot stops there;
    counts as a miss, turn passes to the other player. Stacks visibly
    shrink over a match as blocks get destroyed.
  - Leaves the arena/x-range without touching anything → miss, turn
    passes.
  - A malformed formula (parse error) gives visible feedback, does **not**
    consume the turn, and does not fire anything.
- A shot counter, visible throughout the match and on the game-over
  screen.
- Randomized decorative sprites (clouds, trees, a castle-wall piece,
  mountains, a heart, a gem, a flag, etc.) scattered across the
  background at 50% opacity (`globalAlpha = 0.5`), regenerated with the
  rest of the map each match. Purely cosmetic — no collision.
- Game-over overlay naming the winner and the shot count, with a restart
  action that regenerates a fresh map and resets the counter.

## Non-goals

- No AI opponent — strictly two humans sharing one device and alternating
  turns.
- No HP bars or multi-hit survival — a single confirmed hit ends the
  match.
- No online multiplayer, no save/load, no persistent stats across
  sessions.
- No camera movement/scrolling — one static arena per match.
- No dedicated mobile/touch UI (a text input and a fire control work fine
  through a mobile browser's own keyboard; no custom on-screen controls
  required).
- No sound requirement.
- No build tooling, bundler, or game framework.

## Anti-goals

(Things that would make this a failure even if it technically runs.)

- Using `eval()`/`new Function()` on the player's raw formula text — a
  small hand-rolled parser/evaluator restricted to the supported grammar
  is cheap and avoids running arbitrary code.
- Collision logic that only tests the curve's final point instead of
  sampling along the whole path — would let shots that visibly pass
  through a block or through the opponent get scored as misses.
- Destructible terrain that doesn't actually update after a block is
  destroyed (e.g. stack heights computed once at map-gen and never
  touched again) — a destroyed block must be gone for every later shot
  and every later redraw, not just visually hidden for one frame.
- Silently no-op-ing on a bad formula — the player must see *why* nothing
  fired, and the turn must not be consumed by a typo.
- Sprite coordinates hardcoded ad hoc around the codebase instead of one
  manifest file.

## Constraints

- Plain web stack: HTML + CSS + vanilla JS, Canvas2D rendering, no
  npm/build step, no ES modules, no `fetch()` of local files — same
  constraint every game in this repo follows (`file://` must work).
- Built from the single provided spritesheet only:
  `assets/spritesheet_default.png` — 704×704px, a clean 11×11 grid of
  64×64 cells, hand-drawn line-art style. Confirmed during design (see
  Asset Recon below): 4 colored rounded-square "face" icons and 4 matching
  colored circle/capsule "face" icons (for the two characters), a handful
  of distinct block/wall textures (brick, vertical-bar, diagonal-hatch,
  plain) usable for stacked terrain, and varied scenery icons (clouds,
  trees, mountains, a castle-wall piece, a heart, a gem, a flag, and
  more) usable as decoration.
- Repo-wide convention: its own folder (`math-formular/`), its own
  `CLAUDE.md`, dual-export (`window.X` + `module.exports`) logic modules
  so `node --test` can unit-test them, one new entry in the root
  `games.js`.

## Approaches considered

- **Chosen: vanilla Canvas2D + plain JS**, mirroring the sibling game
  `bullet-hell-tank-arena`'s structure (sprite manifest + sprites.js +
  small single-purpose modules + a thin `main.js` glue file), adapted for
  turn-based text input instead of a continuous real-time action loop.
  Matches every constraint above and reuses a proven in-repo shape.
- **Rejected: a game framework / canvas library.** No real benefit at
  this scope (one static arena, simple shapes, no physics engine needed
  beyond plotting a user-given function) — just a dependency.
- **Rejected: raw `eval()` for the formula box.** Rejected on the
  anti-goal above; a restricted-grammar parser is simple enough to write
  and unit-test directly, with no code-execution risk.

## Decided (from conversation with the project owner)

- **Players:** local hot-seat, two humans, strictly alternating turns —
  confirmed, no AI opponent.
- **Characters:** player 1 = circle avatar, player 2 = square avatar.
  Colors are the builder's call (two of the four available face colors);
  a single hit eliminates, no health bars.
- **Terrain is destructible:** a shot that hits a solid stacked block
  destroys that block and stops there, counting as a miss and passing the
  turn. Stacks visibly shrink over the course of a match — confirmed as
  the whole point of giving the terrain a gameplay role, not just
  scenery.
- **Formula grammar:** polynomials (`+ - * / ^`, parentheses, unary minus)
  **plus** `sin cos tan sqrt abs` and the constants `pi`/`e` — confirmed,
  so wavy/V-shaped trajectories are possible, not just parabolas/lines.
- **Decoration:** scattered randomly, 50% opacity, regenerated with the
  map each match, purely cosmetic — confirmed from the original request.
- **Shot count:** tracked and shown to the player(s) — confirmed from the
  original request.

## Asset Recon

`assets/spritesheet_default.png` is 704×704px, an exact 11×11 grid of
64×64 cells (no scaling/offset irregularities found). A connected-component
scan (`scan-sprites.js`) was run first, but most meaningful icons here are
single, isolated grid cells best addressed directly by `(row, col)` rather
than by reassembling scan regions — each coordinate below was individually
cropped, upscaled, and visually confirmed before being recorded (per this
process's own pitfall checklist, item 3).

Cell `(row, col)` → pixel box is `x = col*64, y = row*64, w = 64, h = 64`
unless noted.

| Name | Row,Col | x,y | Confirmed as |
|---|---|---|---|
| `face_square_orange` | 0,9 | 576,0 | Orange rounded square, neutral face |
| `face_square_red` | 1,9 | 576,64 | Red/pink rounded square, smiling face |
| `face_square_purple` | 2,9 | 576,128 | Purple rounded square, frowning face |
| `face_square_green` | 3,9 | 576,192 | Green rounded square, surprised "o" face |
| `face_circle_orange` | 4,9 | 576,256 | Orange capsule/circle, neutral face |
| `face_circle_red` | 5,9 | 576,320 | Red/pink capsule/circle, smiling face |
| `face_circle_purple` | 6,9 | 576,384 | Purple capsule/circle, frowning face |
| `face_circle_green` | 7,9 | 576,448 | Green capsule/circle, surprised "o" face |
| `block_brick` | 5,5 | 320,320 | Clean brick-wall pattern |
| `block_bars` | 6,4 | 256,384 | Vertical-bar/slat block |
| `block_hatch` | 3,4 | 256,192 | Diagonal-hatch stripe block |
| `block_plain` | 9,5 | 320,576 | Near-blank block with a baseline line |
| `deco_cloud` | 0,0 (2×2) | 0,0, w128 h128 | Two stacked clouds |
| `deco_tree` | 1,10 | 640,64 | Round poofy tree |
| `deco_castle` | 5,10 | 640,320 | Crenellated castle-wall piece |
| `deco_mountain` | 1,3 | 192,64 | Triangle/mountain |
| `deco_pine` | 5,2 | 128,320 | Layered pine tree |
| `deco_heart` | 5,3 | 192,320 | Heart |
| `deco_gem` | 8,3 | 192,512 | Diamond/gem |
| `deco_flag` | 9,3 | 192,576 | Flag |

The sheet has plenty more candidate block/decoration cells (doors, ladders,
arrows, tools, numerals, a castle-wall piece, etc.) than the game strictly
needs; the table above is a sufficient starting set, not exhaustive — the
builder may pull in a couple more block or decoration variants from the
same sheet for extra visual variety, confirming each crop the same way
before naming it in the manifest.

## Resolved during builder-check

A dispatched reviewer flagged four places a wrong guess would force rework.
Resolved here so the plan can be written against firm ground:

- **Character platforms are fixed, not part of the destructible row.** Each
  character stands on its own small fixed platform (not destructible, no
  falling mechanic); only the stack *columns between* the two platforms are
  destructible cover. Keeps the architecture simple (no mid-match height
  recalculation for a character's own launch point) and nothing in the
  original request asked for a falling-character mechanic.
- **The shooter's own footprint is excluded from block collision.**
  Collision sampling along the curve starts just past the shooter's own
  launch point (a small epsilon offset, or simply skipping the shooter's
  own platform/column in the destructible check), so a shot can never
  immediately self-destruct the block it was just launched from.
- **A non-finite sample (NaN/±Infinity — `tan` near an asymptote, `sqrt` of
  a negative, divide-by-zero) resolves the shot as a miss at that point**,
  exactly like the curve leaving the arena bounds — not a free retry. The
  formula parsed successfully, so it consumes the turn like any other
  miss; only a genuine parse error is free and doesn't consume the turn.
- **Shots are also bounded vertically, not just horizontally.** Sampling
  stops and resolves as a miss once the curve goes past a generous y
  margin outside the canvas (in addition to the existing x-range bound),
  so a spiking formula (e.g. near a `tan` asymptote) can't sample forever.

## What's left to the builder

- The exact sprite manifest file (`assets/sprite-manifest.js`), built from
  the Asset Recon table above, following the sibling game's
  `{sheet,x,y,w,h}` format.
- Map-generation numbers: number of terrain columns, min/max stack height,
  canvas resolution, exactly where the two characters sit (e.g. leftmost
  / rightmost column, with or without a random margin) — tune by feel.
  The generated map must leave the match winnable by some reasonable
  curve (characters not impossibly boxed in).
- The formula's coordinate convention: `x` = horizontal distance in "math
  units" from the shooter toward the opponent's side, `y` = vertical
  offset in math units (positive = up) from the shooter's launch height;
  a fixed pixels-per-unit scale constant maps this to the canvas. The
  exact scale, the x-sampling step used for collision-checking along the
  curve, and how the shot is animated (progressive trace vs. draw-then-
  animate-a-marker) are the builder's call.
- The expression parser's exact implementation (recursive-descent or
  shunting-yard) and precisely which malformed inputs are rejected vs.
  tolerated (e.g. whether implicit multiplication like `2x` is accepted)
  — decide once, document it in the code, and unit-test both accepted and
  rejected cases.
- UX details: turn indicator, whose-turn label on the formula box, how
  invalid-formula feedback is shown, shot-counter placement, game-over
  overlay copy, restart control — builder's call, consistent in spirit
  with the sibling game's existing game-over/restart flow.
- File/module layout — left to the implementation plan, expected to
  mirror the repo's established shape (`constants.js`, the manifest,
  `sprites.js`, plus small single-purpose modules such as `terrain.js`,
  `formula.js`, `trajectory.js`, `combat.js`, `game.js`, `input.js`, and a
  thin `main.js` glue file), each dual-exported and unit-tested except the
  browser-only glue/drawing files.
- This folder's own `CLAUDE.md`, and the new entry in the root `games.js`
  (title/path/description) — added once the game exists.
