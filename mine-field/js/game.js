(function (root) {
  const SIZE = 5;
  const CELLS = SIZE * SIZE;
  const START_BALANCE = 1000;

  function create(balance) {
    return {
      balance: balance === undefined ? START_BALANCE : balance,
      phase: 'idle', // idle | playing | won | lost
      bet: 0, mines: 0, mineSet: [], revealed: [], safe: 0, payout: 0
    };
  }

  // Payout multiplier = (safe cells revealed) ^ (mine count).
  function multiplier(safe, mines) { return Math.pow(safe, mines); }
  function currentPayout(g) { return Math.floor(g.bet * multiplier(g.safe, g.mines)); }

  function start(g, bet, mines, rng) {
    if (g.phase === 'playing') return false;
    if (!Number.isInteger(bet) || bet < 1 || bet > g.balance) return false;
    if (!Number.isInteger(mines) || mines < 1 || mines > CELLS - 1) return false;
    rng = rng || Math.random;
    const idx = [];
    for (let i = 0; i < CELLS; i++) idx.push(i);
    for (let i = CELLS - 1; i > 0; i--) { // Fisher-Yates
      const j = Math.floor(rng() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    g.balance -= bet;
    g.bet = bet; g.mines = mines; g.mineSet = idx.slice(0, mines);
    g.revealed = []; g.safe = 0; g.payout = 0; g.phase = 'playing';
    return true;
  }

  function cashout(g) {
    if (g.phase !== 'playing' || g.safe === 0) return false;
    g.payout = currentPayout(g);
    g.balance += g.payout;
    g.phase = 'won';
    return true;
  }

  // Returns 'mine' | 'safe' | null (invalid click).
  function reveal(g, i) {
    if (g.phase !== 'playing' || i < 0 || i >= CELLS || g.revealed.includes(i)) return null;
    g.revealed.push(i);
    if (g.mineSet.includes(i)) { g.phase = 'lost'; g.payout = 0; return 'mine'; }
    g.safe += 1;
    if (g.safe === CELLS - g.mines) cashout(g);
    return 'safe';
  }

  const Game = { SIZE, CELLS, START_BALANCE, create, start, reveal, cashout, multiplier, currentPayout };
  root.MF = root.MF || {};
  root.MF.Game = Game;
  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
})(typeof window !== 'undefined' ? window : globalThis);
