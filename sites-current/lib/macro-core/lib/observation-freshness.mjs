/** FRED quarterly timestamps label the first day of the reference quarter.
 * An observation's measured age must start at the END of that covered period.
 * Preserve original dates/values in storage, provenance and output: no data mutation.
 */
import { normalizeSeries, validDate } from './series-quality.mjs';

export const MONTHLY_FRED_KEYS = Object.freeze([
  'm2', 'fedFunds', 'cpi', 'unemployment', 'industrialProduction',
  'capacityUtilization', 'manufacturingSurvey',
]);

export const QUARTERLY_FRED_KEYS = Object.freeze([
  'federalDebt',
  'debtToGdp',
  'realGdpGrowth',
]);

export function referencePeriodEnd(key, date, now = Date.now()) {
  if (!validDate(date, now)) return null;
  if (Date.parse(date) > now) return null;
  const [year, month, day] = date.split('-').map(Number);
  if (MONTHLY_FRED_KEYS.includes(key)) {
    const end = new Date(Date.UTC(year, month, 0));
    if (day !== 1 && day !== end.getUTCDate()) return null;
    return end.getTime() <= now ? end.toISOString().slice(0, 10) : null;
  }
  if (!QUARTERLY_FRED_KEYS.includes(key)) return date;
  // FRED's standard quarterly series use the quarter's first calendar day.
  // Never shift arbitrary or invalid dates forward to manufacture freshness.
  if (day !== 1 || ![1, 4, 7, 10].includes(month)) return null;
  const periodEnd = new Date(Date.UTC(year, month + 2, 0));
  // A quarter that has not ended cannot supply a completed official observation.
  if (periodEnd.getTime() > now) return null;
  return periodEnd.toISOString().slice(0, 10);
}

export function observationAgeDays(key, date, now = Date.now()) {
  // Unlike completed-period M2/CPI/output, the CFSEC survey is released
  // during its reference month (e.g. Dec 2026 on Dec 22 at FRED). For a
  // validated stored survey observation, use its month label as the
  // conservative age anchor; do not require the calendar month to finish or
  // invent a release timestamp. Still reject future or invalid date labels.
  if (key === 'manufacturingSurvey') {
    if (!validDate(date, now)) return null;
    const [year,month,day] = date.split('-').map(Number);
    if (day !== 1 && day !== new Date(Date.UTC(year,month,0)).getUTCDate()) return null;
    return (now-Date.parse(date))/86_400_000;
  }
  const periodEnd = referencePeriodEnd(key, date, now);
  return periodEnd === null ? null : Math.max(0, (now - Date.parse(periodEnd)) / 86_400_000);
}

export function seriesFreshForKey(points, key, maxAgeDays, now = Date.now()) {
  const last = normalizeSeries(points, now).at(-1);
  const days = last && observationAgeDays(key, last.date, now);
  return days != null && days <= maxAgeDays;
}
