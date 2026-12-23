import { WEIGHTS } from './registry';

type Signal = keyof typeof WEIGHTS;
type Point = {date:string; value:number};
const signals = Object.keys(WEIGHTS) as Signal[];
export const MIN_INDEX_UNITS = 70;
export const weightUnits = (weight:number) => Math.round(weight * 100);

// Inputs are bounded integer scores and whole percentage-point weights.
// Keep them as integers until the final division, including at a half point.
export const roundedRatio = (sum:number, units:number) =>
  Math.floor((2 * sum + units) / (2 * units));

export function weightedIndex(rows:readonly {weight:number; score:number|null}[]) {
  let numerator = 0, units = 0;
  for (const {score,weight} of rows) {
    if (score === null) continue;
    const w = weightUnits(weight);
    numerator += w * score;
    units += w;
  }
  return {
    units, numerator, availableWeight:units / 100,
    total:units ? numerator / units : 0,
    score:units >= MIN_INDEX_UNITS ? roundedRatio(numerator, units) : null,
  };
}

// A smaller increase in prices requires two consecutive, directly comparable
// YoY rates. A missing month, unchanged inflation or deflation does not qualify.
export function hasDisinflation(cpi:readonly Point[]) {
  const end = cpi.at(-1);
  if (!end) return false;
  const [year, month] = end.date.split('-').map(Number);
  const periods = new Map(cpi.map(p => [p.date.slice(0,7), p.value]));
  const price = (offset:number) => periods.get(new Date(Date.UTC(year,month-1-offset,1)).toISOString().slice(0,7));
  const [current, previous, currentBase, previousBase] = [0,1,12,13].map(price);
  if (!current || !previous || !currentBase || !previousBase ||
      ![current, previous, currentBase, previousBase].every(v => Number.isFinite(v) && v > 0)) return false;
  return current > currentBase && current / currentBase < previous / previousBase;
}

export function aggregateSignals(scores:Record<Signal,number>, ready:Record<Signal,boolean>) {
  const pair = (a:Signal, b:Signal) => {
    const wa = weightUnits(WEIGHTS[a]), wb = weightUnits(WEIGHTS[b]);
    return roundedRatio(wa * scores[a] + wb * scores[b], wa + wb);
  };
  const index = weightedIndex(signals.map(k => ({weight:WEIGHTS[k],score:ready[k] ? scores[k] : null})));
  return {
    liquidityScore:pair('money','monetaryStance'),
    creditScore:pair('creditRisk','termStructure'),
    realEconomyScore:pair('production','labour'),
    inflationScore:pair('consumerPrices','resourcesFx'),
    fiscalScore:pair('debtBurden','fiscalImpulse'),
    availableWeight:index.availableWeight,
    composite:index.score,
  };
}

// A missing component is legitimate when the stored readiness map excludes it.
// Parent-only snapshots and inconsistent availability must still be withheld.
export function hasSignalScores(scores: Record<string, unknown>, ready?: Partial<Record<Signal, boolean>>) {
  return signals.every(key => {
    if (ready?.[key] === false) return scores[key] === null;
    return ready?.[key] === true && Number.isFinite(scores[key]);
  });
}
