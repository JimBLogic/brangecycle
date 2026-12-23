import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {slopeSample, validateSlope} from '../lib/predictive-validation.mjs';

const {edition} = JSON.parse(readFileSync('evidence/source-sample.json', 'utf8'));
const asOf = edition.checkedAt.slice(0, 10);
const {yieldCurve, unemployment} = edition.series;
const series = {yieldCurve, unemployment};

test('archived FRED holdout reproduces the published summary and CLI', () => {
  const {slope} = JSON.parse(readFileSync('lib/predictive-results.json', 'utf8'));
  const cli = JSON.parse(execFileSync(process.execPath, ['scripts/validate-predictive.mjs'], {encoding: 'utf8'}));
  assert.deepEqual(cli.slope, slope);
  assert.deepEqual(validateSlope(series, asOf), slope);
  assert.equal(slope.status, 'ok');
  assert.equal(slope.train.n, 81);
  assert.equal(slope.test.n, 32);
  assert.equal(slope.extrapolated, 21);
  assert.deepEqual(slope.model, {mae: 1.699035, rmse: 1.893519});
  assert.deepEqual(slope.baseline, {mae: 0.278125, rmse: 0.318689});
});

test('holdout uses calendar targets, two months of embargo and prior-month spreads only', () => {
  const {train, test: holdout, omittedOrigins} = slopeSample(series, asOf);
  assert.equal(train.at(-1).target, '2022-10');
  assert.equal(holdout[0].origin, '2023-01');
  assert.equal(holdout.at(-1).target, '2026-09');
  assert.deepEqual(omittedOrigins, ['2024-10']); // No October 2025 UNRATE in the archive.
  for (const {origin, target} of [...train, ...holdout]) {
    assert.equal(target, String(Number(origin.slice(0, 4)) + 1) + origin.slice(4));
  }
  const changed = slopeSample({
    yieldCurve: yieldCurve.map(p => p.date >= '2023-01-01' ? {...p, value: 100} : p),
    unemployment: unemployment.map(p => p.date >= '2022-11-01' ? {...p, value: 10} : p),
  }, asOf);
  assert.deepEqual(changed.train, train);
  assert.equal(changed.test[0].x, holdout[0].x);
  assert.notEqual(changed.test[0].y, holdout[0].y);
  assert.equal(changed.test[1].x, 100);
});

// Synthetic unit cases only. These observations never enter the CLI or public result.
test('synthetic linear series gives zero OLS error, baseline metrics in percentage points', () => {
  const yields = [], rates = [];
  for (let i = 0; i < 72; i++) {
    const date = new Date(Date.UTC(2019, i, 1)).toISOString().slice(0, 10);
    rates.push({date, value: i ** 2 / 288});
    for (let day = 1; day <= 15; day++) {
      yields.push({date: date.slice(0, 8) + String(day).padStart(2, '0'), value: i / 12});
    }
  }
  const result = validateSlope({yieldCurve: yields, unemployment: rates}, '2025-01-01');
  assert.deepEqual(result.model, {mae: 0, rmse: 0});
  assert.equal(result.test.n, 12);
  // Change between months i and i+12 is i / 12 + 0.5 for i = 48..59.
  assert.equal(result.baseline.mae, 4.958333);
  assert.equal(result.baseline.rmse, 4.966671);
});

test('synthetic gaps, constant inputs and invalid dates cannot create scores', () => {
  const constant = yieldCurve.map(p => ({...p, value: 1}));
  assert.equal(validateSlope({yieldCurve: constant, unemployment}, asOf).status, 'insufficient');
  const short = yieldCurve.filter(p => p.date < '2023-01-01');
  assert.equal(validateSlope({yieldCurve: short, unemployment}, asOf).status, 'insufficient');
  const sparse = yieldCurve.filter(p => !p.date.startsWith('2022-12') || p.date <= '2022-12-10');
  assert.equal(slopeSample({yieldCurve: sparse, unemployment}, asOf).test[0].origin, '2023-02');
  for (const p of [yieldCurve.at(-1), {date: '2026-10-14', value: 1}, {date: '2026-10-12', value: NaN}]) {
    assert.throws(() => slopeSample({yieldCurve: [...yieldCurve, p], unemployment}, asOf), /Invalid/);
  }
});
