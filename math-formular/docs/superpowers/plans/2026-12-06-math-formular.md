# Formula Duel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a playable, turn-based, local hot-seat 2-player artillery duel: a circle-avatar player and a square-avatar player, standing on opposite ends of a row of randomly stacked blocks, alternately type a trajectory formula (`y = ...` in `x`) to fire a shot that traces that exact curve; a shot reaching the opponent wins instantly, a shot hitting solid terrain destroys a block and passes the turn, built entirely from one provided spritesheet.

**Architecture:** A single `index.html` loads a fixed sequence of plain `<script>` files (no ES modules, so it runs from a `file://` URL in every major browser) that build one global namespace, `BH`, piece by piece: constants, a sprite-manifest-driven loader, a hand-written safe expression parser/evaluator, procedural terrain + decoration generation, a pure trajectory-resolution module (sampling a curve for hit/blocked/miss), a turn/game-state machine, and a combat module tying them together — all driven by one `requestAnimationFrame` loop in `main.js` for rendering and the shot-trace animation. Every pure-logic module also does `module.exports = ...` when `typeof module !== 'undefined'`, so the exact same file loads via `<script>` in the browser and via `require()` in a Node test, with no build step either way.

**Tech Stack:** Vanilla JavaScript, HTML5 Canvas2D, zero npm dependencies. Node.js's built-in test runner (`node --test`) for pure-logic unit tests — a dev-time-only tool, never shipped to the browser.

**Spec:** [docs/design.md](../design.md)

## Global Constraints

