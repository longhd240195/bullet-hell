# Bullet Hell Tank Arena Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a playable, from-scratch, single-screen top-down bullet-hell game: the player drives a tank confined to a static arena, aims and fires with the mouse, moves with WASD, and fights off waves of enemy vehicles with distinct movement and bullet patterns.

**Architecture:** A single `index.html` loads a fixed sequence of plain `<script>` files (no ES modules, so it runs from a `file://` URL in every major browser) that build up one global namespace, `BH`, piece by piece: math/constants, a sprite-manifest-driven loader, input tracking, player/enemy/bullet/pickup/particle/scenery entities, a wave spawner, a collision/combat resolver, and a HUD — all driven by one `requestAnimationFrame` loop in `main.js`. Every pure-logic module also does `module.exports = ...` when `typeof module !== 'undefined'`, so the exact same file loads via `<script>` in the browser and via `require()` in a Node test, with no build step either way.

**Tech Stack:** Vanilla JavaScript, HTML5 Canvas2D, zero npm dependencies. Node.js's built-in test runner (`node --test`) for pure-logic unit tests — a dev-time-only tool, never shipped to the browser.

**Spec:** [docs/design.md](../design.md)

## Global Constraints

- No ES modules anywhere — plain `<script src="...">` tags only, in a fixed load order in `index.html`. Chromium and Safari refuse `type="module"` on `file://`.
- No `fetch()` of local files either (same `file://` CORS restriction applies to fetch, not just modules). Any static data — the sprite manifest — ships as a plain `.js` file assigning a global object, never `.json` loaded at runtime.
- Canvas is fixed at 960×720 (`BH.Constants.CANVAS_WIDTH/HEIGHT`); no responsive scaling in v1.
- The player's position is clamped so its circle never crosses the canvas edge: center x/y stays within `[PLAYER_RADIUS, dimension - PLAYER_RADIUS]`.
- Player starts at `PLAYER_MAX_HP = 5` and survival is HP-based, never instant-death.
- Enemies deal `ENEMY_CONTACT_DAMAGE` to the player on direct contact, independent of their bullets.
- Bullet color coding is load-bearing: plain/native-colored sprites are always player bullets; any bullet fired by an enemy that lacks a native orange sprite is tinted orange at render time.
- Scenery props are decoration only — they are never checked against any collision.
- There are exactly 5 enemy archetypes, each with its own movement function and its own bullet-fire pattern — never a reskin of another.
- Every sprite's pixel coordinates live only in `assets/sprite-manifest.js`; no other file hardcodes a sheet pixel offset.
- Every file that holds pure logic (no DOM/canvas/Image calls) follows the dual-export pattern below, attaches to `window.BH` (browser) and also sets `module.exports` (Node), under one shared namespace object so later files can extend it:

```js
(function (root) {
  const Vector = { /* ... */ };
  root.BH = root.BH || {};
  root.BH.Vector = Vector;
  if (typeof module !== 'undefined' && module.exports) module.exports = Vector;
})(typeof window !== 'undefined' ? window : globalThis);
```

- Pure-logic tests run with `node --test tests/`. Files with real DOM/canvas/Image/event work (sprite loading/drawing, input wiring, the main loop, HUD drawing) are verified manually in a browser instead — each such task says so explicitly and gives the exact thing to look at.

## Review Focus

- A movement key held exactly at the boundary must stop the player, not let it creep past (off-by-one at the exact clamp edge) — tested in Task 6.
- One bullet must consume exactly one enemy hit, never damage two overlapping enemies at once — tested in Task 10.
- An enemy bullet that borrows a gray-only sprite (e.g. the rocket shape) must still render tinted orange, never gray, so player/enemy fire stays readable — tested in Task 10 (and the sprite tint helper added there).
- Player HP must clamp at 0 and never go negative even when a frame's damage exceeds remaining HP, and the game must register as over exactly once, not re-trigger every subsequent frame — tested in Tasks 10 and 15.
- Once the game is over, the spawner/enemies/bullets must stop advancing (no silent accumulation behind the game-over screen) until the player restarts — tested in Task 15.

---

## Task 1: Sprite manifest

**Files:**
- Create: `assets/sprite-manifest.js`
- Create: `tools/scan-sprites.js`
- Test: `tests/sprite-manifest.test.js`

**Interfaces:**
- Produces: `BH.Manifest` (and `module.exports` in Node), shaped as:
  ```js
  {
    sheets: {
      tiles: { path: "assets/tiles.png", width: 704, height: 576 },
      units: { path: "assets/units.png", width: 768, height: 640 }
    },
    sprites: {
      "<name>": { sheet: "tiles" | "units", x: Number, y: Number, w: Number, h: Number }
    }
  }
  ```
  Required names every later task relies on: `player_tank`, `enemy_fighter`, `enemy_bomber`, `enemy_interceptor`, `enemy_heli_body`, `enemy_heli_rotor`, `enemy_gunboat`, `bullet_player`, `bullet_enemy_round`, `bullet_enemy_rocket`, `pickup_heal`, `pickup_shield`, `pickup_speed`, `explosion_smoke_1`, `explosion_smoke_2`, `explosion_burst`, `hud_corner`, `scenery_tree`, `scenery_palm`, `scenery_crate`, `scenery_hut`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const manifest = require('../assets/sprite-manifest.js');

const REQUIRED = ['player_tank','enemy_fighter','enemy_bomber','enemy_interceptor',
  'enemy_heli_body','enemy_heli_rotor','enemy_gunboat','bullet_player',
  'bullet_enemy_round','bullet_enemy_rocket','pickup_heal','pickup_shield',
  'pickup_speed','explosion_smoke_1','explosion_smoke_2','explosion_burst',
  'hud_corner','scenery_tree','scenery_palm','scenery_crate','scenery_hut'];

test('manifest has both sheets with known dimensions', () => {
  assert.equal(manifest.sheets.tiles.width, 704);
  assert.equal(manifest.sheets.tiles.height, 576);
  assert.equal(manifest.sheets.units.width, 768);
  assert.equal(manifest.sheets.units.height, 640);
});

