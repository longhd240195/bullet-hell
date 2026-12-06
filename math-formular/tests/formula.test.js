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
test('optional leading "y =" is accepted, case-insensitively and with spaces', () => {
  assert.ok(Math.abs(fnOf('y=-x^2+3')(1) - 2) < 1e-9);
  assert.ok(Math.abs(fnOf('  Y = x*2')(3) - 6) < 1e-9);
});

test('identifiers and functions are case-insensitive', () => {
  assert.ok(Math.abs(fnOf('Sin(X)')(0)) < 1e-9);
  assert.ok(Math.abs(fnOf('PI')() - Math.PI) < 1e-9);
});

test('a bare "y" is still an unknown identifier', () => {
  assert.equal(Formula.compile('y').ok, false);
});