- No ES modules anywhere — plain `<script src="...">` tags only, in a fixed load order in `index.html`. Chromium and Safari refuse `type="module"` on `file://`. *(pitfalls.md #1)*
- No `fetch()` of local files either (same `file://` restriction applies to fetch, not just modules). Any static data — the sprite manifest — ships as a plain `.js` file assigning a global object, never `.json` loaded at runtime. *(pitfalls.md #1)*
- This agent's own environment usually cannot open a real `file://` page or start a local server to check one (classifier blocks the latter as "Undermining Oversight"). Every manual-visual-verification step in this plan is explicitly called out and deferred to the human partner — it is not optional busywork, it is the only check that catches a silently-wrong result. *(pitfalls.md #2)*
- Canvas is fixed at 900×600 (`BH.Constants.CANVAS_WIDTH/HEIGHT`); no responsive scaling in v1.
- Never use `eval()` or `new Function()` on the player's formula text — `js/formula.js` is a hand-written recursive-descent parser/evaluator restricted to the grammar in Task 3.
- A single confirmed hit ends the match immediately (sudden death) — there is no HP/health pool anywhere in this game.
- Terrain destruction is real and persists: `js/terrain.js` is the single source of truth for every column's current height; nothing else caches or recomputes it independently.
- The two character platforms (leftmost and rightmost columns) are fixed height and never destructible; only the columns between them are.
- Every sprite's pixel coordinates live only in `assets/sprite-manifest.js`; no other file hardcodes a sheet pixel offset.
- A syntactically invalid formula never consumes a turn and never increments the shot counter; any syntactically valid formula does, regardless of what it does at runtime (including producing NaN/Infinity on every sample).
- Every file that holds pure logic (no DOM/canvas/Image calls) follows the dual-export pattern below, attaches to `window.BH`, and also sets `module.exports` (Node), under one shared namespace object so later files can extend it:

```js
(function (root) {
  const Thing = { /* ... */ };
  root.BH = root.BH || {};
  root.BH.Thing = Thing;
  if (typeof module !== 'undefined' && module.exports) module.exports = Thing;
})(typeof window !== 'undefined' ? window : globalThis);
```

- Pure-logic tests run with `node --test tests/`. Files with real DOM/canvas/Image/event work (`js/sprites.js`, `js/main.js`) are verified manually in a browser instead — each such task says so explicitly and gives the exact thing to look at.

## Review Focus

From the spritesheet-game pitfalls checklist (`building-games-from-spritesheets` skill), applied to this project:

- **#3 Sprite ID visual confirmation** — every sprite in `assets/sprite-manifest.js` must exactly match the already-visually-confirmed crop recorded in `docs/design.md`'s Asset Recon table (same name, same `x,y,w,h`) — tested in Task 1.
- **#4 Sprite facing/rotation** — **N/A for this project**: every sprite here is a static icon (a face, a block texture, a decoration) with no directional facing and nothing is ever rotated at draw time; the reviewer should confirm `js/sprites.js` never passes an angle/rotation into a `ctx.rotate` call, i.e. confirm the N/A claim is actually true in the code, not just assumed.
- **#5 Hitbox size vs. draw size** — `CHARACTER_RADIUS` (24px) must stay meaningfully smaller than half of `CHARACTER_DRAW_SIZE` (72px) and both constants, not ad hoc numbers, must be what collision and drawing actually use — tested in Task 2 (constants) and exercised in Task 7 (trajectory).
- **#6 Off-screen culling** — **largely N/A**: a shot is resolved as one complete pure computation (`BH.Trajectory.resolveShot`), not a live entity simulated frame-by-frame that could accumulate off-screen; the one thing to confirm is that the shot-trace *animation* in Task 10 always terminates once `progress` reaches 1 rather than running indefinitely.
- **#7 Clamp `dt`** — the `requestAnimationFrame` loop in `js/main.js` (Task 9/10) must clamp `dt` (e.g. `Math.min(rawDt, 1/30)`) before using it to advance the shot-trace animation, so returning to a backgrounded tab can't skip or corrupt the animation.
- **#8 Draw order** — fixed render order, back to front: decorations (50% alpha) → terrain blocks → characters → the in-flight shot trace/marker → HUD (turn label, shot counter, formula box, game-over overlay) — tested by manual verification in Tasks 9–11.
- **#9 Visual feedback for timed/animated effects** — the shot-trace animation must be a deterministic, pure function of elapsed time (`BH.Trajectory.pointAtProgress`), not something only ever eyeballed — tested in Task 7.
- **#10 Idempotent state transitions** — `BH.Game.declareWinner` must transition `mode` from `'playing'` to `'gameover'` at most once and report whether it just did; a second call after the game is already over must be a no-op that returns `false` — tested in Task 6.
- **#11 Runtime-tinted sprite caching** — **N/A for this project**: no sprite is ever recolored at runtime; the four face colors each come from their own native manifest entry. The reviewer should confirm `js/sprites.js` contains no `globalCompositeOperation`/offscreen-canvas tinting code at all (confirming the N/A claim, not just trusting it).

Game-logic specific (this spec's own likely failure modes, not from the generic checklist):

- A shot that dives steeply right at launch must never register as hitting or blocking against the shooter's *own* platform column — tested in Task 7 (`resolveShot` self-column-exclusion case).
- A formula that parses but evaluates to NaN/Infinity at a sampled point must resolve as a miss at that point (not a free retry, not an infinite sample loop) — tested in Task 7.
- Destroying a block must actually shrink that column for every subsequent shot and redraw, not just the current frame — tested in Task 4 (`destroyTopBlock`) and Task 8 (`combat.takeTurn` mutating shared terrain state).
- A non-destructible platform column (either player's) must still physically block a low shot (solid ground), while never losing a block when hit — tested in Task 4 and Task 7.

---

## Task 1: Sprite manifest

**Files:**
- Create: `assets/sprite-manifest.js`
- Test: `tests/sprite-manifest.test.js`

**Interfaces:**
- Produces: `BH.Manifest` (and `module.exports` in Node), shaped as:
  ```js
  {
    sheets: { spritesheet_default: { path: "assets/spritesheet_default.png", width: 704, height: 704 } },
    sprites: { "<name>": { sheet: "spritesheet_default", x: Number, y: Number, w: Number, h: Number } }
  }
  ```
  Every sprite below is already visually confirmed (see `docs/design.md` → Asset Recon) — this task only needs to transcribe the table exactly, not re-identify anything:

  | name | x | y | w | h |
  |---|---|---|---|---|
  | `face_square_orange` | 576 | 0 | 64 | 64 |
  | `face_square_red` | 576 | 64 | 64 | 64 |
  | `face_square_purple` | 576 | 128 | 64 | 64 |
  | `face_square_green` | 576 | 192 | 64 | 64 |
  | `face_circle_orange` | 576 | 256 | 64 | 64 |
  | `face_circle_red` | 576 | 320 | 64 | 64 |
  | `face_circle_purple` | 576 | 384 | 64 | 64 |
  | `face_circle_green` | 576 | 448 | 64 | 64 |
  | `block_brick` | 320 | 320 | 64 | 64 |
  | `block_bars` | 256 | 384 | 64 | 64 |
  | `block_hatch` | 256 | 192 | 64 | 64 |
  | `block_plain` | 320 | 576 | 64 | 64 |
  | `deco_cloud` | 0 | 0 | 128 | 128 |
  | `deco_tree` | 640 | 64 | 64 | 64 |
  | `deco_castle` | 640 | 320 | 64 | 64 |
  | `deco_mountain` | 192 | 64 | 64 | 64 |
  | `deco_pine` | 128 | 320 | 64 | 64 |
  | `deco_heart` | 192 | 320 | 64 | 64 |
  | `deco_gem` | 192 | 512 | 64 | 64 |
  | `deco_flag` | 192 | 576 | 64 | 64 |

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const manifest = require('../assets/sprite-manifest.js');

const REQUIRED = ['face_square_orange','face_square_red','face_square_purple','face_square_green',
  'face_circle_orange','face_circle_red','face_circle_purple','face_circle_green',
  'block_brick','block_bars','block_hatch','block_plain',
  'deco_cloud','deco_tree','deco_castle','deco_mountain','deco_pine','deco_heart','deco_gem','deco_flag'];

test('manifest has the one sheet with known dimensions', () => {
  assert.equal(manifest.sheets.spritesheet_default.width, 704);
  assert.equal(manifest.sheets.spritesheet_default.height, 704);
});

test('manifest defines every required sprite within sheet bounds', () => {
  for (const name of REQUIRED) {
    const s = manifest.sprites[name];
    assert.ok(s, `missing sprite: ${name}`);
    assert.equal(s.sheet, 'spritesheet_default');
    assert.ok(s.w > 0 && s.h > 0);
    const sheet = manifest.sheets[s.sheet];
    assert.ok(s.x >= 0 && s.y >= 0);
    assert.ok(s.x + s.w <= sheet.width);
    assert.ok(s.y + s.h <= sheet.height);
  }
});

test('the 8 character sprites sit in the confirmed column, one per row 0-7', () => {
  const names = ['face_square_orange','face_square_red','face_square_purple','face_square_green',
    'face_circle_orange','face_circle_red','face_circle_purple','face_circle_green'];
  names.forEach((name, row) => {
    assert.equal(manifest.sprites[name].x, 576);
    assert.equal(manifest.sprites[name].y, row * 64);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/sprite-manifest.test.js`
Expected: FAIL (`Cannot find module '../assets/sprite-manifest.js'`)

- [ ] **Step 3: Write `assets/sprite-manifest.js`**

Transcribe the table above exactly, in the dual-export format from Global Constraints.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/sprite-manifest.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add assets/sprite-manifest.js tests/sprite-manifest.test.js assets/spritesheet_default.png docs/
git commit -m "feat: add sprite manifest for Formula Duel"
```

---

## Task 2: Constants

**Files:**
- Create: `js/constants.js`
- Test: `tests/constants.test.js`

**Interfaces:**
- Produces: `BH.Constants` — all values below, exact:

```js
BH.Constants = {
  CANVAS_WIDTH: 900,
  CANVAS_HEIGHT: 600,
  GROUND_Y: 560,
  BLOCK_SIZE: 60,
  TERRAIN_COLUMNS: 15,
  PLATFORM_COLUMN_HEIGHT: 4,
  MIN_STACK_HEIGHT: 1,
  MAX_STACK_HEIGHT: 6,
  CHARACTER_RADIUS: 24,
  CHARACTER_DRAW_SIZE: 72,
  PIXELS_PER_UNIT: 40,
  SAMPLE_STEP_PX: 4,
  MAX_SAMPLES: 5000,
  ARENA_MARGIN_PX: 60,
  Y_MARGIN_PX: 600,
  DECORATION_COUNT: 10,
  DECORATION_ALPHA: 0.5,
  SHOT_TRACE_SPEED_PX_PER_SEC: 900,
  BLOCK_TEXTURES: ['block_brick', 'block_bars', 'block_hatch', 'block_plain'],
  DECORATION_POOL: ['deco_cloud', 'deco_tree', 'deco_castle', 'deco_mountain', 'deco_pine', 'deco_heart', 'deco_gem', 'deco_flag'],
  PLAYER_DEFS: [
    { id: 0, shape: 'circle', sprite: 'face_circle_orange', columnIndex: 0, direction: 1 },
    { id: 1, shape: 'square', sprite: 'face_square_purple', columnIndex: 14, direction: -1 }
  ]
};
```

(`columnIndex: 14` is `TERRAIN_COLUMNS - 1`; written as a literal here since it's a fixed pin, not a computed default.)

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const C = require('../js/constants.js');

test('core constants are pinned as specified', () => {
  assert.equal(C.CANVAS_WIDTH, 900);
  assert.equal(C.CANVAS_HEIGHT, 600);
  assert.equal(C.GROUND_Y, 560);
  assert.equal(C.BLOCK_SIZE, 60);
  assert.equal(C.TERRAIN_COLUMNS, 15);
  assert.equal(C.PLATFORM_COLUMN_HEIGHT, 4);
  assert.equal(C.CHARACTER_RADIUS, 24);
  assert.equal(C.CHARACTER_DRAW_SIZE, 72);
  assert.ok(C.CHARACTER_RADIUS < C.CHARACTER_DRAW_SIZE / 2);
});

test('player defs name opposite columns and opposite directions', () => {
  assert.equal(C.PLAYER_DEFS[0].columnIndex, 0);
  assert.equal(C.PLAYER_DEFS[1].columnIndex, C.TERRAIN_COLUMNS - 1);
  assert.equal(C.PLAYER_DEFS[0].direction, 1);
  assert.equal(C.PLAYER_DEFS[1].direction, -1);
});

test('block textures and decoration pool are non-empty arrays of strings', () => {
  assert.ok(Array.isArray(C.BLOCK_TEXTURES) && C.BLOCK_TEXTURES.length > 0);
  assert.ok(Array.isArray(C.DECORATION_POOL) && C.DECORATION_POOL.length > 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/constants.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/constants.js`** with the exact object above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/constants.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/constants.js tests/constants.test.js
git commit -m "feat: add tuning constants"
```

---

## Task 3: Formula parser/evaluator

**Files:**
- Create: `js/formula.js`
- Test: `tests/formula.test.js`

**Interfaces:**
- Produces: `BH.Formula = { compile(text) -> {ok: true, fn: (x: number) => number} | {ok: false, error: string} }`

Grammar (recursive-descent, standard precedence — exponent binds tighter than unary minus, which binds tighter than `*`/`/`, which binds tighter than `+`/`-`; `^` is right-associative):

```
expression := term (('+' | '-') term)*
term       := unary (('*' | '/') unary)*
unary      := '-' unary | power
power      := atom ('^' unary)?
atom       := NUMBER
            | 'pi' | 'e'
            | 'x'
            | ('sin' | 'cos' | 'tan' | 'sqrt' | 'abs') '(' expression ')'
            | '(' expression ')'
```

No implicit multiplication (`2x`, `2(x+1)` are parse errors — `*` is always required). Whitespace is ignored between tokens. `compile` tokenizes the whole string, parses it into an AST with the grammar above, and on any syntax error (unexpected token, unexpected end of input, trailing input after a complete expression) returns `{ok: false, error}` with a short human-readable message — never throws. On success it returns `{ok: true, fn}` where `fn(x)` walks the AST evaluating `+ - * /` arithmetically, `^` as `Math.pow`, `sin/cos/tan/sqrt/abs` as the matching `Math.*` call, `pi`/`e` as `Math.PI`/`Math.E`, and `x` as the argument — `fn` itself never throws and may return `NaN`/`Infinity` (that is a valid, expected result left for the caller to interpret, not a parser concern).

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Formula = require('../js/formula.js');

function fnOf(text) {
  const c = Formula.compile(text);
  assert.equal(c.ok, true, `expected "${text}" to compile, got error: ${c.error}`);
  return c.fn;
}

test('polynomial from the spec example: -x^2 + 3', () => {
  const fn = fnOf('-x^2 + 3');
  assert.ok(Math.abs(fn(0) - 3) < 1e-9);
  assert.ok(Math.abs(fn(1) - 2) < 1e-9);
  assert.ok(Math.abs(fn(-1) - 2) < 1e-9);
});

test('basic arithmetic and precedence: x*2-1', () => {
  const fn = fnOf('x*2-1');
  assert.ok(Math.abs(fn(3) - 5) < 1e-9);
});

test('parentheses override precedence: (x+1)*2', () => {
  const fn = fnOf('(x+1)*2');
  assert.ok(Math.abs(fn(3) - 8) < 1e-9);
});

test('right-associative exponent: 2^3^2 is 2^(3^2) = 512, not (2^3)^2 = 64', () => {
  const fn = fnOf('2^3^2');
  assert.ok(Math.abs(fn(0) - 512) < 1e-9);
});

test('trig/sqrt/abs functions and constants', () => {
  assert.ok(Math.abs(fnOf('sin(x)')(0) - 0) < 1e-9);
  assert.ok(Math.abs(fnOf('cos(x)')(0) - 1) < 1e-9);
  assert.ok(Math.abs(fnOf('sqrt(x)')(4) - 2) < 1e-9);
  assert.ok(Math.abs(fnOf('abs(-x)')(3) - 3) < 1e-9);
  assert.ok(Math.abs(fnOf('pi')(0) - Math.PI) < 1e-9);
  assert.ok(Math.abs(fnOf('e')(0) - Math.E) < 1e-9);
});

test('a formula that is valid syntax but blows up at runtime still compiles, and fn returns a non-finite number', () => {
  const fn = fnOf('1/x');
  assert.equal(fn(0), Infinity);
  const fn2 = fnOf('sqrt(-x)');
  assert.ok(Number.isNaN(fn2(1)));
});

test('implicit multiplication is rejected, not tolerated', () => {
  assert.equal(Formula.compile('2x').ok, false);
  assert.equal(Formula.compile('2(x+1)').ok, false);
});

test('malformed input is rejected with an error, not a throw', () => {
  for (const bad of ['', 'x +', '((x)', 'x ^', 'foo(x)', '1 2']) {
    const c = Formula.compile(bad);
    assert.equal(c.ok, false, `expected "${bad}" to fail to compile`);
    assert.equal(typeof c.error, 'string');
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/formula.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/formula.js`** per the grammar above: a tokenizer, a recursive-descent parser producing an AST, and an `evaluate(node, x)` walker, wired behind the single `compile(text)` entry point.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/formula.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/formula.js tests/formula.test.js
git commit -m "feat: add safe formula parser/evaluator"
```

---

## Task 4: Terrain generation

**Files:**
- Create: `js/terrain.js`
- Test: `tests/terrain.test.js`

**Interfaces:**
- Consumes: `BH.Constants`
- Produces: `BH.Terrain = { generate(rng) -> state, topY(column) -> number, destroyTopBlock(state, columnIndex) -> boolean }`
  - `state = { columns: Array<{ height: number, destructible: boolean, blockTextures: string[] }> }`, `columns.length === TERRAIN_COLUMNS`.
  - `rng` is a required `() -> number in [0,1)` function (never `Math.random` called internally — callers always pass one explicitly, matching the pattern the sibling game's spawner uses).
  - `generate(rng)`: column `0` and column `TERRAIN_COLUMNS - 1` are `{ height: PLATFORM_COLUMN_HEIGHT, destructible: false, blockTextures: Array(PLATFORM_COLUMN_HEIGHT).fill('block_brick') }`. Every other column gets `height = MIN_STACK_HEIGHT + Math.floor(rng() * (MAX_STACK_HEIGHT - MIN_STACK_HEIGHT + 1))`, `destructible: true`, and `blockTextures` of that length, each entry `BLOCK_TEXTURES[Math.floor(rng() * BLOCK_TEXTURES.length)]` (one `rng()` call per block, plus one for the height — in column order, height-roll then one roll per texture before moving to the next column).
  - `topY(column)` returns `GROUND_Y - column.height * BLOCK_SIZE` (the pixel y of that column's current top surface; a column with `height: 0` returns `GROUND_Y` itself — bare ground is still solid).
  - `destroyTopBlock(state, columnIndex)`: if `state.columns[columnIndex].destructible` is false, or its `height` is already `0`, do nothing and return `false`. Otherwise decrement `height` by 1, `blockTextures.pop()`, and return `true`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Terrain = require('../js/terrain.js');
const C = require('../js/constants.js');

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

test('generate produces TERRAIN_COLUMNS columns with fixed, non-destructible end platforms', () => {
  const state = Terrain.generate(lcg(1));
  assert.equal(state.columns.length, C.TERRAIN_COLUMNS);
  const first = state.columns[0], last = state.columns[C.TERRAIN_COLUMNS - 1];
  assert.equal(first.height, C.PLATFORM_COLUMN_HEIGHT);
  assert.equal(first.destructible, false);
  assert.equal(last.height, C.PLATFORM_COLUMN_HEIGHT);
  assert.equal(last.destructible, false);
});

test('middle columns are destructible, within the configured height range, with one texture per block', () => {
  const state = Terrain.generate(lcg(7));
  for (let i = 1; i < C.TERRAIN_COLUMNS - 1; i++) {
    const col = state.columns[i];
    assert.equal(col.destructible, true);
    assert.ok(col.height >= C.MIN_STACK_HEIGHT && col.height <= C.MAX_STACK_HEIGHT);
    assert.equal(col.blockTextures.length, col.height);
    for (const tex of col.blockTextures) assert.ok(C.BLOCK_TEXTURES.includes(tex));
  }
});

test('topY: a height-4 column sits 4 blocks above GROUND_Y; height-0 column is bare ground', () => {
  assert.equal(Terrain.topY({ height: 4 }), C.GROUND_Y - 4 * C.BLOCK_SIZE);
  assert.equal(Terrain.topY({ height: 0 }), C.GROUND_Y);
});

test('destroyTopBlock shrinks a destructible column by exactly one block and returns true', () => {
  const state = { columns: [{ height: 3, destructible: true, blockTextures: ['a', 'b', 'c'] }] };
  assert.equal(Terrain.destroyTopBlock(state, 0), true);
  assert.equal(state.columns[0].height, 2);
  assert.deepEqual(state.columns[0].blockTextures, ['a', 'b']);
});

test('destroyTopBlock on a non-destructible or already-empty column is a no-op and returns false', () => {
  const platform = { columns: [{ height: 4, destructible: false, blockTextures: ['x', 'x', 'x', 'x'] }] };
  assert.equal(Terrain.destroyTopBlock(platform, 0), false);
  assert.equal(platform.columns[0].height, 4);

  const empty = { columns: [{ height: 0, destructible: true, blockTextures: [] }] };
  assert.equal(Terrain.destroyTopBlock(empty, 0), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/terrain.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/terrain.js`** per the rules above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/terrain.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/terrain.js tests/terrain.test.js
git commit -m "feat: add procedural destructible terrain generation"
```

---

## Task 5: Decorations

**Files:**
- Create: `js/decorations.js`
- Test: `tests/decorations.test.js`

**Interfaces:**
- Consumes: `BH.Constants`
- Produces: `BH.Decorations = { generate(rng) -> Array<{ sprite: string, x: number, y: number }> }`
  - Returns exactly `DECORATION_COUNT` entries. For each: `sprite = DECORATION_POOL[Math.floor(rng() * DECORATION_POOL.length)]`, `x = rng() * CANVAS_WIDTH`, `y = rng() * GROUND_Y` (one `rng()` call per field, sprite then x then y, in that order, before moving to the next entry). Purely cosmetic — no other module ever reads these for collision.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Decorations = require('../js/decorations.js');
const C = require('../js/constants.js');

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

test('generate returns exactly DECORATION_COUNT entries from the pool, within bounds', () => {
  const decos = Decorations.generate(lcg(3));
  assert.equal(decos.length, C.DECORATION_COUNT);
  for (const d of decos) {
    assert.ok(C.DECORATION_POOL.includes(d.sprite));
    assert.ok(d.x >= 0 && d.x <= C.CANVAS_WIDTH);
    assert.ok(d.y >= 0 && d.y <= C.GROUND_Y);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/decorations.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/decorations.js`** per the rules above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/decorations.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/decorations.js tests/decorations.test.js
git commit -m "feat: add randomized background decorations"
```

---

## Task 6: Game state machine

**Files:**
- Create: `js/game.js`
- Test: `tests/game.test.js`

**Interfaces:**
- Consumes: `BH.Constants.PLAYER_DEFS`, `BH.Terrain.generate` (Task 4), `BH.Decorations.generate` (Task 5)
- Produces: `BH.Game = { create(rng) -> state, endTurn(state), declareWinner(state, playerId) -> boolean, restart(state, rng) -> state }`
  - `state = { mode: 'playing', turn: 0, shotCount: 0, winner: null, players: [...structuredClone of PLAYER_DEFS...], terrain: BH.Terrain.generate(rng), decorations: BH.Decorations.generate(rng) }`. `players` must be independent copies (not the same array/objects as `BH.Constants.PLAYER_DEFS`), so later mutation of one match's state can never leak into another.
  - `endTurn(state)`: if `state.mode === 'playing'`, set `state.turn = 1 - state.turn`; otherwise does nothing.
  - `declareWinner(state, playerId)`: if `state.mode === 'playing'`, set `state.mode = 'gameover'`, `state.winner = playerId`, return `true`. If already `'gameover'`, change nothing and return `false`.
  - `restart(state, rng)`: ignores the passed-in `state` entirely and returns `BH.Game.create(rng)` — a completely fresh match.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Game = require('../js/game.js');
const C = require('../js/constants.js');

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

test('create builds a fresh, independent playing state', () => {
  const state = Game.create(lcg(1));
  assert.equal(state.mode, 'playing');
  assert.equal(state.turn, 0);
  assert.equal(state.shotCount, 0);
  assert.equal(state.winner, null);
  assert.equal(state.players.length, 2);
  assert.equal(state.terrain.columns.length, C.TERRAIN_COLUMNS);
  assert.equal(state.decorations.length, C.DECORATION_COUNT);
  assert.notEqual(state.players, C.PLAYER_DEFS);
});

test('endTurn flips turn between 0 and 1 while playing', () => {
  const state = Game.create(lcg(1));
  Game.endTurn(state);
  assert.equal(state.turn, 1);
  Game.endTurn(state);
  assert.equal(state.turn, 0);
});

test('declareWinner transitions exactly once (idempotent)', () => {
  const state = Game.create(lcg(1));
  assert.equal(Game.declareWinner(state, 0), true);
  assert.equal(state.mode, 'gameover');
  assert.equal(state.winner, 0);
  assert.equal(Game.declareWinner(state, 1), false);
  assert.equal(state.winner, 0); // unchanged by the second call
});

test('endTurn is a no-op once the game is over', () => {
  const state = Game.create(lcg(1));
  Game.declareWinner(state, 0);
  const turnBefore = state.turn;
  Game.endTurn(state);
  assert.equal(state.turn, turnBefore);
});

test('restart returns a brand new playing state', () => {
  const state = Game.create(lcg(1));
  Game.declareWinner(state, 0);
  const fresh = Game.restart(state, lcg(2));
  assert.equal(fresh.mode, 'playing');
  assert.equal(fresh.winner, null);
  assert.equal(fresh.shotCount, 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/game.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/game.js`** per the rules above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/game.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/game.js tests/game.test.js
git commit -m "feat: add turn/game-state machine with idempotent game-over"
```

---

## Task 7: Trajectory resolution

**Files:**
- Create: `js/trajectory.js`
- Test: `tests/trajectory.test.js`

**Interfaces:**
- Consumes: `BH.Constants`
- Produces: `BH.Trajectory = { resolveShot(fn, shooter, opponent, terrainState, direction) -> result, pointAtProgress(path, progress) -> {x, y} }`
  - `shooter = {x, y, columnIndex}`, `opponent = {x, y}` (opponent's hitbox center, already offset above their feet), `terrainState = {columns: [...]}` (as produced by `BH.Terrain.generate`), `direction` is `1` or `-1`.
  - `result = { outcome: 'hit' | 'blocked' | 'miss', path: Array<{x, y}>, hitColumnIndex: number | null }`.

`resolveShot` algorithm:

```
mathStep = SAMPLE_STEP_PX / PIXELS_PER_UNIT
mathX = mathStep
path = []
repeat up to MAX_SAMPLES times:
  canvasX = shooter.x + direction * mathX * PIXELS_PER_UNIT
  if canvasX < -ARENA_MARGIN_PX or canvasX > CANVAS_WIDTH + ARENA_MARGIN_PX:
    return { outcome: 'miss', path, hitColumnIndex: null }

  y = fn(mathX)
  if y is not finite (use Number.isFinite):
    return { outcome: 'miss', path, hitColumnIndex: null }   // path NOT extended with this point

  canvasY = shooter.y - y * PIXELS_PER_UNIT
  path.push({ x: canvasX, y: canvasY })

  if canvasY < -Y_MARGIN_PX or canvasY > CANVAS_HEIGHT + Y_MARGIN_PX:
    return { outcome: 'miss', path, hitColumnIndex: null }

  dx = canvasX - opponent.x; dy = canvasY - opponent.y
  if dx*dx + dy*dy <= CHARACTER_RADIUS * CHARACTER_RADIUS:
    return { outcome: 'hit', path, hitColumnIndex: null }

  columnIndex = Math.floor(canvasX / BLOCK_SIZE)
  if columnIndex is a valid index (0 <= columnIndex < TERRAIN_COLUMNS) and columnIndex !== shooter.columnIndex:
    topY = GROUND_Y - terrainState.columns[columnIndex].height * BLOCK_SIZE
    if canvasY >= topY:
      return { outcome: 'blocked', path, hitColumnIndex: columnIndex }

  mathX += mathStep

// loop exhausted MAX_SAMPLES
return { outcome: 'miss', path, hitColumnIndex: null }
```

Note the shooter's own `columnIndex` is the only column ever skipped in the blocked-check — every other column, including the opponent's platform, is checked normally (a non-destructible platform still physically blocks a low shot, it just can never itself be destroyed).

`pointAtProgress(path, progress)`: if `path.length === 0` return `{x: 0, y: 0}`; if `path.length === 1` return `path[0]`. Otherwise walk the polyline's segments, summing segment lengths, and linearly interpolate the point that lies at `progress * totalLength` along it (clamp `progress` to `[0, 1]` first; `progress <= 0` returns `path[0]`, `progress >= 1` returns the last point).

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Trajectory = require('../js/trajectory.js');
const C = require('../js/constants.js');

function flatTerrain(overrides = {}) {
  const columns = [];
  for (let i = 0; i < C.TERRAIN_COLUMNS; i++) {
    if (i === 0 || i === C.TERRAIN_COLUMNS - 1) {
      columns.push({ height: C.PLATFORM_COLUMN_HEIGHT, destructible: false, blockTextures: [] });
    } else {
      columns.push({ height: 0, destructible: true, blockTextures: [] });
    }
  }
  Object.entries(overrides).forEach(([i, height]) => { columns[i].height = height; });
  return { columns };
}

const shooter = { x: 30, y: C.GROUND_Y - C.PLATFORM_COLUMN_HEIGHT * C.BLOCK_SIZE, columnIndex: 0 }; // (30, 320)
const opponentFeetY = C.GROUND_Y - C.PLATFORM_COLUMN_HEIGHT * C.BLOCK_SIZE; // 320
const opponent = { x: 870, y: opponentFeetY - C.CHARACTER_RADIUS }; // (870, 296)

test('a flat shot aimed exactly at the opponent height scores a hit over clear terrain', () => {
  const fn = () => C.CHARACTER_RADIUS / C.PIXELS_PER_UNIT; // 0.6: lands exactly on opponent's hitbox center
  const result = Trajectory.resolveShot(fn, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'hit');
  assert.equal(result.hitColumnIndex, null);
  assert.ok(result.path.length > 0);
});

test('a flat shot into a tall middle stack is blocked, not a hit or a pass-through', () => {
  const fn = () => 0; // flat at launch height
  const result = Trajectory.resolveShot(fn, shooter, opponent, flatTerrain({ 7: 6 }), 1);
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.hitColumnIndex, 7);
});

test('a shot that exits the arena horizontally with no target in range is a miss', () => {
  const fn = () => 0;
  const farOpponent = { x: -9999, y: -9999 };
  const result = Trajectory.resolveShot(fn, shooter, farOpponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.equal(result.hitColumnIndex, null);
});

test('a formula producing a non-finite value resolves as an immediate miss, not a retry or a crash', () => {
  const fn = (x) => Math.sqrt(-x); // negative input for every mathX > 0 => NaN
  const result = Trajectory.resolveShot(fn, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.equal(result.path.length, 0);
});

test('a formula that flies far above the arena resolves as a miss once past the y margin', () => {
  const fn = () => 1000;
  const result = Trajectory.resolveShot(fn, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'miss');
  assert.ok(result.path.length >= 1);
});

test('a steep instant dive ignores the shooter\'s own platform column but is still blocked by solid ground in the very next column', () => {
  const fn = () => -10; // dives deep below ground immediately
  const result = Trajectory.resolveShot(fn, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.hitColumnIndex, 1); // not 0 (shooter's own column), which must be skipped
});

test('a flat shot that clips the opponent\'s own platform edge is blocked there, never a hit, even though the platform is non-destructible', () => {
  const fn = () => 0; // flat at launch height, same as opponent's platform surface
  const result = Trajectory.resolveShot(fn, shooter, opponent, flatTerrain(), 1);
  assert.equal(result.outcome, 'blocked');
  assert.equal(result.hitColumnIndex, C.TERRAIN_COLUMNS - 1); // opponent's own platform column, 14
});

test('pointAtProgress interpolates along the path by arc length', () => {
  const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  assert.deepEqual(Trajectory.pointAtProgress(path, 0), { x: 0, y: 0 });
  assert.deepEqual(Trajectory.pointAtProgress(path, 1), { x: 10, y: 10 });
  assert.deepEqual(Trajectory.pointAtProgress(path, 0.5), { x: 10, y: 0 }); // halfway along a length-20 path
});

test('pointAtProgress handles degenerate paths', () => {
  assert.deepEqual(Trajectory.pointAtProgress([], 0.5), { x: 0, y: 0 });
  assert.deepEqual(Trajectory.pointAtProgress([{ x: 5, y: 5 }], 0.5), { x: 5, y: 5 });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/trajectory.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/trajectory.js`** per the algorithm above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/trajectory.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/trajectory.js tests/trajectory.test.js
git commit -m "feat: add curve-sampling trajectory resolution"
```

---

## Task 8: Combat (turn orchestration)

**Files:**
- Create: `js/combat.js`
- Test: `tests/combat.test.js`

**Interfaces:**
- Consumes: `BH.Formula.compile` (Task 3), `BH.Terrain.topY` / `destroyTopBlock` (Task 4), `BH.Game.endTurn` / `declareWinner` (Task 6), `BH.Trajectory.resolveShot` (Task 7), `BH.Constants` (`BLOCK_SIZE`, `CHARACTER_RADIUS`)
- Produces: `BH.Combat = { takeTurn(state, formulaText) -> { ok: true, outcome: 'hit'|'blocked'|'miss', path: Array, gameOver: boolean } | { ok: false, error: string } }`

`takeTurn` behavior, in order:
1. Compile `formulaText` via `BH.Formula.compile`. If it fails, return `{ ok: false, error }` immediately — `state.shotCount` and `state.turn` are untouched.
2. Otherwise increment `state.shotCount` by 1 (every syntactically valid formula counts as a shot, regardless of its outcome).
3. Look up the shooter as `state.players[state.turn]` and the opponent as the other entry in `state.players`.
4. Build `shooterPos = { x: shooterDef.columnIndex*BLOCK_SIZE + BLOCK_SIZE/2, y: BH.Terrain.topY(state.terrain.columns[shooterDef.columnIndex]), columnIndex: shooterDef.columnIndex }` and `opponentPos = { x: opponentDef.columnIndex*BLOCK_SIZE + BLOCK_SIZE/2, y: BH.Terrain.topY(state.terrain.columns[opponentDef.columnIndex]) - CHARACTER_RADIUS }`.
5. Call `BH.Trajectory.resolveShot(compiled.fn, shooterPos, opponentPos, state.terrain, shooterDef.direction)`.
6. If the outcome is `'hit'`: `gameOver = BH.Game.declareWinner(state, shooterDef.id)`.
7. Otherwise: if the outcome is `'blocked'` and `hitColumnIndex` is not `null`, call `BH.Terrain.destroyTopBlock(state.terrain, hitColumnIndex)` (its own no-op-on-platform rule already protects non-destructible columns); then call `BH.Game.endTurn(state)`; `gameOver = false`.
8. Return `{ ok: true, outcome, path, gameOver }`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Combat = require('../js/combat.js');
const Game = require('../js/game.js');
const C = require('../js/constants.js');

function flatState() {
  const state = Game.create(() => 0.0001); // near-minimum rolls from the real generator
  for (let i = 1; i < C.TERRAIN_COLUMNS - 1; i++) {
    state.terrain.columns[i].height = 0;
    state.terrain.columns[i].blockTextures = [];
  }
  return state;
}

test('a parse error does not consume a turn or a shot', () => {
  const state = flatState();
  const result = Combat.takeTurn(state, 'x +');
  assert.equal(result.ok, false);
  assert.equal(typeof result.error, 'string');
  assert.equal(state.shotCount, 0);
  assert.equal(state.turn, 0);
});

test('a valid shot that hits ends the game, crediting the shooter, and counts the shot', () => {
  const state = flatState();
  const hitValue = C.CHARACTER_RADIUS / C.PIXELS_PER_UNIT;
  const result = Combat.takeTurn(state, String(hitValue));
  assert.equal(result.ok, true);
  assert.equal(result.outcome, 'hit');
  assert.equal(result.gameOver, true);
  assert.equal(state.mode, 'gameover');
  assert.equal(state.winner, 0);
  assert.equal(state.shotCount, 1);
});

test('a blocked shot destroys exactly one block in the hit column and passes the turn', () => {
  const state = flatState();
  state.terrain.columns[7].height = 6;
  state.terrain.columns[7].blockTextures = Array(6).fill('block_brick');
  const result = Combat.takeTurn(state, '0');
  assert.equal(result.ok, true);
  assert.equal(result.outcome, 'blocked');
  assert.equal(state.terrain.columns[7].height, 5);
  assert.equal(state.turn, 1);
  assert.equal(state.mode, 'playing');
  assert.equal(state.shotCount, 1);
});

test('a miss passes the turn and still counts the shot', () => {
  const state = flatState();
  const result = Combat.takeTurn(state, '1000');
  assert.equal(result.ok, true);
  assert.equal(result.outcome, 'miss');
  assert.equal(state.turn, 1);
  assert.equal(state.shotCount, 1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/combat.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/combat.js`** per the behavior above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/combat.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/combat.js tests/combat.test.js
git commit -m "feat: add combat turn orchestration"
```

---

## Task 9: HTML/CSS scaffold, sprite loader, and a static first render

**Files:**
- Create: `index.html`, `css/style.css`, `js/sprites.js`, `js/main.js`

**Interfaces:**
- Consumes: `BH.Manifest` (Task 1), `BH.Constants`, `BH.Game.create` (Task 6)
- Produces: `BH.SpriteSheet = { loadAll(onReady), draw(ctx, name, x, y, size, alpha) }`
  - `loadAll(onReady)` creates one `Image` per sheet in the manifest (just the one sheet here) and calls `onReady()` once it has fired `onload`.
  - `draw(ctx, name, x, y, size, alpha = 1)` looks up the sprite's rect from the manifest, sets `ctx.globalAlpha = alpha`, and draws it scaled to `size`×`size`, centered at `(x, y)`, via `ctx.drawImage(image, sx, sy, sw, sh, x - size/2, y - size/2, size, size)`, restoring `globalAlpha` afterward. No rotation and no runtime tinting are ever applied (every color/shape variant has its own native manifest entry) — see Review Focus #4/#11.

- [ ] **Step 1: Create `index.html`**

A `<canvas id="game" width="900" height="600">` plus, in order, `<script>` tags for: `js/constants.js`, `assets/sprite-manifest.js`, `js/formula.js`, `js/terrain.js`, `js/decorations.js`, `js/game.js`, `js/trajectory.js`, `js/combat.js`, `js/sprites.js`, `js/main.js`. Link `css/style.css`. Include a formula input box (`<input id="formula-input">`), a submit control (`<button id="fire-button">Fire</button>`, Enter-to-submit is handled in Task 10), a turn label element, and a shot-counter element — all present in the markup now even though Task 10 wires their behavior, so this task's static render can be checked against the final layout.

- [ ] **Step 2: Create `css/style.css`**

Zero body margin, flex-center the canvas and the formula-input row in the viewport, a dark background color behind it, simple readable styling for the formula box/turn label/shot counter.

- [ ] **Step 3: Implement `js/sprites.js`** per the signatures above.

- [ ] **Step 4: Implement a bring-up `js/main.js`**

On load, call `BH.Game.create(Math.random)` to get a state, then `BH.SpriteSheet.loadAll(() => renderStatic(state))` where `renderStatic` draws, in order (Review Focus #8): every decoration at `DECORATION_ALPHA` (via `BH.SpriteSheet.draw(ctx, deco.sprite, deco.x, deco.y, 64, DECORATION_ALPHA)`), then every terrain block (for each column, for each block in its stack, draw the matching `blockTextures` entry at `BLOCK_SIZE`×`BLOCK_SIZE`), then both characters (via each player's `sprite` name at `CHARACTER_DRAW_SIZE`, positioned at their column's current `topY` minus half the draw size). (Replaced/extended by Task 10, which adds interactivity.)

- [ ] **Step 5: Manual verification**

Open `index.html` by double-clicking it (a `file://` URL) in Chrome or Edge, and separately in Firefox. Confirm: a row of terrain columns renders with two taller, visually-fixed platforms at the far left and right, each topped by a character (an orange circle on the left, a purple square on the right), scattered faint background decorations are visible behind the terrain, and there are no console errors. This directly checks the "double-click and play" goal.

- [ ] **Step 6: Commit**

```bash
git add index.html css/style.css js/sprites.js js/main.js
git commit -m "feat: add HTML scaffold, sprite loader, and static map render"
```

---

## Task 10: Turn flow — formula input, firing, shot-trace animation

**Files:**
- Modify: `js/main.js` (wire the formula box/fire button/Enter key to `BH.Combat.takeTurn`, run the shot-trace animation, update the turn label and shot counter, show formula errors)

**Interfaces:**
- Consumes: `BH.Combat.takeTurn` (Task 8), `BH.Trajectory.pointAtProgress` (Task 7), `BH.Constants.SHOT_TRACE_SPEED_PX_PER_SEC`

- [ ] **Step 1: Wire submission**

On the fire button's click (and the input's `keydown` for `Enter`), while `state.mode === 'playing'` and no shot animation is currently playing: read the input's value, call `BH.Combat.takeTurn(state, value)`. If `result.ok` is `false`, show `result.error` in a visible error element next to the input and return without clearing the input or starting any animation (Global Constraints: a parse error must never look like it did something). If `result.ok` is `true`, clear the input, update the shot-counter element from `state.shotCount`, and start a shot-trace animation carrying `result.path` (store `{ path: result.path, startTime: performance.now(), afterward: () => onShotResolved(result) }` as the active animation; block further submission until it finishes).

- [ ] **Step 2: Animate the trace**

Each `requestAnimationFrame` tick, compute `dt = Math.min((now - lastTime)/1000, 1/30)` (Review Focus #7), advance the active animation's elapsed time, derive `progress` from elapsed time and the path's total pixel length at `SHOT_TRACE_SPEED_PX_PER_SEC`, draw a small marker at `BH.Trajectory.pointAtProgress(animation.path, progress)` on top of the terrain/characters (Review Focus #8 draw order: marker drawn after characters, before HUD text), and once `progress >= 1`, clear the active animation and call its `afterward()` callback (Review Focus #6: the animation must end here, never run indefinitely).

- [ ] **Step 3: React to the resolved shot**

`onShotResolved(result)`: if `result.gameOver`, trigger the Task 11 game-over overlay. Otherwise update the turn-label element from `state.turn` (e.g. "Circle's turn" / "Square's turn", matching each player's `shape`) so the next player knows it's their turn.

- [ ] **Step 4: Manual verification**

Open `index.html`. Type `-x^2+3` and fire from the left (circle) side; confirm a visible marker traces an arc, the turn passes to the square side, and the shot counter increments. Try an intentionally malformed formula (e.g. `x +`) and confirm an error appears, the input is not cleared, and the turn does not pass. Fire a flat `0` formula into a tall middle stack and confirm its topmost block visually disappears afterward.

- [ ] **Step 5: Commit**

```bash
git add js/main.js
git commit -m "feat: wire formula input, firing, and shot-trace animation"
```

---

## Task 11: Game-over overlay and restart

**Files:**
- Modify: `index.html` (add a hidden game-over overlay element with a winner message, final shot count, and a restart button), `css/style.css` (overlay styling), `js/main.js` (show the overlay exactly once on game-over, wire restart)

**Interfaces:**
- Consumes: `BH.Game.restart` (Task 6)

- [ ] **Step 1: Add the overlay markup and styling**

A full-screen overlay `div`, hidden by default (e.g. `display: none` / a `hidden` class), containing a message placeholder for the winner, a final-shot-count placeholder, and a "Play Again" button.

- [ ] **Step 2: Show it exactly once per game-over**

In `onShotResolved` (Task 10), when `result.gameOver` is `true`, populate the overlay's winner text from the winning player's `shape` (e.g. "Circle wins!") and the shot count from `state.shotCount`, then reveal the overlay. Because `BH.Game.declareWinner` only ever transitions `mode` once (Task 6), and `onShotResolved` only runs once per resolved shot, the overlay is shown exactly once per match without any extra guard needed in `main.js` itself.

- [ ] **Step 3: Wire restart**

On the "Play Again" button's click: `state = BH.Game.restart(state, Math.random)` (reassign the module-level state reference used by the render/animation loop), hide the overlay, clear the formula input and any error message, reset the turn label and shot-counter display from the fresh state, and re-render the new map immediately (same static-render routine from Task 9).

- [ ] **Step 4: Manual verification**

Play a full match to a hit; confirm the overlay names the correct winner and shows the right shot count, exactly once (it does not flicker or re-trigger on subsequent frames). Click "Play Again"; confirm a new, differently-shaped terrain appears, the shot counter resets to 0, and either player can fire again.

- [ ] **Step 5: Commit**

```bash
git add index.html css/style.css js/main.js
git commit -m "feat: add game-over overlay and restart flow"
```

---

## Task 12: Repo wiring — CLAUDE.md and the landing page entry

**Files:**
- Create: `CLAUDE.md` (in `math-formular/`)
- Modify: `../games.js` (repo root)

- [ ] **Step 1: Write `math-formular/CLAUDE.md`**

Following the shape of `bullet-hell-tank-arena/CLAUDE.md`: a one-paragraph project description (turn-based formula-trajectory duel, circle vs. square, destructible block-stack terrain, built from `assets/spritesheet_default.png` via `assets/sprite-manifest.js`), a Commands section (`open index.html` to run; `node --test` to run `tests/*.test.js`), and an Architecture section naming the dual-export convention and listing each `js/` file's one-line responsibility (mirroring this plan's File Structure).

- [ ] **Step 2: Add the root landing-page entry**

In `../games.js`, append one entry to `window.GAMES`:

```js
{
  title: 'Formula Duel',
  path: 'math-formular/',
  description: 'Turn-based math-trajectory duel: type a y = f(x) formula each turn to arc a shot over destructible block-stack terrain at your opponent.'
}
```

- [ ] **Step 3: Manual verification**

Open the repo root `index.html`; confirm "Formula Duel" now appears in the games list and its link opens the new game.

- [ ] **Step 4: Commit**

```bash
git add math-formular/CLAUDE.md games.js
git commit -m "docs: add Formula Duel CLAUDE.md and landing-page entry"
```
