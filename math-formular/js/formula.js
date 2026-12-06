(function (root) {
  const FUNCS = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs']);
  const CONSTS = new Set(['pi', 'e']);
  const VAR_X = 'x';

  function tokenize(source) {
    const tokens = [];
    let i = 0;
    while (i < source.length) {
      const ch = source[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < source.length && /[0-9]/.test(source[i + 1]))) {
        let start = i;
        if (ch === '.') {
          i++;
        } else {
          while (i < source.length && /[0-9]/.test(source[i])) i++;
          if (i < source.length && source[i] === '.') {
            i++;
            while (i < source.length && /[0-9]/.test(source[i])) i++;
          }
        }
        const raw = source.slice(start, i);
        const value = Number(raw);
        if (!Number.isFinite(value)) {
          return { error: 'invalid number' };
        }
        tokens.push({ type: 'NUMBER', value });
        continue;
      }
      if (/[a-z]/.test(ch)) {
        let start = i;
        while (i < source.length && /[a-z]/.test(source[i])) i++;
        tokens.push({ type: 'IDENT', value: source.slice(start, i) });
        continue;
      }
      const singles = {
        '+': 'PLUS',
        '-': 'MINUS',
        '*': 'STAR',
        '/': 'SLASH',
        '^': 'CARET',
        '(': 'LPAREN',
        ')': 'RPAREN'
      };
      if (singles[ch]) {
        tokens.push({ type: singles[ch] });
        i++;
        continue;
      }
      return { error: 'unexpected character: ' + ch };
    }
    tokens.push({ type: 'EOF' });
    return { tokens };
  }

  function Parser(tokens) {
    this.tokens = tokens;
    this.pos = 0;
    this.error = null;
  }

  Parser.prototype.peek = function () {
    return this.tokens[this.pos];
  };

  Parser.prototype.advance = function () {
    return this.tokens[this.pos++];
  };

  Parser.prototype.fail = function (message) {
    if (!this.error) this.error = message;
    return null;
  };

  Parser.prototype.expect = function (type, message) {
    const t = this.peek();
    if (t.type !== type) {
      this.fail(message || 'expected ' + type + ', got ' + t.type);
      return false;
    }
    this.advance();
    return true;
  };

  Parser.prototype.parseExpression = function () {
    let left = this.parseTerm();
    if (!left) return null;
    while (this.peek().type === 'PLUS' || this.peek().type === 'MINUS') {
      const op = this.advance().type === 'PLUS' ? '+' : '-';
      const right = this.parseTerm();
      if (!right) return null;
      left = { type: 'binary', op, left, right };
    }
    return left;
  };

  Parser.prototype.parseTerm = function () {
    let left = this.parseUnary();
    if (!left) return null;
    while (this.peek().type === 'STAR' || this.peek().type === 'SLASH') {
      const op = this.advance().type === 'STAR' ? '*' : '/';
      const right = this.parseUnary();
      if (!right) return null;
      left = { type: 'binary', op, left, right };
    }
    return left;
  };

  Parser.prototype.parseUnary = function () {
    if (this.peek().type === 'MINUS') {
      this.advance();
      const operand = this.parseUnary();
      if (!operand) return null;
      return { type: 'unary', op: '-', operand };
    }
    return this.parsePower();
  };

  Parser.prototype.parsePower = function () {
    const left = this.parseAtom();
    if (!left) return null;
    if (this.peek().type === 'CARET') {
      this.advance();
      const right = this.parseUnary();
      if (!right) return this.fail('expected expression after ^');
      return { type: 'binary', op: '^', left, right };
    }
    return left;
  };

  Parser.prototype.parseAtom = function () {
    const t = this.peek();
    if (t.type === 'NUMBER') {
      this.advance();
      return { type: 'number', value: t.value };
    }
    if (t.type === 'IDENT') {
      const name = t.value;
      if (FUNCS.has(name)) {
        this.advance();
        if (!this.expect('LPAREN', 'expected ( after ' + name)) return null;
        const arg = this.parseExpression();
        if (!arg) return null;
        if (!this.expect('RPAREN', 'expected )')) return null;
        return { type: 'call', name, arg };
      }
      if (name === VAR_X || CONSTS.has(name)) {
        this.advance();
        return { type: 'ident', name };
      }
      return this.fail('unknown identifier: ' + name);
    }
    if (t.type === 'LPAREN') {
      this.advance();
      const inner = this.parseExpression();
      if (!inner) return null;
      if (!this.expect('RPAREN', 'expected )')) return null;
      return inner;
    }
    if (t.type === 'EOF') {
      return this.fail('unexpected end of input');
    }
    return this.fail('unexpected token');
  };

  function evaluate(node, x) {
    switch (node.type) {
      case 'number':
        return node.value;
      case 'ident':
        if (node.name === VAR_X) return x;
        if (node.name === 'pi') return Math.PI;
        if (node.name === 'e') return Math.E;
        return NaN;
      case 'unary':
        return -evaluate(node.operand, x);
      case 'binary': {
        const l = evaluate(node.left, x);
        const r = evaluate(node.right, x);
        switch (node.op) {
          case '+':
            return l + r;
          case '-':
            return l - r;
          case '*':
            return l * r;
          case '/':
            return l / r;
          case '^':
            return Math.pow(l, r);
          default:
            return NaN;
        }
      }
      case 'call': {
        const arg = evaluate(node.arg, x);
        switch (node.name) {
          case 'sin':
            return Math.sin(arg);
          case 'cos':
            return Math.cos(arg);
          case 'tan':
            return Math.tan(arg);
          case 'sqrt':
            return Math.sqrt(arg);
          case 'abs':
            return Math.abs(arg);
          default:
            return NaN;
        }
      }
      default:
        return NaN;
    }
  }

  const Formula = {
    compile(text) {
      try {
        if (typeof text !== 'string') {
          return { ok: false, error: 'expected a string' };
        }
        const lex = tokenize(text.toLowerCase().replace(/^\s*y\s*=/, ''));
        if (lex.error) {
          return { ok: false, error: lex.error };
        }
        const parser = new Parser(lex.tokens);
        const ast = parser.parseExpression();
        if (parser.error) {
          return { ok: false, error: parser.error };
        }
        if (!ast) {
          return { ok: false, error: parser.error || 'parse error' };
        }
        if (parser.peek().type !== 'EOF') {
          return { ok: false, error: 'unexpected token after expression' };
        }
        const fn = function (x) {
          return evaluate(ast, x);
        };
        return { ok: true, fn };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : 'compile error' };
      }
    }
  };

  root.BH = root.BH || {};
  root.BH.Formula = Formula;
  if (typeof module !== 'undefined' && module.exports) module.exports = Formula;
})(typeof window !== 'undefined' ? window : globalThis);