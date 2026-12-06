const { test } = require('node:test');
const assert = require('node:assert');
const Car = require('../js/car.js');
const Constants = require('../js/constants.js');

test('spawnRun adds a run with zero elapsed time', () => {
  const effects = [];
  Car.spawnRun(effects, 'row', 2, new Array(7).fill('orange'));
  assert.strictEqual(effects.length, 1);
  assert.strictEqual(effects[0].elapsedMs, 0);
  assert.strictEqual(effects[0].axis, 'row');
  assert.strictEqual(effects[0].index, 2);
});

test('update advances elapsed time and removes a run once it finishes', () => {
  const effects = [];
  Car.spawnRun(effects, 'col', 0, new Array(7).fill('red'));
  Car.update(effects, Constants.CAR_DURATION_MS / 2);
  assert.strictEqual(effects.length, 1);
  assert.ok(Car.progress(effects[0]) > 0 && Car.progress(effects[0]) < 1);

  Car.update(effects, Constants.CAR_DURATION_MS);
  assert.strictEqual(effects.length, 0);
});

test('progress is clamped to 1 and never exceeds it', () => {
  const effects = [];
  Car.spawnRun(effects, 'row', 0, new Array(7).fill('green'));
  effects[0].elapsedMs = Constants.CAR_DURATION_MS * 5;
  assert.strictEqual(Car.progress(effects[0]), 1);
});

test('collectedUpTo grows from 0 to size as the run completes', () => {
  const run = { elapsedMs: 0, durationMs: 1000 };
  assert.strictEqual(Car.collectedUpTo(run, 7), 0);
  run.elapsedMs = 500;
  assert.strictEqual(Car.collectedUpTo(run, 7), 3);
  run.elapsedMs = 1000;
  assert.strictEqual(Car.collectedUpTo(run, 7), 7);
});

test('multiple simultaneous runs (row + column clear at once) are tracked independently', () => {
  const effects = [];
  Car.spawnRun(effects, 'row', 1, new Array(7).fill('purple'));
  Car.spawnRun(effects, 'col', 4, new Array(7).fill('purple'));
  Car.update(effects, 10);
  assert.strictEqual(effects.length, 2);
});
