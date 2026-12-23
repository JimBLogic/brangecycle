// Run from the checkout with Node 24. No network, active database or clock.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {validateSlope} from '../lib/predictive-validation.mjs';
import {publicSeries} from '../lib/public-series.ts';

const sample = new URL('../evidence/source-sample.json', import.meta.url);
const destination = new URL('../lib/predictive-results.json', import.meta.url);
const {edition} = JSON.parse(readFileSync(sample, 'utf8'));
for (const [key, id] of [['yieldCurve', 'T10Y2Y'], ['unemployment', 'UNRATE']]) {
  const observation = edition.observations[key];
  if (!publicSeries(key) || observation.providerSeriesId !== id || observation.validationStatus !== 'VALID') {
    throw new Error('Expected approved and validated series ' + id);
  }
}
const {yieldCurve, unemployment} = edition.series;
const slope = validateSlope({yieldCurve, unemployment}, edition.checkedAt.slice(0, 10));
if (process.argv.includes('--write')) {
  const existing = existsSync(destination) ? JSON.parse(readFileSync(destination, 'utf8')) : {};
  writeFileSync(destination, JSON.stringify({...existing, slope}, null, 2) + '\n');
}
console.log(JSON.stringify({slope}, null, 2));