test('manifest defines every required sprite with sane bounds', () => {
  for (const name of REQUIRED) {
    const s = manifest.sprites[name];
    assert.ok(s, `missing sprite: ${name}`);
    assert.ok(s.sheet === 'tiles' || s.sheet === 'units');
    assert.ok(s.w > 0 && s.h > 0);
    const sheet = manifest.sheets[s.sheet];
    assert.ok(s.x >= 0 && s.y >= 0);
    assert.ok(s.x + s.w <= sheet.width);
    assert.ok(s.y + s.h <= sheet.height);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/sprite-manifest.test.js`
Expected: FAIL (`Cannot find module '../assets/sprite-manifest.js'`)

- [ ] **Step 3: Write `tools/scan-sprites.js` and generate `assets/sprite-manifest.js`**

`tools/scan-sprites.js` is a one-off, dev-only Node script (not referenced by `index.html`): given one or more PNG paths, it decodes each image, flood-fills 8-connected regions of non-transparent pixels (alpha > 10), discards regions under ~15px to drop noise, and prints each region's `{sheet, x, y, w, h}` grouped by sheet — this is the same approach already used once by hand during design, now written down so it can be re-run. Use it (or direct visual inspection of the PNGs at native resolution) to find a bounding box for each required name, then hand-write `assets/sprite-manifest.js` in the dual-export format from Global Constraints, exporting the shape above.

`assets/units.png` is a clean 6×5 grid of 128×128 cells (`sx = col*128, sy = row*128, sw = sh = 128`); `player_tank` is the square tank cell. Pick 5 other visually distinct vehicle cells for the 5 enemy names — exactly which column/row is this task's call, as long as all 6 are visually distinct (no two cells sharing a name). `enemy_heli_body` and `enemy_heli_rotor` are the fuselage cell and the rotor-cross cell from the same grid row, meant to be drawn together as one enemy later.

For `bullet_enemy_rocket`, pick one of the finned-rocket shapes that only exists in gray in `assets/tiles.png` — it gets tinted orange at render time (Task 4/10), never given its own orange manifest entry.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/sprite-manifest.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git init
git add assets/sprite-manifest.js tools/scan-sprites.js tests/sprite-manifest.test.js assets/tiles.png assets/units.png docs/ CLAUDE.md
git commit -m "feat: add sprite manifest and scan tool"
```

---

## Task 2: Core math utilities and constants

**Files:**
- Create: `js/vector.js`, `js/collision.js`, `js/constants.js`
- Test: `tests/vector.test.js`, `tests/collision.test.js`, `tests/constants.test.js`

**Interfaces:**
- Produces: `BH.Vector = { add({x,y},{x,y}), sub({x,y},{x,y}), scale({x,y}, s), length({x,y}), normalize({x,y}), fromAngle(angleRad, magnitude) }` — all return plain `{x,y}` objects (`length` returns a number).
- Produces: `BH.Collision = { circlesOverlap(a, b) }` where `a`/`b` are `{x,y,radius}`; returns `true` only when distance between centers is strictly less than the sum of radii.
- Produces: `BH.Constants` — all values below, exact:

```js
BH.Constants = {
  CANVAS_WIDTH: 960, CANVAS_HEIGHT: 720,
  PLAYER_RADIUS: 28, PLAYER_MAX_HP: 5, PLAYER_SPEED: 220,
  PLAYER_FIRE_COOLDOWN: 0.12, PLAYER_BULLET_SPEED: 480,
  PLAYER_BULLET_DAMAGE: 1, PLAYER_BULLET_RADIUS: 6,
  PLAYER_INVINCIBILITY_AFTER_HIT: 1.0,
  ENEMY_RADIUS: 24, ENEMY_BULLET_SPEED: 260, ENEMY_BULLET_RADIUS: 6,
  ENEMY_BULLET_DAMAGE: 1, ENEMY_CONTACT_DAMAGE: 1,
  OFFSCREEN_MARGIN: 40,
  PICKUP_DROP_CHANCE: 0.2, PICKUP_RADIUS: 18,
  SHIELD_DURATION: 3.0, SPEED_BOOST_DURATION: 5.0,
  SPEED_BOOST_MULTIPLIER: 1.6, FIRE_RATE_BOOST_MULTIPLIER: 2.0,
  WAVE_INITIAL_INTERVAL: 3.0, WAVE_MIN_INTERVAL: 0.6, WAVE_RAMP_DURATION: 120,
  PARTICLE_SPEED: 120, PARTICLE_LIFE: 0.4, PARTICLE_COUNT: 6,
  SCENERY_PROP_COUNT: 10, SCENERY_MARGIN: 56, HUD_MARGIN: 16
};
```

- [ ] **Step 1: Write the failing tests**

```js
// tests/vector.test.js
const assert = require('node:assert/strict');
const test = require('node:test');
const { add, sub, scale, length, normalize, fromAngle } = require('../js/vector.js');

test('add/sub/scale', () => {
  assert.deepEqual(add({x:1,y:2}, {x:3,y:4}), {x:4,y:6});
  assert.deepEqual(sub({x:5,y:5}, {x:2,y:1}), {x:3,y:4});
  assert.deepEqual(scale({x:2,y:3}, 2), {x:4,y:6});
});

test('length of a 3-4-5 vector is 5', () => {
  assert.equal(length({x:3,y:4}), 5);
});

test('normalize returns a unit vector', () => {
  const n = normalize({x:3,y:4});
  assert.ok(Math.abs(length(n) - 1) < 1e-9);
  assert.ok(Math.abs(n.x - 0.6) < 1e-9 && Math.abs(n.y - 0.8) < 1e-9);
});

test('fromAngle(0, 10) points along +x', () => {
  const v = fromAngle(0, 10);
  assert.ok(Math.abs(v.x - 10) < 1e-9 && Math.abs(v.y - 0) < 1e-9);
});
```

```js
// tests/collision.test.js
const assert = require('node:assert/strict');
const test = require('node:test');
const { circlesOverlap } = require('../js/collision.js');

test('overlapping circles return true', () => {
  assert.equal(circlesOverlap({x:0,y:0,radius:10}, {x:5,y:0,radius:10}), true);
});
test('circles exactly touching (distance == sum of radii) return false', () => {
  assert.equal(circlesOverlap({x:0,y:0,radius:5}, {x:10,y:0,radius:5}), false);
});
test('far-apart circles return false', () => {
  assert.equal(circlesOverlap({x:0,y:0,radius:5}, {x:100,y:0,radius:5}), false);
});
```

```js
// tests/constants.test.js
const assert = require('node:assert/strict');
const test = require('node:test');
const C = require('../js/constants.js');

test('core constants are pinned as specified', () => {
  assert.equal(C.CANVAS_WIDTH, 960);
  assert.equal(C.CANVAS_HEIGHT, 720);
  assert.equal(C.PLAYER_MAX_HP, 5);
  assert.equal(C.PLAYER_RADIUS, 28);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/vector.test.js tests/collision.test.js tests/constants.test.js`
Expected: FAIL (modules not found)

- [ ] **Step 3: Implement `js/vector.js`, `js/collision.js`, `js/constants.js`**

Use the dual-export pattern from Global Constraints for all three. `circlesOverlap` body: `length(sub(a,b)) < a.radius + b.radius`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/vector.test.js tests/collision.test.js tests/constants.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/vector.js js/collision.js js/constants.js tests/vector.test.js tests/collision.test.js tests/constants.test.js
git commit -m "feat: add vector/collision math and tuning constants"
```

---

## Task 3: Bullet-pattern generators

**Files:**
- Create: `js/patterns.js`
- Test: `tests/patterns.test.js`

**Interfaces:**
- Consumes: `BH.Vector.fromAngle(angleRad, magnitude)`
- Produces: `BH.Patterns = { aimed(origin, target, speed) -> {x,y}, spread(origin, target, speed, count, spreadAngleRad) -> Array<{x,y}>, circleBurst(speed, count) -> Array<{x,y}> }`
  - `aimed`: velocity vector of magnitude `speed` pointing from `origin` to `target`.
  - `spread`: `count` velocities fanned evenly across `spreadAngleRad` total width, centered on the `aimed` direction (for odd `count`, the middle one equals `aimed(origin,target,speed)`).
  - `circleBurst`: `count` velocities of magnitude `speed`, evenly spaced around a full circle starting at angle 0.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const { aimed, spread, circleBurst } = require('../js/patterns.js');

test('aimed points from origin to target at given speed', () => {
  const v = aimed({x:0,y:0}, {x:3,y:4}, 10); // 3-4-5 triangle
  assert.ok(Math.abs(v.x - 6) < 1e-9 && Math.abs(v.y - 8) < 1e-9);
});

test('spread with count=3 centers the middle shot on aimed()', () => {
  const origin = {x:0,y:0}, target = {x:10,y:0};
  const shots = spread(origin, target, 5, 3, Math.PI/6); // 30 degrees total
  assert.equal(shots.length, 3);
  const mid = aimed(origin, target, 5);
  assert.ok(Math.abs(shots[1].x - mid.x) < 1e-9 && Math.abs(shots[1].y - mid.y) < 1e-9);
  // outer shots have the same magnitude as the middle one
  for (const s of shots) {
    assert.ok(Math.abs(Math.hypot(s.x, s.y) - 5) < 1e-9);
  }
});

test('circleBurst with count=4 gives 4 evenly-spaced unit directions', () => {
  const shots = circleBurst(2, 4);
  assert.equal(shots.length, 4);
  assert.ok(Math.abs(shots[0].x - 2) < 1e-9 && Math.abs(shots[0].y - 0) < 1e-9); // angle 0
  assert.ok(Math.abs(shots[1].x - 0) < 1e-9 && Math.abs(shots[1].y - 2) < 1e-9); // angle 90deg
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/patterns.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/patterns.js`**

`spread` computes the base angle via `Math.atan2`, then generates `count` angles evenly spaced across `spreadAngleRad` centered on the base angle, each passed through `fromAngle`. `circleBurst` divides `2*Math.PI` into `count` steps starting at 0.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/patterns.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/patterns.js tests/patterns.test.js
git commit -m "feat: add bullet-pattern generators"
```

---

## Task 4: HTML/CSS scaffold and sprite loader

**Files:**
- Create: `index.html`, `css/style.css`, `js/sprites.js`, `js/main.js`

**Interfaces:**
- Consumes: `BH.Manifest` (Task 1)
- Produces: `BH.SpriteSheet = { loadAll(onReady), draw(ctx, name, x, y, angleRad, tint) }`
  - `loadAll(onReady)` creates one `Image` per sheet in the manifest, calls `onReady()` once both have fired `onload`.
  - `draw(ctx, name, x, y, angleRad, tint)` looks up the sprite's rect from the manifest, `ctx.save()`/translate to `(x,y)`/rotate `angleRad`/draw the sub-image centered, then `ctx.restore()`. When `tint` is a truthy CSS color string, draw into an offscreen canvas first, fill it with `tint` using `globalCompositeOperation = 'source-atop'`, then draw that result instead of the raw sprite (this is the mechanism Global Constraints' bullet-tinting rule relies on).

- [ ] **Step 1: Create `index.html`**

A `<canvas id="game" width="960" height="720">` plus, in order, `<script>` tags for: `js/constants.js`, `js/vector.js`, `js/collision.js`, `js/patterns.js`, `assets/sprite-manifest.js`, `js/sprites.js`, `js/main.js`. Link `css/style.css`.

- [ ] **Step 2: Create `css/style.css`**

Zero body margin, flex-center the canvas in the viewport, a dark background color behind it.

- [ ] **Step 3: Implement `js/sprites.js`** per the signatures above.

- [ ] **Step 4: Implement a bring-up `js/main.js`**

On load, call `BH.SpriteSheet.loadAll(() => { const ctx = document.getElementById('game').getContext('2d'); BH.SpriteSheet.draw(ctx, 'player_tank', 480, 360, 0); })`. (Replaced/extended by every later task.)

- [ ] **Step 5: Manual verification**

Open `index.html` by double-clicking it (a `file://` URL) in Chrome or Edge, and separately in Firefox. Confirm the tank sprite renders centered on the canvas with no console errors (this directly checks the "double-click and play" goal, the reason modules/fetch were ruled out).

- [ ] **Step 6: Commit**

```bash
git add index.html css/style.css js/sprites.js js/main.js
git commit -m "feat: add HTML scaffold and sprite loader"
```

---

## Task 5: Input tracker

**Files:**
- Create: `js/input.js`
- Test: `tests/input.test.js`

**Interfaces:**
- Produces: `BH.Input = { state: {up,down,left,right,mouseX,mouseY,firing}, handleKeyDown(code), handleKeyUp(code), handleMouseMove(x,y), handleMouseDown(button), handleMouseUp(button), attach(canvas) }`
  - `state` starts as `{up:false,down:false,left:false,right:false,mouseX:0,mouseY:0,firing:false}`.
  - `handleKeyDown`/`handleKeyUp` set `up`/`down`/`left`/`right` for codes `KeyW`/`KeyS`/`KeyA`/`KeyD` respectively; unknown codes are ignored.
  - `handleMouseDown(0)`/`handleMouseUp(0)` set `firing` true/false (button 0 = left only).
  - `attach(canvas)` wires real `keydown`/`keyup`/`window.mousemove`/`mousedown`/`mouseup` listeners to the handlers above, converting mouse events to canvas-relative coordinates via `canvas.getBoundingClientRect()`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Input = require('../js/input.js');

test('WASD key handlers toggle the right directions', () => {
  Input.handleKeyDown('KeyW');
  assert.equal(Input.state.up, true);
  Input.handleKeyUp('KeyW');
  assert.equal(Input.state.up, false);
});

test('left mouse button toggles firing', () => {
  Input.handleMouseDown(0);
  assert.equal(Input.state.firing, true);
  Input.handleMouseUp(0);
  assert.equal(Input.state.firing, false);
});

test('mouse move updates stored position', () => {
  Input.handleMouseMove(123, 456);
  assert.equal(Input.state.mouseX, 123);
  assert.equal(Input.state.mouseY, 456);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/input.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/input.js`**

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/input.test.js`
Expected: PASS

- [ ] **Step 5: Wire into the page** — add `<script src="js/input.js">` to `index.html` (before `main.js`), and call `BH.Input.attach(document.getElementById('game'))` once at the top of `main.js`.

- [ ] **Step 6: Commit**

```bash
git add js/input.js tests/input.test.js index.html js/main.js
git commit -m "feat: add keyboard/mouse input tracker"
```

---

## Task 6: Player entity

**Files:**
- Create: `js/player.js`
- Modify: `index.html` (script tag), `js/main.js` (construct player, run update/draw each frame)
- Test: `tests/player.test.js`

**Interfaces:**
- Consumes: `BH.Constants`, `BH.Vector`, `BH.Input.state` shape (Task 5)
- Produces: `BH.Player = { create() -> state, update(state, inputState, dt, bounds) -> state, aimAngle(state, inputState) -> radians }`
  - `state = { x: CANVAS_WIDTH/2, y: CANVAS_HEIGHT/2, hp: PLAYER_MAX_HP, invincibleTimer: 0, fireTimer: 0, shieldTimer: 0, speedBoostTimer: 0 }`.
  - `update` moves `x`/`y` by `(dir) * currentSpeed * dt` where `currentSpeed = speedBoostTimer > 0 ? PLAYER_SPEED*SPEED_BOOST_MULTIPLIER : PLAYER_SPEED`, direction built from `inputState.up/down/left/right` (normalized if both axes pressed), then clamps `x` to `[PLAYER_RADIUS, bounds.width-PLAYER_RADIUS]` and `y` to `[PLAYER_RADIUS, bounds.height-PLAYER_RADIUS]`, and decrements `invincibleTimer`/`fireTimer`/`shieldTimer`/`speedBoostTimer` by `dt` (floored at 0).
  - `aimAngle(state, inputState)` returns `Math.atan2(inputState.mouseY - state.y, inputState.mouseX - state.x)`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Player = require('../js/player.js');
const C = require('../js/constants.js');

test('moving up decreases y by speed*dt', () => {
  const state = Player.create();
  const input = {up:true,down:false,left:false,right:false,mouseX:0,mouseY:0};
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  const startY = state.y;
  Player.update(state, input, 0.5, bounds);
  assert.ok(Math.abs(state.y - (startY - C.PLAYER_SPEED*0.5)) < 1e-9);
});

test('player cannot be pushed past the left/top clamp even with a large dt', () => {
  const state = Player.create();
  state.x = C.PLAYER_RADIUS; state.y = C.PLAYER_RADIUS;
  const input = {up:true,down:false,left:true,right:false,mouseX:0,mouseY:0};
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  Player.update(state, input, 1.0, bounds);
  assert.equal(state.x, C.PLAYER_RADIUS);
  assert.equal(state.y, C.PLAYER_RADIUS);
});

test('aimAngle points toward the mouse', () => {
  const state = Player.create();
  state.x = 0; state.y = 0;
  assert.ok(Math.abs(Player.aimAngle(state, {mouseX:100, mouseY:0})) < 1e-9);
  assert.ok(Math.abs(Player.aimAngle(state, {mouseX:0, mouseY:100}) - Math.PI/2) < 1e-9);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/player.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/player.js`** per the signatures above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/player.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js`**

Construct `const player = BH.Player.create()`; each animation frame call `BH.Player.update(player, BH.Input.state, dt, {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT})` then `BH.SpriteSheet.draw(ctx, 'player_tank', player.x, player.y, BH.Player.aimAngle(player, BH.Input.state))`.

- [ ] **Step 6: Manual verification**

Open `index.html`; confirm WASD moves the tank, it visibly rotates to face the mouse cursor, and it stops exactly at each edge instead of leaving the canvas.

- [ ] **Step 7: Commit**

```bash
git add js/player.js tests/player.test.js index.html js/main.js
git commit -m "feat: add player entity with movement, bounds clamp, and aim"
```

---

## Task 7: Bullet entity and player firing

**Files:**
- Create: `js/bullet.js`
- Modify: `js/main.js` (bullet list: spawn-on-fire, update, draw, cull), `index.html` (script tag)
- Test: `tests/bullet.test.js`

**Interfaces:**
- Consumes: `BH.Constants`, `BH.Patterns.aimed`
- Produces: `BH.Bullet = { spawn(owner, x, y, velocity, damage, spriteName) -> {owner,x,y,vx,vy,damage,spriteName,alive:true}, update(bullet, dt), isOffscreen(bullet, bounds) }`
  - `update` adds `vx*dt`/`vy*dt` to `x`/`y`.
  - `isOffscreen` is true when `x`/`y` lies outside `[-OFFSCREEN_MARGIN, dimension+OFFSCREEN_MARGIN]` on either axis.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Bullet = require('../js/bullet.js');
const C = require('../js/constants.js');

test('spawn builds the expected shape', () => {
  const b = Bullet.spawn('player', 10, 20, {x:1,y:0}, 1, 'bullet_player');
  assert.deepEqual(b, {owner:'player', x:10, y:20, vx:1, vy:0, damage:1, spriteName:'bullet_player', alive:true});
});

test('update moves position by velocity*dt', () => {
  const b = Bullet.spawn('player', 0, 0, {x:10,y:0}, 1, 'bullet_player');
  Bullet.update(b, 0.5);
  assert.equal(b.x, 5);
  assert.equal(b.y, 0);
});

test('isOffscreen is true far outside bounds, false inside', () => {
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  assert.equal(Bullet.isOffscreen({x:-1000,y:0}, bounds), true);
  assert.equal(Bullet.isOffscreen({x:480,y:360}, bounds), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/bullet.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/bullet.js`**

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/bullet.test.js`
Expected: PASS

- [ ] **Step 5: Wire firing into `main.js`**

Maintain `const bullets = []`. Each frame, if `BH.Input.state.firing && player.fireTimer <= 0`: compute `speed = C.PLAYER_BULLET_SPEED`, `cooldown = player.speedBoostTimer > 0 ? C.PLAYER_FIRE_COOLDOWN / C.FIRE_RATE_BOOST_MULTIPLIER : C.PLAYER_FIRE_COOLDOWN`, `vel = BH.Patterns.aimed(player, {x: BH.Input.state.mouseX, y: BH.Input.state.mouseY}, speed)`, push `BH.Bullet.spawn('player', player.x, player.y, vel, C.PLAYER_BULLET_DAMAGE, 'bullet_player')`, set `player.fireTimer = cooldown`. Each frame, `update` every bullet, draw it via `BH.SpriteSheet.draw`, and drop any that are `isOffscreen`.

- [ ] **Step 6: Manual verification**

Hold the left mouse button; confirm bullets fire repeatedly toward the cursor at a capped rate and disappear once off-screen.

- [ ] **Step 7: Commit**

```bash
git add js/bullet.js tests/bullet.test.js js/main.js index.html
git commit -m "feat: add bullets and player firing"
```

---

## Task 8: Enemy base and the 5 archetypes

**Files:**
- Create: `js/enemy.js`
- Test: `tests/enemy.test.js`

**Interfaces:**
- Consumes: `BH.Vector`, `BH.Patterns`, `BH.Constants` (`ENEMY_BULLET_SPEED`)
- Produces: `BH.Enemy = { archetypes, create(name, x, y) -> state, update(state, playerPos, dt), wantsToFire(state) -> bool, fireBullets(state, playerPos) -> Array<{velocity:{x,y}, spriteName}>, applyDamage(state, dmg), isDead(state) -> bool }`

Archetype table (exact values):

| name | hp | speed (px/s) | fireCooldown (s) | pattern |
|---|---|---|---|---|
| fighter | 2 | 180 | 1.2 | `aimed`, 1 shot, `bullet_enemy_round` |
| bomber | 5 | 70 | 2.0 | `spread(3, 30°)`, `bullet_enemy_rocket` (tinted) |
| interceptor | 2 | 220 | 0.7 | `aimed`, 1 shot, `bullet_enemy_round` |
| heli | 4 | 90 | 2.5 | `circleBurst(10)`, `bullet_enemy_round` |
| gunboat | 6 | 60 | 1.8 | 2× `aimed` fired simultaneously, `bullet_enemy_round` |

`create(name,x,y)` returns `{name, x, y, hp: archetypes[name].hp, spawnX: x, spawnY: y, elapsed: 0, fireTimer: archetypes[name].fireCooldown, holding: false}`.

`update(state, playerPos, dt)` movement per archetype:
- `fighter`/`bomber`: on first call (elapsed === 0) compute and cache a constant unit heading `normalize(playerPos - spawn)`, then every call move `x/y += heading * speed * dt`. (Cache the heading as `state.heading` the first time `update` runs.)
- `interceptor`: same cached straight heading as fighter, plus a lateral offset applied on top: `perp = {x:-heading.y, y:heading.x}`, final position = base straight-line position `+ perp * sin(state.elapsed*4) * 40`.
- `heli`: moves straight toward `holdPoint = spawn + heading*150` (heading computed once toward player at spawn time) until within 10px, then sets `state.holding = true` and stops translating (rotor spin handled purely by the renderer, not by `update`).
- `gunboat`: moves horizontally at constant `y = spawnY`, bouncing `x` between 100 and 860, reversing `state.vx` sign when a bound is reached.
`update` also increments `state.elapsed += dt` and decrements `state.fireTimer -= dt`.

`wantsToFire(state)` is `state.fireTimer <= 0`; calling `fireBullets` is expected to be followed by the caller resetting `state.fireTimer = archetypes[state.name].fireCooldown`.

`fireBullets(state, playerPos)` returns the archetype's pattern evaluated at the enemy's current position, using `BH.Constants.ENEMY_BULLET_SPEED`:
- fighter/interceptor/gunboat: `aimed` (gunboat: same `aimed` result returned twice in the array).
- bomber: `spread(..., 3, 30*Math.PI/180)`.
- heli: `circleBurst(ENEMY_BULLET_SPEED, 10)`.

`applyDamage(state, dmg)`: `state.hp -= dmg`. `isDead(state)`: `state.hp <= 0`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Enemy = require('../js/enemy.js');

test('create sets hp from the archetype table', () => {
  assert.equal(Enemy.create('fighter', 0, 0).hp, 2);
  assert.equal(Enemy.create('bomber', 0, 0).hp, 5);
  assert.equal(Enemy.create('gunboat', 0, 0).hp, 6);
});

test('fighter moves in a straight line toward the player', () => {
  const e = Enemy.create('fighter', 0, 0);
  Enemy.update(e, {x:0, y:100}, 1.0); // player straight below spawn
  assert.ok(Math.abs(e.x - 0) < 1e-6);
  assert.ok(Math.abs(e.y - 180) < 1e-6); // speed 180 * 1.0s toward +y
});

test('gunboat reverses direction at the x bounds', () => {
  const e = Enemy.create('gunboat', 850, 300);
  e.vx = 60; // moving right, about to hit the 860 bound
  Enemy.update(e, {x:0,y:0}, 1.0);
  assert.ok(e.x <= 860);
  Enemy.update(e, {x:0,y:0}, 5.0); // long enough to have bounced
  assert.ok(e.vx < 0);
});

test('fireBullets returns the right pattern size per archetype', () => {
  assert.equal(Enemy.fireBullets(Enemy.create('fighter',0,0), {x:0,y:100}).length, 1);
  assert.equal(Enemy.fireBullets(Enemy.create('bomber',0,0), {x:0,y:100}).length, 3);
  assert.equal(Enemy.fireBullets(Enemy.create('heli',0,0), {x:0,y:100}).length, 10);
  assert.equal(Enemy.fireBullets(Enemy.create('gunboat',0,0), {x:0,y:100}).length, 2);
});

test('applyDamage and isDead', () => {
  const e = Enemy.create('fighter', 0, 0);
  Enemy.applyDamage(e, 1);
  assert.equal(e.hp, 1);
  assert.equal(Enemy.isDead(e), false);
  Enemy.applyDamage(e, 1);
  assert.equal(Enemy.isDead(e), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/enemy.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/enemy.js`** per the table and rules above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/enemy.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add js/enemy.js tests/enemy.test.js
git commit -m "feat: add enemy base and 5 archetypes"
```

(Enemies aren't wired into `main.js` or visible yet — that happens in Task 9, once the spawner can place them.)

---

## Task 9: Spawner

**Files:**
- Create: `js/spawner.js`
- Modify: `js/main.js` (instantiate spawner; each frame pull new spawns, create enemies via `BH.Enemy`, update/draw/fire them, append their bullets to the shared bullet list), `index.html` (script tags for `js/enemy.js` and `js/spawner.js`)
- Test: `tests/spawner.test.js`

**Interfaces:**
- Consumes: `BH.Constants` (`WAVE_*`)
- Produces: `BH.Spawner = { create() -> {elapsed, nextSpawnAt, archetypeIndex}, update(spawnerState, dt, bounds, rng) -> Array<{archetype, x, y}> }`
  - `rng` is a required `() -> number in [0,1)` function (callers always pass one explicitly — `Math.random` in `main.js`, a fixed stub in tests — matching the pattern used by `BH.Scenery.generate` and `BH.Pickup.maybeDrop`).
  - Archetype order is fixed round-robin: `['fighter','bomber','interceptor','heli','gunboat']`, advancing `archetypeIndex` each time a spawn fires.
  - Spawn interval at time `t`: `max(WAVE_MIN_INTERVAL, WAVE_INITIAL_INTERVAL - (WAVE_INITIAL_INTERVAL-WAVE_MIN_INTERVAL) * min(t,WAVE_RAMP_DURATION)/WAVE_RAMP_DURATION)`.
  - Spawn position: a point on a uniformly-random one of the 4 edges of `bounds`, chosen via `rng`.
  - `update` accumulates `spawnerState.elapsed += dt`; whenever `elapsed >= nextSpawnAt`, emits one spawn request, advances `nextSpawnAt += <interval at current elapsed>`, and advances `archetypeIndex`. Returns an empty array when no spawn fired this call.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Spawner = require('../js/spawner.js');
const C = require('../js/constants.js');

test('no spawn before the first interval elapses', () => {
  const s = Spawner.create();
  const spawns = Spawner.update(s, 1.0, {width:C.CANVAS_WIDTH, height:C.CANVAS_HEIGHT}, () => 0);
  assert.deepEqual(spawns, []);
});

test('first spawn fires once elapsed crosses WAVE_INITIAL_INTERVAL, using the first archetype', () => {
  const s = Spawner.create();
  const spawns = Spawner.update(s, C.WAVE_INITIAL_INTERVAL + 0.1, {width:C.CANVAS_WIDTH, height:C.CANVAS_HEIGHT}, () => 0);
  assert.equal(spawns.length, 1);
  assert.equal(spawns[0].archetype, 'fighter');
});

test('spawn position lies exactly on one edge of the bounds', () => {
  const s = Spawner.create();
  const bounds = {width:C.CANVAS_WIDTH, height:C.CANVAS_HEIGHT};
  const spawns = Spawner.update(s, C.WAVE_INITIAL_INTERVAL + 0.1, bounds, () => 0);
  const p = spawns[0];
  const onEdge = p.x === 0 || p.x === bounds.width || p.y === 0 || p.y === bounds.height;
  assert.ok(onEdge);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/spawner.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/spawner.js`** per the rules above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/spawner.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js`**

Maintain `const enemies = []` and `const spawnerState = BH.Spawner.create()`. Each frame: for each `{archetype,x,y}` returned by `BH.Spawner.update(spawnerState, dt, {width:C.CANVAS_WIDTH,height:C.CANVAS_HEIGHT}, Math.random)`, push `BH.Enemy.create(archetype, x, y)`. For each enemy: `BH.Enemy.update(e, player, dt)`, draw it (for `heli`, draw `enemy_heli_body` then `enemy_heli_rotor` at the same position, rotor rotated by `e.elapsed * someSpinRate`); if `BH.Enemy.wantsToFire(e)`, call `fireBullets`, push one `BH.Bullet.spawn('enemy', e.x, e.y, shot.velocity, C.ENEMY_BULLET_DAMAGE, shot.spriteName)` per returned shot, and reset its `fireTimer`.

- [ ] **Step 6: Manual verification**

Open `index.html`; over ~2 minutes, confirm all 5 enemy types appear from the edges, each visibly moving and firing differently, with spawns getting more frequent over time.

- [ ] **Step 7: Commit**

```bash
git add js/spawner.js tests/spawner.test.js js/main.js index.html
git commit -m "feat: add wave spawner and wire enemies into the game loop"
```

---

## Task 10: Combat resolution (collisions and damage)

**Files:**
- Create: `js/combat.js`
- Modify: `js/main.js` (call `BH.Combat.resolve` every frame; use its `deathEvents` return value as a hook point for later tasks), `js/sprites.js` is already tint-capable from Task 4 — this task is what actually calls it with a tint for `bullet_enemy_rocket`
- Test: `tests/combat.test.js`

**Interfaces:**
- Consumes: `BH.Collision.circlesOverlap`, `BH.Constants`
- Produces: `BH.Combat = { resolve(player, bullets, enemies, dt) -> Array<{x,y}> }` (the array is one entry per enemy that died this call — death events, for Tasks 11/12 to hook).
  - For each alive player bullet and each alive enemy: if circles overlap (bullet radius `PLAYER_BULLET_RADIUS`, enemy radius `ENEMY_RADIUS`), apply `Enemy.applyDamage(enemy, bullet.damage)`, mark the bullet `alive = false`, and stop checking that bullet against further enemies this call (one bullet, one hit).
  - For each alive enemy bullet: if it overlaps the player circle (`PLAYER_RADIUS`) **and** `player.invincibleTimer <= 0 && player.shieldTimer <= 0`, subtract `bullet.damage` from `player.hp` (floored at 0), set `player.invincibleTimer = PLAYER_INVINCIBILITY_AFTER_HIT`, and mark that bullet `alive = false` regardless (consumed either way).
  - For each alive enemy overlapping the player directly, under the same invincibility/shield condition, subtract `ENEMY_CONTACT_DAMAGE` from `player.hp` (floored at 0) and set `player.invincibleTimer = PLAYER_INVINCIBILITY_AFTER_HIT` (does not destroy the enemy).
  - After all checks, any enemy with `Enemy.isDead(enemy) === true` is removed from the `enemies` array and its `{x,y}` is appended to the returned death-events array.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Combat = require('../js/combat.js');
const Enemy = require('../js/enemy.js');
const Player = require('../js/player.js');
const Bullet = require('../js/bullet.js');

test('a player bullet hits exactly one of two overlapping enemies, and is consumed', () => {
  const enemies = [Enemy.create('fighter', 100, 100), Enemy.create('fighter', 102, 100)];
  const bullets = [Bullet.spawn('player', 100, 100, {x:0,y:0}, 1, 'bullet_player')];
  const player = Player.create();
  Combat.resolve(player, bullets, enemies, 0.016);
  const hpSum = enemies[0].hp + (enemies[1] ? enemies[1].hp : 0);
  assert.equal(bullets[0].alive, false);
  assert.equal(hpSum, 2 + 2 - 1); // exactly one point of damage dealt in total
});

test('enemy bullet damages the player once, then i-frames block a second hit', () => {
  const player = Player.create();
  player.x = 100; player.y = 100;
  const b1 = Bullet.spawn('enemy', 100, 100, {x:0,y:0}, 1, 'bullet_enemy_round');
  Combat.resolve(player, [b1], [], 0.016);
  assert.equal(player.hp, 4);
  assert.ok(player.invincibleTimer > 0);
  const b2 = Bullet.spawn('enemy', 100, 100, {x:0,y:0}, 1, 'bullet_enemy_round');
  Combat.resolve(player, [b2], [], 0.016);
  assert.equal(player.hp, 4); // unchanged, still invincible
});

test('contact damage from an enemy applies and does not kill the enemy', () => {
  const player = Player.create();
  player.x = 100; player.y = 100;
  const enemies = [Enemy.create('fighter', 100, 100)];
  Combat.resolve(player, [], enemies, 0.016);
  assert.equal(player.hp, 4);
  assert.equal(enemies.length, 1);
});

test('player hp never goes below 0', () => {
  const player = Player.create();
  player.hp = 1; player.x = 0; player.y = 0; player.invincibleTimer = 0;
  const bullets = [Bullet.spawn('enemy', 0, 0, {x:0,y:0}, 99, 'bullet_enemy_round')];
  Combat.resolve(player, bullets, [], 0.016);
  assert.equal(player.hp, 0);
});

test('a dead enemy is removed and reported in the death-events array exactly once', () => {
  const enemies = [Enemy.create('fighter', 100, 100)];
  enemies[0].hp = 1;
  const bullets = [Bullet.spawn('player', 100, 100, {x:0,y:0}, 1, 'bullet_player')];
  const deaths = Combat.resolve(Player.create(), bullets, enemies, 0.016);
  assert.equal(enemies.length, 0);
  assert.deepEqual(deaths, [{x:100, y:100}]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/combat.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/combat.js`** per the rules above.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/combat.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js` and add the bullet tint**

Call `BH.Combat.resolve(player, bullets, enemies, dt)` once per frame (ignore its return value for now — Task 11/12 consume it), then drop any bullet with `alive === false` from the `bullets` array. In the bullet draw call, pass `tint: bullet.owner === 'enemy' ? 'orange' : null` to `BH.SpriteSheet.draw` so every enemy bullet renders orange even when its sprite (e.g. `bullet_enemy_rocket`) is natively gray.

- [ ] **Step 6: Manual verification**

Confirm shooting an enemy enough times destroys it, touching an enemy or its bullets costs a heart, the player briefly flashes/is safe right after a hit, and every enemy bullet on screen reads as orange.

- [ ] **Step 7: Commit**

```bash
git add js/combat.js tests/combat.test.js js/main.js
git commit -m "feat: add combat resolution and enemy-bullet tinting"
```

---

## Task 11: Particles (hit/death effects)

**Files:**
- Create: `js/particles.js`
- Modify: `js/main.js` (spawn an explosion at each death event from Task 10's `BH.Combat.resolve` return value; update/draw/prune the particle list every frame)
- Test: `tests/particles.test.js`

**Interfaces:**
- Consumes: `BH.Vector.fromAngle`, `BH.Constants` (`PARTICLE_SPEED`, `PARTICLE_LIFE`, `PARTICLE_COUNT`)
- Produces: `BH.Particles = { spawnExplosion(x, y) -> Array<{x,y,vx,vy,life,spriteName}>, update(particle, dt), isDead(particle) -> bool }`
  - `spawnExplosion` returns exactly `PARTICLE_COUNT` particles, evenly spaced at angles `i/PARTICLE_COUNT * 2*Math.PI`, each moving outward at `PARTICLE_SPEED`, `life = PARTICLE_LIFE`, `spriteName` cycling through `['explosion_smoke_1','explosion_smoke_2','explosion_burst']` by index modulo 3.
  - `update` moves the particle by velocity*dt and subtracts `dt` from `life`.
  - `isDead` is `life <= 0`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Particles = require('../js/particles.js');
const C = require('../js/constants.js');

test('spawnExplosion returns PARTICLE_COUNT evenly-spaced particles', () => {
  const ps = Particles.spawnExplosion(10, 20);
  assert.equal(ps.length, C.PARTICLE_COUNT);
  assert.ok(Math.abs(ps[0].vx - C.PARTICLE_SPEED) < 1e-6 && Math.abs(ps[0].vy - 0) < 1e-6);
  assert.equal(ps[0].life, C.PARTICLE_LIFE);
});

test('update moves by velocity*dt and decays life', () => {
  const p = {x:0,y:0,vx:10,vy:0,life:0.4,spriteName:'explosion_smoke_1'};
  Particles.update(p, 0.1);
  assert.equal(p.x, 1);
  assert.ok(Math.abs(p.life - 0.3) < 1e-9);
});

test('isDead is true once life reaches 0', () => {
  assert.equal(Particles.isDead({life: 0}), true);
  assert.equal(Particles.isDead({life: 0.1}), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/particles.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/particles.js`**

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/particles.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js`**

Maintain `const particles = []`. For each death event returned by `BH.Combat.resolve`, `particles.push(...BH.Particles.spawnExplosion(x,y))`. Each frame, update/draw every particle and remove any where `isDead` is true.

- [ ] **Step 6: Manual verification**

Confirm a brief particle burst appears exactly where an enemy dies.

- [ ] **Step 7: Commit**

```bash
git add js/particles.js tests/particles.test.js js/main.js
git commit -m "feat: add death particle effects"
```

---

## Task 12: Pickups

**Files:**
- Create: `js/pickup.js`
- Modify: `js/player.js` (honor `shieldTimer` as full invincibility and `speedBoostTimer`'s speed effect — the cooldown-halving effect was already wired in Task 7), `js/combat.js` (treat `shieldTimer > 0` as equivalent to `invincibleTimer > 0` for both bullet and contact damage checks), `js/main.js` (roll a drop at each death event; update/draw/prune pickups; check player overlap and apply effects)
- Test: `tests/pickup.test.js` (extend `tests/combat.test.js` and `tests/player.test.js` with the two cases noted below)

**Interfaces:**
- Consumes: `BH.Constants` (`PICKUP_DROP_CHANCE`, `PLAYER_MAX_HP`, `SHIELD_DURATION`, `SPEED_BOOST_DURATION`)
- Produces: `BH.Pickup = { maybeDrop(x, y, rng) -> {type,x,y,radius}|null, applyEffect(type, playerState) }`
  - `maybeDrop`: call `rng()` once; if `>= PICKUP_DROP_CHANCE` return `null`. Otherwise call `rng()` again: `< 1/3` → `'heal'`, `< 2/3` → `'shield'`, else `'speed'`. Returned object includes `radius: PICKUP_RADIUS`.
  - `applyEffect('heal', state)`: `state.hp = Math.min(state.hp + 1, PLAYER_MAX_HP)`. `applyEffect('shield', state)`: `state.shieldTimer = SHIELD_DURATION`. `applyEffect('speed', state)`: `state.speedBoostTimer = SPEED_BOOST_DURATION`.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Pickup = require('../js/pickup.js');
const Player = require('../js/player.js');
const C = require('../js/constants.js');

test('maybeDrop returns null when the first roll is above the drop chance', () => {
  const seq = [0.99];
  const rng = () => seq.shift();
  assert.equal(Pickup.maybeDrop(0, 0, rng), null);
});

test('maybeDrop picks heal/shield/speed by the second roll', () => {
  const mk = (a,b) => { const seq=[a,b]; return () => seq.shift(); };
  assert.equal(Pickup.maybeDrop(0,0, mk(0, 0)).type, 'heal');
  assert.equal(Pickup.maybeDrop(0,0, mk(0, 0.4)).type, 'shield');
  assert.equal(Pickup.maybeDrop(0,0, mk(0, 0.7)).type, 'speed');
});

test('applyEffect heal caps at PLAYER_MAX_HP', () => {
  const state = Player.create();
  state.hp = C.PLAYER_MAX_HP;
  Pickup.applyEffect('heal', state);
  assert.equal(state.hp, C.PLAYER_MAX_HP);
});

test('applyEffect shield/speed set the exact configured durations', () => {
  const state = Player.create();
  Pickup.applyEffect('shield', state);
  assert.equal(state.shieldTimer, C.SHIELD_DURATION);
  Pickup.applyEffect('speed', state);
  assert.equal(state.speedBoostTimer, C.SPEED_BOOST_DURATION);
});
```

Add to `tests/player.test.js`:

```js
test('speedBoostTimer increases movement speed by the configured multiplier', () => {
  const state = Player.create();
  state.speedBoostTimer = 1.0;
  const input = {up:true,down:false,left:false,right:false,mouseX:0,mouseY:0};
  const bounds = {width:960, height:720};
  const startY = state.y;
  Player.update(state, input, 0.5, bounds);
  assert.ok(Math.abs(state.y - (startY - C.PLAYER_SPEED*C.SPEED_BOOST_MULTIPLIER*0.5)) < 1e-6);
});
```

Add to `tests/combat.test.js`:

```js
test('shieldTimer blocks damage the same way invincibleTimer does', () => {
  const player = Player.create();
  player.x = 0; player.y = 0; player.shieldTimer = 1.0;
  const b = Bullet.spawn('enemy', 0, 0, {x:0,y:0}, 1, 'bullet_enemy_round');
  Combat.resolve(player, [b], [], 0.016);
  assert.equal(player.hp, 5);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/pickup.test.js tests/player.test.js tests/combat.test.js`
Expected: FAIL on the new assertions

- [ ] **Step 3: Implement `js/pickup.js`; update `js/player.js`'s `update` to use `speedBoostTimer` for speed (already partly done in Task 7's fire-rate wiring, confirm it covers movement speed too); update `js/combat.js`'s two damage checks to read `(player.invincibleTimer <= 0 && player.shieldTimer <= 0)`**

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/pickup.test.js tests/player.test.js tests/combat.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js`**

Maintain `const pickups = []`. For each death event, `const p = BH.Pickup.maybeDrop(x, y, Math.random); if (p) pickups.push(p);`. Each frame, draw each pickup at its sprite (`pickup_heal`/`pickup_shield`/`pickup_speed`), and if `BH.Collision.circlesOverlap(player, pickup)`, call `BH.Pickup.applyEffect(pickup.type, player)` and remove it from the array.

- [ ] **Step 6: Manual verification**

Confirm enemies occasionally drop an icon, walking over it applies the right effect (heal restores a heart, shield makes you briefly untouchable, speed visibly speeds up movement and firing).

- [ ] **Step 7: Commit**

```bash
git add js/pickup.js tests/pickup.test.js tests/player.test.js tests/combat.test.js js/player.js js/combat.js js/main.js
git commit -m "feat: add heal/shield/speed pickups"
```

---

## Task 13: Scenery

**Files:**
- Create: `js/scenery.js`
- Modify: `js/main.js` (generate once at startup; draw before all entities every frame; never updated or collided)
- Test: `tests/scenery.test.js`

**Interfaces:**
- Consumes: `BH.Constants` (`SCENERY_PROP_COUNT`, `SCENERY_MARGIN`)
- Produces: `BH.Scenery = { generate(bounds, count, rng) -> Array<{name,x,y}> }`, drawing from the fixed pool `['scenery_tree','scenery_palm','scenery_crate','scenery_hut']`, each `x`/`y` uniformly random within `[SCENERY_MARGIN, dimension - SCENERY_MARGIN]` using the injected `rng` (defaulting to `Math.random`).

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Scenery = require('../js/scenery.js');
const C = require('../js/constants.js');

test('generate returns the requested count, all in bounds, all from the known pool', () => {
  const bounds = {width: C.CANVAS_WIDTH, height: C.CANVAS_HEIGHT};
  const pool = ['scenery_tree','scenery_palm','scenery_crate','scenery_hut'];
  const props = Scenery.generate(bounds, 10, () => 0.5);
  assert.equal(props.length, 10);
  for (const p of props) {
    assert.ok(pool.includes(p.name));
    assert.ok(p.x >= C.SCENERY_MARGIN && p.x <= bounds.width - C.SCENERY_MARGIN);
    assert.ok(p.y >= C.SCENERY_MARGIN && p.y <= bounds.height - C.SCENERY_MARGIN);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/scenery.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/scenery.js`**

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/scenery.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js`**

Once at startup: `const scenery = BH.Scenery.generate({width:C.CANVAS_WIDTH,height:C.CANVAS_HEIGHT}, C.SCENERY_PROP_COUNT, Math.random)`. Each frame, before drawing anything else, draw every scenery prop at its fixed position.

- [ ] **Step 6: Manual verification**

Confirm a handful of static decorations appear scattered around the arena and never move or interact with anything.

- [ ] **Step 7: Commit**

```bash
git add js/scenery.js tests/scenery.test.js js/main.js
git commit -m "feat: add static decorative scenery"
```

---

## Task 14: HUD

**Files:**
- Create: `js/hud.js`
- Modify: `js/main.js` (draw the HUD last, every frame, from current player/score state)
- Test: `tests/hud.test.js`

**Interfaces:**
- Consumes: `BH.Constants` (`HUD_MARGIN`)
- Produces: `BH.Hud = { heartsDisplay(hp, maxHp) -> {filled, empty}, activePowerUpLabel(playerState) -> 'shield'|'speed'|null, draw(ctx, playerState, score) }`
  - `heartsDisplay`: `filled = Math.max(0, Math.min(hp, maxHp))`, `empty = maxHp - filled`.
  - `activePowerUpLabel`: `'shield'` if `shieldTimer > 0` (checked first, so shield wins if both are active), else `'speed'` if `speedBoostTimer > 0`, else `null`.
  - `draw`: renders a corner-bracket frame (the 4 `hud_corner` pieces, one per corner of a fixed HUD box near the top-left) using `HUD_MARGIN`, one heart icon per `filled`/`empty` count, the numeric score, and the active power-up's name/icon if any.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Hud = require('../js/hud.js');

test('heartsDisplay splits hp/maxHp into filled/empty, never negative', () => {
  assert.deepEqual(Hud.heartsDisplay(3, 5), {filled:3, empty:2});
  assert.deepEqual(Hud.heartsDisplay(0, 5), {filled:0, empty:5});
});

test('activePowerUpLabel prioritizes shield over speed', () => {
  assert.equal(Hud.activePowerUpLabel({shieldTimer:1.0, speedBoostTimer:1.0}), 'shield');
  assert.equal(Hud.activePowerUpLabel({shieldTimer:0, speedBoostTimer:1.0}), 'speed');
  assert.equal(Hud.activePowerUpLabel({shieldTimer:0, speedBoostTimer:0}), null);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/hud.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/hud.js`**

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/hud.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js`**

Maintain `let score = 0`, incremented whenever `BH.Combat.resolve` reports a death event (e.g. `+10` per kill — this task's call). Each frame, after everything else, call `BH.Hud.draw(ctx, player, score)`.

- [ ] **Step 6: Manual verification**

Confirm the HUD frame, hearts, score, and active power-up name all show and update live while playing.

- [ ] **Step 7: Commit**

```bash
git add js/hud.js tests/hud.test.js js/main.js
git commit -m "feat: add HUD (hearts, score, active power-up, frame)"
```

---

## Task 15: Game-over, restart, and final integration pass

**Files:**
- Create: `js/game.js`
- Modify: `js/main.js` (gate enemy/bullet/spawner/pickup updates on game mode; draw a game-over overlay; listen for a restart key/click)
- Test: `tests/game.test.js`

**Interfaces:**
- Produces: `BH.Game = { create() -> {mode:'playing', score:0}, isGameOver(hp) -> bool, addScore(state, points), reset() -> {mode:'playing', score:0} }`
  - `isGameOver(hp)`: `hp <= 0`.
  - `addScore(state, points)`: `state.score += points`.
  - `reset()`: always returns a fresh `{mode:'playing', score:0}` regardless of any prior state.

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const test = require('node:test');
const Game = require('../js/game.js');

test('isGameOver is exact at the hp boundary', () => {
  assert.equal(Game.isGameOver(0), true);
  assert.equal(Game.isGameOver(1), false);
});

test('addScore accumulates', () => {
  const s = Game.create();
  Game.addScore(s, 10);
  Game.addScore(s, 5);
  assert.equal(s.score, 15);
});

test('reset always returns a fresh playing state', () => {
  assert.deepEqual(Game.reset(), {mode:'playing', score:0});
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/game.test.js`
Expected: FAIL

- [ ] **Step 3: Implement `js/game.js`**

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/game.test.js`
Expected: PASS

- [ ] **Step 5: Wire into `main.js`**

Maintain `let game = BH.Game.create()`. Each frame: if `game.mode === 'playing'`, run the full update pipeline as in Tasks 7–14 and call `BH.Game.addScore(game, 10)` per death event, then check `if (BH.Game.isGameOver(player.hp)) game.mode = 'gameover'`. If `game.mode === 'gameover'`, skip the spawner/enemy/bullet/pickup updates entirely (draw only the frozen last frame plus a "Game Over — Score: N — press R to restart" overlay), and listen for a `KeyR` keydown (or a click) that calls `game = BH.Game.reset()` and re-creates `player`/`enemies`/`bullets`/`pickups`/`particles` fresh (re-run the same setup used at initial load).

- [ ] **Step 6: Manual verification (whole-game playtest)**

Open `index.html` fresh and play one full life: move with WASD and stay inside the arena, fire at and destroy at least one of each enemy archetype, take at least one hit and confirm a heart is lost and brief invincibility follows, collect at least one of each pickup type and confirm its effect, let HP reach 0, confirm the spawner/enemies freeze on the game-over screen, then press the restart key and confirm a clean new game starts at full HP and 0 score. Let a wave build up to a dozen or more enemies/bullets on screen at once and confirm the game stays smooth (no visible stutter) — this is the "Goal: smooth at 60fps with dozens of bullets active" check, and the only point in the plan that exercises it.

- [ ] **Step 7: Commit**

```bash
git add js/game.js tests/game.test.js js/main.js
git commit -m "feat: add game-over/restart flow"
```
