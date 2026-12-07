// Landing-page data: one entry per game folder in this repo. Plain global
// (not fetched) so the landing page keeps working over file:// too.
window.GAMES = [
  {
    title: 'Bullet Hell Tank Arena',
    path: 'bullet-hell-tank-arena/',
    description: 'Top-down tank arena shooter. WASD + mouse-aim on desktop, dual virtual sticks on mobile.'
  },
  {
    title: 'Formula Duel',
    path: 'math-formular/',
    description: 'Turn-based math-trajectory duel: type a y = f(x) formula each turn to arc a shot over destructible block-stack terrain at your opponent.'
  },
  {
    title: 'Block Puzzle',
    path: 'block-puzzle/',
    description: 'Drag blocks onto a 7x7 grid to fill a row or column — a car drives across every line you clear.'
  },
  {
    title: 'Mine Field',
    path: 'mine-field/',
    description: 'Bet points on a 5x5 field: pick your mine count, reveal safe tiles to grow the multiplier, and cash out before you hit one.'
  },
  {
    title: 'Climbing',
    path: 'climbing/',
    description: 'Pick a safe tile in each row to climb higher — one tile hides a bomb. Fewer tiles per row means a bigger payout. Cash out any time.'
  }
];
