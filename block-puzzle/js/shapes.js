(function (root) {
  // Each shape is a list of [row, col] cell offsets, normalized so the
  // minimum row and column are both 0.
  const SHAPES = [
    [[0, 0]], // single

    [[0, 0], [0, 1]], // domino horizontal
    [[0, 0], [1, 0]], // domino vertical

    [[0, 0], [0, 1], [0, 2]], // tromino I horizontal
    [[0, 0], [1, 0], [2, 0]], // tromino I vertical

    [[0, 0], [1, 0], [1, 1]], // tromino L, 4 rotations
    [[0, 0], [0, 1], [1, 0]],
    [[0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 1]],

    [[0, 0], [0, 1], [0, 2], [0, 3]], // tetromino I horizontal
    [[0, 0], [1, 0], [2, 0], [3, 0]], // tetromino I vertical

    [[0, 0], [0, 1], [1, 0], [1, 1]], // tetromino O (2x2 square)

    [[0, 0], [0, 1], [0, 2], [1, 1]], // tetromino T, 4 rotations
    [[0, 0], [1, 0], [1, 1], [2, 0]],
    [[0, 1], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 0], [1, 1], [2, 1]],

    [[0, 0], [0, 1], [1, 1], [1, 2]], // tetromino S
    [[0, 1], [0, 2], [1, 0], [1, 1]], // tetromino Z

    [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], // corner L (big), 4 rotations
    [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
    [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]],

    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] // 3x3 square
  ];

  function normalize(cells) {
    const minRow = Math.min.apply(null, cells.map((c) => c[0]));
    const minCol = Math.min.apply(null, cells.map((c) => c[1]));
    return cells.map(([r, c]) => [r - minRow, c - minCol]);
  }

  function boundingBox(cells) {
    const rows = cells.map((c) => c[0]);
    const cols = cells.map((c) => c[1]);
    return {
      height: Math.max.apply(null, rows) + 1,
      width: Math.max.apply(null, cols) + 1
    };
  }

  function pickRandomShape(rng) {
    const random = rng || Math.random;
    const index = Math.floor(random() * SHAPES.length);
    return SHAPES[index].map((cell) => cell.slice());
  }

  function pickRandomColor(colors, rng) {
    const random = rng || Math.random;
    const index = Math.floor(random() * colors.length);
    return colors[index];
  }

  const Shapes = { SHAPES, normalize, boundingBox, pickRandomShape, pickRandomColor };

  root.BP = root.BP || {};
  root.BP.Shapes = Shapes;
  if (typeof module !== 'undefined' && module.exports) module.exports = Shapes;
})(typeof window !== 'undefined' ? window : globalThis);
