import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ResearchDesk} from '../components/research-desk.tsx';
import {Overview} from '../components/pages.tsx';
import {homeCoverage} from '../lib/home-coverage.ts';
import {contributionAnalysis} from '../lib/market-interpretation.ts';
import {publicHistoricalEdition, publicEdition} from '../lib/public-release.ts';
import {link} from '../lib/routes.ts';

// Freeze the source sample at the time it was collected. The raw sample has
// 91% coverage and private series, while its public projection has 78%.
const {edition: raw} = JSON.parse(readFileSync('evidence/source-sample.json', 'utf8'));
const project = overrides => publicHistoricalEdition({...raw, series: {...raw.series, ...overrides}});
const actual = project({});
// Synthetic variations only for exercising weights, eligibility and limits.
const debtToGdp = [...raw.series.debtToGdp, {date: '2026-04-01', value: 125}];
const below = project({yieldCurve: [], treasury10y: [], treasury2y: []});
const cases = [
  {edition: actual, score: 52, percent: 78, missing: {creditRisk: 13, debtBurden: 9}},
  {edition: project({debtToGdp}), score: 54, percent: 87, missing: {creditRisk: 13}},
  {edition: project({unemployment: []}), score: 55, percent: 70, missing: {creditRisk: 13, labour: 8, debtBurden: 9}},
  {edition: below, score: null, percent: 68, missing: {creditRisk: 13, termStructure: 10, debtBurden: 9}},
];

test('homepage measures nominal signal weights, independently of counts of inputs and signals', () => {
  assert.equal(actual.inputsCoverage.available, 11);
  assert.equal(actual.inputsCoverage.total, 14);
  assert.equal(Math.round(raw.model.availableWeight * 100), 91);
  for (const {edition, score, percent, missing} of cases) {
    for (const locale of ['es', 'en']) {
      const reading = homeCoverage(edition, locale);
      assert.equal(reading.score, score);
      assert.equal(reading.weightPercent, percent);
      assert.equal(reading.totalCount, 10);
      assert.equal(reading.readyCount, 10 - Object.keys(missing).length);
      assert.equal(reading.missing.length, Object.keys(missing).length);
      assert.deepEqual(Object.fromEntries(reading.missing.map(m => [m.key, m.weightPercent])), missing);
      assert.equal(reading.weightPercent + reading.missing.reduce((n, m) => n + m.weightPercent, 0), 100);
    }
  }
});

test('all 512 public availability masks normalize eligible weights and never count excluded credit', () => {
  // Synthetic availability changes use the same traceable scores and series.
  // Some masks cannot occur together in production because they share inputs.
  const source = cases[1].edition;
  const weights = {money: 14, monetaryStance: 13, termStructure: 10, production: 12, labour: 8,
    consumerPrices: 9, resourcesFx: 6, debtBurden: 9, fiscalImpulse: 6};
  const keys = Object.keys(weights);
  for (let mask = 0; mask < 2 ** keys.length; mask++) {
    const scores = {...source.model.scores};
    const signalReady = {...source.model.signalReady};
    let used = 0, numerator = 0;
    const missing = ['creditRisk'];
    keys.forEach((key, i) => {
      if (mask & (1 << i)) {
        used += weights[key];
        numerator += weights[key] * scores[key];
      } else {
        missing.push(key);
        signalReady[key] = false;
        scores[key] = null;
      }
    });
    scores.composite = used >= 70 ? Math.round(numerator / used) : null;
    const status = used < 70 ? 'WITHHELD' : 'PROVISIONAL';
    const signals = source.model.signals.map(({key}) => ({key, value: scores[key]}));
    const row = {...source, status, model: {...source.model, modelStatus: status.toLowerCase(), signals,
        signalReady, scores, availableWeight: used / 100},
      inputsCoverage: {...source.inputsCoverage, usableWeight: used / 100}};
    // Arithmetic over hypothetical masks is valid independently of
    // authentication. These copied editions never possess the captured public
    // calculation, so they cannot acquire a homepage claim by changing fields.
    const arithmetic = contributionAnalysis(row);
    assert.equal(arithmetic.availableWeight, used / 100);
    assert.equal(arithmetic.valid, used >= 70);
    assert.equal(arithmetic.score, scores.composite);
    assert.deepEqual(arithmetic.rows.filter(r=>r.score===null).map(r=>r.key).sort(),missing.sort());
    assert.equal(homeCoverage(row, 'en'), null);
  }
});

