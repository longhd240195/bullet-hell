# Mobile-Fit + Back Button Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every game in this repo fits a mobile phone screen (no horizontal overflow, playable UI) and has a visible "back to menu" link to the root landing page.

**Architecture:** Pure CSS + markup change per game, no JS logic touched. Each game already keys its canvas pointer math off `canvas.getBoundingClientRect()` vs `canvas.width/height` (or, in math-formular's case, has no canvas pointer interaction at all), so shrinking the canvas via CSS (`max-width`/`max-height` + `width/height: auto`) is a safe drop-in — this is the exact pattern `bullet-hell-tank-arena` already uses successfully. Each game gets its own small fixed-position "← Menu" `<a>` linking to `../index.html`, since the repo convention keeps every game folder self-contained (no shared CSS/JS file to factor this into).

**Tech Stack:** Vanilla HTML/CSS, no build step, no ES modules — matches existing repo conventions in `CLAUDE.md`.

**Spec:** Agreed in conversation with the user (no separate spec file — small change, short design approved inline). Summary: (1) `bullet-hell-tank-arena` already scales to viewport and has touch joysticks — add only the back link, top-left, clear of the bottom-corner joystick zones. (2) `math-formular` (900×600 canvas, no CSS scaling) and (3) `block-puzzle` (432×564 canvas, no CSS scaling) both currently overflow on phone-width viewports — add the same canvas-scaling CSS pattern plus a back link. Don't change math-formular's formula-typing interaction or any game's JS logic.

## Global Constraints

- No build step, no ES modules, no `fetch()` of local files — plain `<script>` tags only; every game must keep working by double-clicking its `index.html` over `file://`.
- Don't restyle the root landing page (`index.html`, `games.js`) — out of scope.
- Don't touch any game's JS — this is CSS/markup only.
- Back link target is `../index.html` (repo root), correct both for local `file://` opening and for the GitHub Pages layout (`https://longhd240195.github.io/bullet-hell/<folder>/`).
- Each game's own `tests/*.test.js` (run via `node --test`) must keep passing untouched, since no JS changes are made.

## Review Focus

- **Back link breaks the `file://` / GitHub Pages dual-use convention:** if the href were absolute or wrong-relative, it would 404 locally or on Pages. Each task's manual verification step opens the link and confirms it lands on the root landing page from both the game folder's `file://` path context implied by `../`.
- **Canvas CSS scaling silently breaks pointer/touch math:** `bullet-hell-tank-arena`'s `js/input.js` and `block-puzzle`'s `js/input.js` compute `scaleX = canvas.width / rect.width` (and Y) from the live rendered size, so shrinking the canvas via CSS must NOT also change the canvas's `width`/`height` attributes (resolution) — only its on-screen CSS size. Each of those two tasks' verification confirms clicking/dragging still hits the correct cell/target after the canvas is shrunk.
- **math-formular has no canvas pointer interaction to break** — confirmed by grep (no `addEventListener` on the canvas element anywhere in its `js/`), so this game's only risk is the `#controls` row (text input + Fire button) getting clipped or overlapping the canvas at narrow widths; verified by checking the controls row is still fully visible and clickable under the shrunk canvas.
- **Fixed-position back button overlapping live gameplay:** `bullet-hell-tank-arena`'s touch joystick zones sit in the bottom screen corners (per its CLAUDE.md), so the back button must be top-left, not bottom-anywhere, and the tank-arena task's verification explicitly checks the button sits clear of both joystick zones at a narrow mobile width.
- **Back button unreachable behind the game-over overlay:** math-formular and block-puzzle both show a `position: fixed; inset: 0` game-over overlay with `z-index: 10` when a match ends; the back button must render above it (`z-index` higher than 10) so a player can still leave after a game ends. Verified per-task by checking the button's `z-index` value in the stylesheet.

---

### Task 1: bullet-hell-tank-arena — add back-to-menu link

**Files:**
- Modify: `bullet-hell-tank-arena/index.html`
- Modify: `bullet-hell-tank-arena/css/style.css`

**Interfaces:**
- Produces: a `.back-button` CSS class and `<a class="back-button" href="../index.html">← Menu</a>` markup pattern that Tasks 2 and 3 replicate (each game keeps its own copy — no shared file).

- [ ] **Step 1: Add the back-button markup**

In `bullet-hell-tank-arena/index.html`, insert immediately after `<body>` and before the `<canvas id="game" ...>` line:

```html
<a class="back-button" href="../index.html">← Menu</a>
```

- [ ] **Step 2: Add the back-button CSS**

Append to `bullet-hell-tank-arena/css/style.css`:

```css
.back-button {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  left: max(12px, env(safe-area-inset-left));
  z-index: 30;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(16, 20, 26, 0.72);
  border: 1px solid #48d8d8;
  color: #48d8d8;
  font-family: system-ui, sans-serif;
  font-size: 0.85rem;
  text-decoration: none;
}

.back-button:hover {
  background: rgba(72, 216, 216, 0.18);
}
```

- [ ] **Step 3: Manually verify**

Open `bullet-hell-tank-arena/index.html` directly in a browser (double-click, or via Chrome at a narrow viewport e.g. 375×667):
- Expected: a small pill-shaped "← Menu" button is visible in the top-left corner, clear of both bottom-corner touch-joystick zones; clicking it navigates to the repo root landing page (`index.html` one level up).

- [ ] **Step 4: Commit**

```bash
git add bullet-hell-tank-arena/index.html bullet-hell-tank-arena/css/style.css
git commit -m "feat(tank-arena): add back-to-menu link"
```

---

### Task 2: math-formular — mobile-fit canvas + back-to-menu link

**Files:**
- Modify: `math-formular/index.html`
- Modify: `math-formular/css/style.css`

**Interfaces:**
- Consumes: the `.back-button` CSS pattern from Task 1 (same class name and rule, copied — this game has no shared stylesheet to import from).

- [ ] **Step 1: Add the back-button markup**

In `math-formular/index.html`, insert immediately after `<body>` and before the `<canvas id="game" ...>` line:

```html
<a class="back-button" href="../index.html">← Menu</a>
```

- [ ] **Step 2: Add the back-button CSS**

Append to `math-formular/css/style.css` the same `.back-button` / `.back-button:hover` rules as Task 1, Step 2, verbatim.

- [ ] **Step 3: Make the canvas scale to the viewport**

In `math-formular/css/style.css`, change the existing `#game` rule from:

```css
#game {
  display: block;
  background: #6eb5e8;
  border: 2px solid #1c2430;
}
```

to:

```css
#game {
  display: block;
  background: #6eb5e8;
  border: 2px solid #1c2430;
  max-width: 100vw;
  max-height: 75vh;
  width: auto;
  height: auto;
  touch-action: none;
}
```

(This only caps the CSS display size — the canvas keeps its `900`×`600` pixel-attribute resolution, so there is no pointer-math change needed since this game has no canvas pointer handlers.)

- [ ] **Step 4: Manually verify**

Open `math-formular/index.html` in a browser at a narrow viewport (e.g. 375×667):
- Expected: the canvas shrinks to fit the screen width with no horizontal overflow/scrollbar; the `#controls` row (formula input, Fire button, labels) remains fully visible and usable below it; the back button appears top-left and, after triggering a game-over, remains clickable above the game-over overlay.

- [ ] **Step 5: Commit**

```bash
git add math-formular/index.html math-formular/css/style.css
git commit -m "feat(math-formular): fit canvas to mobile viewport, add back-to-menu link"
```

---

### Task 3: block-puzzle — mobile-fit canvas + back-to-menu link

**Files:**
- Modify: `block-puzzle/index.html`
- Modify: `block-puzzle/css/style.css`

**Interfaces:**
- Consumes: the `.back-button` CSS pattern from Task 1 (same class name and rule, copied).

- [ ] **Step 1: Add the back-button markup**

In `block-puzzle/index.html`, insert immediately after `<body>` and before the `<h1>Block Puzzle</h1>` line:

```html
<a class="back-button" href="../index.html">← Menu</a>
```

- [ ] **Step 2: Add the back-button CSS**

Append to `block-puzzle/css/style.css` the same `.back-button` / `.back-button:hover` rules as Task 1, Step 2, verbatim.

- [ ] **Step 3: Make the canvas scale to the viewport**

In `block-puzzle/css/style.css`, change the existing `#game` rule from:

```css
#game {
  display: block;
  background: #1c2430;
  border: 2px solid #2a3442;
  border-radius: 8px;
  touch-action: none;
}
```

to:

```css
#game {
  display: block;
  background: #1c2430;
  border: 2px solid #2a3442;
  border-radius: 8px;
  max-width: 100vw;
  max-height: 72vh;
  width: auto;
  height: auto;
  touch-action: none;
}
```

(The canvas keeps its `432`×`564` pixel-attribute resolution set in `js/main.js`; `js/input.js` already derives `scaleX`/`scaleY` from `rect.width`/`rect.height` vs `canvas.width`/`canvas.height`, so dragging stays accurate after the CSS shrink.)

- [ ] **Step 4: Manually verify**

Open `block-puzzle/index.html` in a browser at a narrow viewport (e.g. 375×667):
- Expected: the canvas (with the `h1` and `#hud` above it) shrinks to fit with no horizontal overflow; dragging a tray piece onto the grid still places it on the correct cell at the shrunk size; the back button appears top-left and stays clickable above the game-over overlay.

- [ ] **Step 5: Commit**

```bash
git add block-puzzle/index.html block-puzzle/css/style.css
git commit -m "feat(block-puzzle): fit canvas to mobile viewport, add back-to-menu link"
```
