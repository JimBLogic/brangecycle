// Retrospective experiment on two public series, independent of the cycle index.
// A month is addressed by calendar number, never by position in a sparse array.
const month = date => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const label = m => new Date(Date.UTC(Math.floor(m / 12), m % 12, 1)).toISOString().slice(0, 7);
const cutoff = month('2023-01');
const horizonMonths = 12;
const embargoMonths = 2;
const minDailyObservations = 15;
const mean = values => values.reduce((sum, v) => sum + v, 0) / values.length;
const round = value => Number(value.toFixed(6));

function checkPoints(points, asOf, monthly) {
  let previous = '';
  for (const {date, value} of points) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date || date > asOf || date <= previous ||
        (monthly && !date.endsWith('-01')) || !Number.isFinite(value)) {
      throw new Error('Invalid, duplicate, future or unsorted observation');
    }
    previous = date;
  }
}

export function slopeSample({yieldCurve, unemployment}, asOf) {
  if (!Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString().slice(0, 10) !== asOf) {
    throw new Error('Invalid sample date');
  }
  checkPoints(yieldCurve, asOf, false);
  checkPoints(unemployment, asOf, true);
  const daily = new Map();
  for (const {date, value} of yieldCurve) {
    const m = month(date);
    if (!daily.has(m)) daily.set(m, []);
    daily.get(m).push(value);
  }
  // Reject partial reference months. The archive is a single revised vintage,
  // so this is not evidence that every value was known at its historical date.
  const rates = new Map(unemployment.filter(p => month(p.date) < month(asOf))
    .map(p => [month(p.date), p.value]));
  const train = [], test = [], omittedOrigins = [];
  if (!rates.size) return {train, test, omittedOrigins};
  const first = Math.min(...rates.keys());
  const last = Math.max(...rates.keys()) - horizonMonths;
  for (let t = first; t <= last; t++) {
    const target = t + horizonMonths;
    if (t < cutoff && target >= cutoff - embargoMonths) continue;
    const spread = daily.get(t - 1);
    if (!rates.has(t) || !rates.has(target) || !spread || spread.length < minDailyObservations) {
      if (t >= cutoff) omittedOrigins.push(label(t));
      continue;
    }
    // Forecast at the start of t. UNRATE(t) is part of the target only.
    const row = {origin: label(t), target: label(target), x: mean(spread), y: rates.get(target) - rates.get(t)};
    (t < cutoff ? train : test).push(row);
  }
  return {train, test, omittedOrigins};
}

function period(rows) {
  return {n: rows.length, start: rows[0]?.origin ?? null, end: rows.at(-1)?.origin ?? null,
    lastTarget: rows.at(-1)?.target ?? null};
}

function errors(rows, forecast) {
  const residuals = rows.map(({x, y}) => y - forecast(x));
  return {mae: round(mean(residuals.map(Math.abs))), rmse: round(Math.sqrt(mean(residuals.map(e => e ** 2))))};
}

export function validateSlope(series, asOf) {
  const {train, test, omittedOrigins} = slopeSample(series, asOf);
  const summary = {asOf, cutoff: label(cutoff), horizonMonths, embargoMonths, minDailyObservations,
    train: period(train), test: period(test), omittedOrigins};
  return evaluateLinear(train, test, summary);
}

// Callers provide chronologically separate sets of {x, y} observations.
// Only the training set determines the fitted coefficients and input range.
export function evaluateLinear(train, test, summary) {
  // Two points are needed for a line. Require at least one full year's worth
  // of test origins before summarising annual forecast errors.
  if (train.length < 2 || test.length < horizonMonths) return {status: 'insufficient', ...summary};
  const x = train.map(p => p.x);
  const xMean = mean(x), yMean = mean(train.map(p => p.y));
  const variance = mean(x.map(v => (v - xMean) ** 2));
  if (variance <= Number.EPSILON) return {status: 'insufficient', ...summary};
  const slope = mean(train.map(p => (p.x - xMean) * (p.y - yMean))) / variance;
  const min = Math.min(...x), max = Math.max(...x);
  return {status: 'ok', ...summary, extrapolated: test.filter(p => p.x < min || p.x > max).length,
    model: errors(test, v => yMean + slope * (v - xMean)), baseline: errors(test, () => 0)};
}
