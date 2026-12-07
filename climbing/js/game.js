(function (root) {
  const START_BALANCE = 1000;
  const MIN_WIDTH = 2, MAX_WIDTH = 4;

  function create(balance) {
    return { balance: balance === undefined ? START_BALANCE : balance,
      phase: 'idle', // idle | playing | won | lost
      bet: 0, width: 0, rows: [], bombCol: -1, safe: 0, payout: 0 };
  }

  // Score multiplier = (safe rows cleared) ^ (5 - tiles per row).
  function multiplier(safe, width) { return Math.pow(safe, 5 - width); }
  function currentPayout(g) { return Math.floor(g.bet * multiplier(g.safe, g.width)); }

  function newBomb(g, rng) { g.bombCol = Math.floor((rng || Math.random)() * g.width); }

  function start(g, bet, width, rng) {
    if (g.phase === 'playing') return false;
    if (!Number.isInteger(bet) || bet < 1 || bet > g.balance) return false;
    if (!Number.isInteger(width) || width < MIN_WIDTH || width > MAX_WIDTH) return false;
    g.balance -= bet;
    g.bet = bet; g.width = width; g.rows = []; g.safe = 0; g.payout = 0; g.phase = 'playing';
    newBomb(g, rng);
    return true;
  }

  function cashout(g) {
    if (g.phase !== 'playing' || g.safe === 0) return false;
    g.payout = currentPayout(g);
    g.balance += g.payout;
    g.phase = 'won';
    return true;
  }

  // Returns 'bomb' | 'safe' | null. Rows record {bomb, pick} for display.
  function pick(g, col, rng) {
    if (g.phase !== 'playing' || !Number.isInteger(col) || col < 0 || col >= g.width) return null;
    g.rows.push({ bomb: g.bombCol, pick: col });
    if (col === g.bombCol) { g.phase = 'lost'; g.payout = 0; return 'bomb'; }
    g.safe += 1;
    newBomb(g, rng);
    return 'safe';
  }

  const Game = { START_BALANCE, MIN_WIDTH, MAX_WIDTH, create, start, pick, cashout, multiplier, currentPayout };
  root.CL = root.CL || {};
  root.CL.Game = Game;
  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
})(typeof window !== 'undefined' ? window : globalThis);
