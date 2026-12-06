# Block Puzzle — Design

## Intent

A single-player, endless block-placement puzzle (same family as *Block
Blast* / *1010!*) on a 7x7 grid, built from sprites reused from
`math-formular/assets/spritesheet_default.png` plus a standalone `car.png`
asset. Drag pieces from a 3-piece tray onto the grid; completing a full
row or column clears it and scores a point. The clear is celebrated by a
car sprite driving across the completed line.

## Core loop

1. Three random pieces sit in a tray below the grid.
2. Drag a piece onto the 7x7 grid. It can only be dropped where every one
   of its cells lands on an empty grid cell, fully in bounds.
3. Any row or column that becomes fully occupied by that placement is
   cleared: `score += 1` per line (a placement that completes a row *and*
   a column at once scores 2). The car sprite drives across each cleared
   line (left-to-right for a row, top-to-bottom for a column) as a purely
   cosmetic overlay — the grid cells are already logically cleared the
   moment the piece is placed; the car's drive just delays how those
   cells are *drawn* for ~550ms so the clear reads as an event.
4. When all three tray slots are empty, the tray refills with three new
   random pieces.
5. Game over when no piece remaining in the tray fits anywhere on the
   grid. No win condition — it's a score-chasing endless game, same as
   the genre's convention.

## Controls

Pointer events (mouse and touch both work, since Pointer Events unify
them): press down on a tray piece, drag it over the grid, release to
drop. While dragging, the candidate placement is shown snapped to the
grid in green (valid) or red (invalid) — there's no free-floating piece
under the cursor, only the snapped ghost, which is the standard UX for
this genre. No rotation control; pieces are used in the orientation
they're dealt (the shape pool already includes separate pre-rotated
entries for shapes where orientation matters).

## Assets

- `assets/spritesheet_default.png` — copied byte-for-byte from
  `math-formular/assets/`, same sheet, same pixel coordinates (this repo
  keeps every game self-contained, so the file is duplicated rather than
  referenced across game folders). Used sprites, visually confirmed
  before naming (see `assets/sprite-manifest.js`):
  - `block_plain` (320,576,64,64) — unused directly in-game but kept for
    reference; grid empty cells are a plain drawn rect instead, to keep
    the un-filled grid visually quiet next to four saturated piece colors.
  - `block_orange` / `block_red` / `block_purple` / `block_green` — the
    four `face_square_*` sprites (576,0/64/128/192, 64x64), reused as the
    four piece colors. Each dealt piece gets one of the four uniformly at
    random; color is cosmetic only (no color-matching mechanic).
- `assets/car.png` — a standalone transparent-background cartoon car
  sprite the user dropped directly into this folder's `assets/`, used for
  the line-clear animation. (`assets/TAXI-DIEN-XANH-SM.jpg`, also present,
  is a real branded taxi product photo and is intentionally unused —
  wrong style for a sprite, and not something to ship inside a game.)
  The source art's nose faces left by default (confirmed by eye); row
  clears mirror it horizontally to face right (direction of travel), and
  column clears rotate it -90rad to face down. If a different car asset
  ever replaces it and turns out to face right instead, flip the single
  `CAR_FACES_LEFT` constant in `js/main.js`.

## Architecture

Same dual-export (`window.BP.X` / `module.exports`), plain-`<script>`,
no-build-step convention as the repo's other games — see the top-level
`CLAUDE.md`. Everything except `js/sprites.js` and `js/main.js` is pure,
unit-tested logic:

| File | Responsibility |
|---|---|
| `js/constants.js` | Grid/tray/canvas geometry and timing, derived once |
| `js/shapes.js` | The polyomino shape pool; random shape/color pickers (RNG injectable) |
| `js/grid.js` | 7x7 grid state: `canPlace`, `placePiece`, `findCompletedLines`, `clearLines`, `anyPlacementExists` |
| `js/game.js` | Top-level state machine: tray, score, `placePieceAt` (place + clear + score + refill + idempotent game-over check) |
| `js/car.js` | Line-clear animation progress (pure: spawn/update/progress), independent of rendering |
| `js/input.js` | Pure pixel <-> grid-cell / tray-slot math used by both dragging and rendering |
| `js/sprites.js` | Loads the two sheets, draws a named sprite fit (aspect-preserved) into a box, with rotation/mirroring |
| `js/main.js` | Browser-only glue: canvas setup, the drag state machine, the `requestAnimationFrame` loop, wiring every module together |

## Known limitation

This agent's environment cannot open a real `file://` page in a browser
to play-test interactively. Every pure module above is unit-tested
(`node --test`), but dragging feel, the car animation's timing/readability,
and whether the car's assumed facing direction actually looks right all
need a human to open `index.html` and play a few rounds.