test('only a reproducible public reading is eligible for the homepage score', () => {
  assert.equal(below.model.availableWeight, 0.68);
  for (const edition of [
    null, raw, {...actual, status: 'WITHHELD'},
    {...below, status: 'PROVISIONAL'},
    {...below, model: {...below.model, scores: {...below.model.scores, composite: 0}}},
    {...below, model: {...below.model, scores: {...below.model.scores, money: 83}}},
    {...actual, sourcePolicyVersion: raw.sourcePolicyVersion},
    {...raw, modelVersion: actual.modelVersion, sourcePolicyVersion: actual.sourcePolicyVersion},
    {...actual, inputsCoverage: {...actual.inputsCoverage, usableWeight: 0.91}},
    {...actual, model: {...actual.model, availableWeight: 0.8}},
    {...actual, model: {...actual.model, scores: {...actual.model.scores, composite: 53}}},
    // Same displayed score after rounding, but a signal no longer matches its input.
    {...actual, model: {...actual.model, scores: {...actual.model.scores, money: 83}}},
  ]) {
    assert.equal(homeCoverage(edition, 'es'), null);
  }
});

test('restricted data cannot alter homepage score, missing signals or weights', t => {
  t.mock.method(Date, 'now', () => Date.parse(raw.checkedAt));
  const privateValues = Object.fromEntries(['creditSpread', 'vix', 'bitcoin', 'sp500'].map(key =>
    [key, [{date: '2026-10-12', value: 7654321}]]));
  const projected = publicEdition({...raw, series: {...raw.series, ...privateValues}});
  for (const locale of ['es', 'en']) {
    assert.deepEqual(homeCoverage(projected, locale), homeCoverage(actual, locale));
  }
});

function renderCoverage(View, locale, edition, historical = null) {
  const page = renderToStaticMarkup(h(View, {locale, edition, historical, quote: null,
    events: [], lastCheck: edition?.checkedAt ?? null, page: 'home', tail: '', now: Date.parse(raw.checkedAt)}));
  const sections = page.match(/<section\b[^>]*data-home-coverage="[^"]+"[^>]*>[\s\S]*?<\/section>/g);
  assert.equal(sections?.length, 1, 'Expected exactly one homepage coverage block');
  return sections[0];
}
const visible = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

test('ES/EN homepage puts the projected score, used weight and every omission together', () => {
  for (const View of [Overview, ResearchDesk]) for (const locale of ['es', 'en']) for (const {edition, score, percent, missing} of cases) {
    const section = renderCoverage(View, locale, edition);
    const text = visible(section).replaceAll(' ', '');
    if (score === null) {
      assert.match(section, /data-home-coverage="withheld"/);
      assert.doesNotMatch(section, /data-home-score=/);
      assert.doesNotMatch(text, /\d+\/100/);
      assert.ok(text.includes('70%'), 'Show the minimum before publishing an index');
    } else {
      assert.match(section, /data-home-coverage="partial"/);
      assert.ok(section.includes('data-home-score="' + score + '"'));
      assert.ok(text.includes(score + '/100'));
    }
    assert.ok(section.includes('data-home-weight="' + percent + '"'));
    assert.ok(text.includes(percent + '%'));
    const items = section.match(/<li\b[^>]*data-missing-signal="[^"]+"[^>]*>[\s\S]*?<\/li>/g) ?? [];
    assert.equal(items.length, Object.keys(missing).length);
    for (const {key, name, weightPercent} of homeCoverage(edition, locale).missing) {
      const item = items.find(row => row.includes('data-missing-signal="' + key + '"'));
      assert.ok(item, key);
      const copy = visible(item);
      assert.ok(copy.includes(name), copy);
      assert.ok(copy.replaceAll(' ', '').includes(weightPercent + '%'), copy);
      assert.match(copy.replace(name, ''), /\p{L}{4,}/u, 'Explain the effect of this missing signal');
    }
    assert.match(visible(section), locale === 'es' ? /cr[eé]dit/i : /credit/i);
    assert.doesNotMatch(section, /NaN|undefined|Infinity/);
  }
});

test('absent and withheld homepage readings never substitute a historical score or zero', () => {
  const unavailable = [null, publicHistoricalEdition({...raw, status: 'WITHHELD'})];
  for (const View of [Overview, ResearchDesk]) for (const locale of ['es', 'en']) for (const edition of unavailable) {
    const section = renderCoverage(View, locale, edition, actual);
    assert.match(section, /data-home-coverage="unavailable"/);
    assert.doesNotMatch(section, /data-home-(?:score|weight)=/);
    assert.doesNotMatch(visible(section), /\d+\s*\/\s*100/);
    assert.ok(section.includes('href="' + link(locale, 'status') + '"'));
  }
});
