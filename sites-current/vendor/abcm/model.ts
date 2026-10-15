// Adapted from ABCM master 30476a06626f7b55cde7163d774ce6d25d42a988. MIT; see LICENSE.
import {seriesFresh, normalizeSeries} from "./series-quality.mjs";
import {eligibleScores, quarterlyDebtInBillions} from "./observation-integrity.mjs";
import {MAX_OBSERVATION_AGE_DAYS, type FredSeriesKey} from "./source-policy";
const CONTEXT_MODEL_VERSION="abcm-six-force-2";
type Point = { date: string; value: number };
type CorrelationEvidence = {
  observations: number;
  startMonth: string | null;
  endMonth: string | null;
};
type CorrelationReading = CorrelationEvidence & { value: number | null };
type RatioEvidence = {
  status: "available" | "stale" | "insufficient";
  observationMonth: string | null;
  numerator: number | null;
  denominator: number | null;
  numeratorObservations: number;
  denominatorObservations: number;
};
type RatioReading = RatioEvidence & { value: number | null };
type SeriesSource = "api" | "csv" | "dbnomics" | "bls" | "cboe" | "worldbank" | "coinbase" | "fred-derived";
type SeriesResult = { points: Point[]; error: string | null; source?: SeriesSource };
type EngineReadiness = {
  liquidity: boolean;
  credit: boolean;
  realEconomy: boolean;
  inflation: boolean;
  fiscal: boolean;
};
type SignalReadiness = {
  money: boolean;
  monetaryStance: boolean;
  creditRisk: boolean;
  termStructure: boolean;
  production: boolean;
  labour: boolean;
  consumerPrices: boolean;
  resourcesFx: boolean;
  debtBurden: boolean;
  fiscalImpulse: boolean;
};
type SixForceKey = "treasury" | "debt" | "oil" | "manufacturing" | "dollar" | "bitcoin";
type SixForceReading = {
  state: string;
  value: number | null;
  change: number | null;
  secondaryValue: number | null;
  observedAt: string | null;
  sourceKey: string;
  available: boolean;
};
type SixForceContext = {
  modelVersion: string;
  status: "complete" | "partial" | "withheld";
  available: number;
  total: 6;
  synthesis: string;
  activePatterns: string[];
  divergences: string[];
  forces: Record<SixForceKey, SixForceReading>;
};

function latest(points: Point[]) {
  return points.at(-1) ?? null;
}

function normalizePoints(points: Point[]) { return normalizeSeries(points); }

function valueBefore(points: Point[], days: number) {
  const end = latest(points);
  if (!end) return null;
  const cutoff = new Date(end.date).getTime() - days * 86_400_000;
  let candidate: Point | null = null;
  for (const point of points) {
    if (new Date(point.date).getTime() <= cutoff) candidate = point;
    else break;
  }
  return candidate;
}

function change(points: Point[], days: number) {
  const end = latest(points);
  const start = valueBefore(points, days);
  if (!end || !start || start.value === 0) return null;
  return ((end.value / start.value) - 1) * 100;
}

function delta(points: Point[], days: number) {
  const end = latest(points);
  const start = valueBefore(points, days);
  return end && start ? end.value - start.value : null;
}

const MIN_CORRELATION_OBSERVATIONS = 24;
const MAX_CORRELATION_OBSERVATIONS = 60;

function monthlyLevels(points: Point[]) {
  const months = new Map<string, number>();
  for (const point of points) {
    const month = point.date.match(/^(\d{4}-\d{2})/)?.[1];
    if (month && Number.isFinite(point.value)) months.set(month, point.value);
  }
  return months;
}

function isConsecutiveMonth(previous: string, current: string) {
  const [previousYear, previousMonth] = previous.split("-").map(Number);
  const [currentYear, currentMonth] = current.split("-").map(Number);
  return currentYear * 12 + currentMonth === previousYear * 12 + previousMonth + 1;
}

function correlation(a: Point[], b: Point[]): CorrelationReading {
  const aLevels = monthlyLevels(a);
  const bLevels = monthlyLevels(b);
  const commonMonths = [...aLevels.keys()]
    .filter((month) => bLevels.has(month))
    .sort();
  const allPairs: Array<{ a: number; b: number; startMonth: string; endMonth: string }> = [];
  for (let index = 1; index < commonMonths.length; index++) {
    const startMonth = commonMonths[index - 1];
    const endMonth = commonMonths[index];
    if (!isConsecutiveMonth(startMonth, endMonth)) continue;
    const previousA = aLevels.get(startMonth)!;
    const previousB = bLevels.get(startMonth)!;
    if (previousA === 0 || previousB === 0) continue;
    const returnA = (aLevels.get(endMonth)! / previousA) - 1;
    const returnB = (bLevels.get(endMonth)! / previousB) - 1;
    if (Number.isFinite(returnA) && Number.isFinite(returnB)) {
      allPairs.push({ a: returnA, b: returnB, startMonth, endMonth });
    }
  }
  const pairs = allPairs.slice(-MAX_CORRELATION_OBSERVATIONS);
  const evidence: CorrelationEvidence = {
    observations: pairs.length,
    startMonth: pairs[0]?.startMonth ?? null,
    endMonth: pairs.at(-1)?.endMonth ?? null,
  };
  if (pairs.length < MIN_CORRELATION_OBSERVATIONS) return { value: null, ...evidence };
  const meanA = pairs.reduce((sum, pair) => sum + pair.a, 0) / pairs.length;
  const meanB = pairs.reduce((sum, pair) => sum + pair.b, 0) / pairs.length;
  const numerator = pairs.reduce((sum, pair) => sum + (pair.a - meanA) * (pair.b - meanB), 0);
  const denominator = Math.sqrt(
    pairs.reduce((sum, pair) => sum + (pair.a - meanA) ** 2, 0) *
    pairs.reduce((sum, pair) => sum + (pair.b - meanB) ** 2, 0),
  );
  return { value: denominator ? numerator / denominator : null, ...evidence };
}

function buildCorrelations(series: Record<string, Point[]>) {
  const readings = {
    m2_sp500: correlation(series.m2 ?? [], series.sp500 ?? []),
    dollar_gold: correlation(series.dollar ?? [], series.gold ?? []),
    oil_cpi: correlation(series.oil ?? [], series.cpi ?? []),
    bitcoin_m2: correlation(series.bitcoin ?? [], series.m2 ?? []),
    bitcoin_gold: correlation(series.bitcoin ?? [], series.gold ?? []),
    sp500_gold: correlation(series.sp500 ?? [], series.gold ?? []),
  };
  return {
    correlations: Object.fromEntries(Object.entries(readings).map(([key, reading]) => [key, reading.value])),
    correlationEvidence: Object.fromEntries(Object.entries(readings).map(([key, reading]) => [key, {
      observations: reading.observations,
      startMonth: reading.startMonth,
      endMonth: reading.endMonth,
    }])),
  };
}

function monthlyAverages(points: Point[]) {
  const buckets = new Map<string, { sum: number; count: number }>();
  for (const point of points) {
    const month = point.date.match(/^(\d{4}-\d{2})/)?.[1];
    if (!month || !Number.isFinite(point.value)) continue;
    const current = buckets.get(month) ?? { sum: 0, count: 0 };
    current.sum += point.value;
    current.count += 1;
    buckets.set(month, current);
  }
  return new Map([...buckets.entries()].map(([month, bucket]) => [month, {
    value: bucket.sum / bucket.count,
    observations: bucket.count,
  }]));
}

function monthAgeDays(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const endOfMonth = Date.UTC(year, monthNumber, 0, 23, 59, 59);
  return Math.max(0, (Date.now() - endOfMonth) / 86_400_000);
}

function pairedMonthlyRatio(numeratorPoints: Point[], denominatorPoints: Point[], maximumAgeDays: number): RatioReading {
  const numeratorLevels = monthlyAverages(numeratorPoints);
  const denominatorLevels = monthlyAverages(denominatorPoints);
  const observationMonth = [...numeratorLevels.keys()]
    .filter((month) => denominatorLevels.has(month))
    .sort()
    .at(-1) ?? null;
  if (!observationMonth) {
    return { value: null, status: "insufficient", observationMonth: null, numerator: null, denominator: null, numeratorObservations: 0, denominatorObservations: 0 };
  }
  const numerator = numeratorLevels.get(observationMonth)!;
  const denominator = denominatorLevels.get(observationMonth)!;
  const status = monthAgeDays(observationMonth) <= maximumAgeDays ? "available" : "stale";
  const value = status === "available" && denominator.value !== 0 ? numerator.value / denominator.value : null;
  return {
    value,
    status: denominator.value === 0 ? "insufficient" : status,
    observationMonth,
    numerator: numerator.value,
    denominator: denominator.value,
    numeratorObservations: numerator.observations,
    denominatorObservations: denominator.observations,
  };
}

function alignedRealRate(fedFunds: Point[], cpi: Point[]): RatioReading {
  const fedFundsLevels = monthlyAverages(fedFunds);
  const cpiLevels = monthlyAverages(cpi);
  const observationMonth = [...fedFundsLevels.keys()]
    .filter((month) => {
      const [year, monthNumber] = month.split("-").map(Number);
      const previousYearMonth = `${year - 1}-${String(monthNumber).padStart(2, "0")}`;
      return cpiLevels.has(month) && cpiLevels.has(previousYearMonth);
    })
    .sort()
    .at(-1) ?? null;
  if (!observationMonth) {
    return { value: null, status: "insufficient", observationMonth: null, numerator: null, denominator: null, numeratorObservations: 0, denominatorObservations: 0 };
  }
  const [year, monthNumber] = observationMonth.split("-").map(Number);
  const previousYearMonth = `${year - 1}-${String(monthNumber).padStart(2, "0")}`;
  const nominalRate = fedFundsLevels.get(observationMonth)!;
  const currentCpi = cpiLevels.get(observationMonth)!;
  const previousCpi = cpiLevels.get(previousYearMonth)!;
  const inflationRate = previousCpi.value === 0 ? null : ((currentCpi.value / previousCpi.value) - 1) * 100;
  const status = monthAgeDays(observationMonth) <= 75 ? "available" : "stale";
  return {
    value: status === "available" && inflationRate != null ? nominalRate.value - inflationRate : null,
    status: inflationRate == null ? "insufficient" : status,
    observationMonth,
    numerator: nominalRate.value,
    denominator: inflationRate,
    numeratorObservations: nominalRate.observations,
    denominatorObservations: currentCpi.observations,
  };
}

function buildRatioModel(series: Record<string, Point[]>) {
  const readings = {
    bitcoinGoldOunces: pairedMonthlyRatio(series.bitcoin ?? [], series.gold ?? [], 75),
    sp500Gold: pairedMonthlyRatio(series.sp500 ?? [], series.gold ?? [], 75),
    debtToM2: pairedMonthlyRatio(seriesFresh(series.treasuryDebt ?? [], 14) ? series.treasuryDebt : quarterlyDebtInBillions(series.federalDebt ?? []), series.m2 ?? [], 160),
    realRate: alignedRealRate(series.fedFunds ?? [], series.cpi ?? []),
  };
  const debtSourceFresh = seriesFresh(seriesFresh(series.treasuryDebt ?? [], 14) ? series.treasuryDebt : series.federalDebt ?? [], seriesFresh(series.treasuryDebt ?? [], 14) ? 14 : 160);
  if (!debtSourceFresh && readings.debtToM2.status === "available") readings.debtToM2 = {...readings.debtToM2, value:null, status:"stale"};
  return {
    ratios: Object.fromEntries(Object.entries(readings).map(([key, reading]) => [key, reading.value])),
    ratioEvidence: Object.fromEntries(Object.entries(readings).map(([key, reading]) => [key, {
      status: reading.status,
      observationMonth: reading.observationMonth,
      numerator: reading.numerator,
      denominator: reading.denominator,
      numeratorObservations: reading.numeratorObservations,
      denominatorObservations: reading.denominatorObservations,
    }])),
  };
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function n(value: number | null | undefined, fallback = 0) {
  return Number.isFinite(value) ? Number(value) : fallback;
}

function buildSixForceContext(series: Record<string, Point[]>, debtSeries: Point[], bitcoinPrice: number | null): SixForceContext {
  const treasury10y = latest(series.treasury10y ?? []);
  const treasuryCurve = latest(series.yieldCurve ?? []);
  const treasuryChange = delta(series.treasury10y ?? [], 90);
  const debtGrowth = change(debtSeries, 365);
  const oilMomentum = change(series.oil ?? [], 90);
  const manufacturing = latest(series.manufacturingSurvey ?? []);
  const dollarMomentum = change(series.dollar ?? [], 90);
  const bitcoinSeries = series.bitcoin ?? [];
  const bitcoinMomentum = change(bitcoinSeries, 90);
  const bitcoinLatest = latest(bitcoinSeries)?.value ?? bitcoinPrice;

  const force = (
    state: string,
    value: number | null | undefined,
    changeValue: number | null | undefined,
    secondaryValue: number | null | undefined,
    observedAt: string | null,
    sourceKey: string,
    required: Array<number | null | undefined>,
  ): SixForceReading => ({
    state,
    value: Number.isFinite(value) ? Number(value) : null,
    change: Number.isFinite(changeValue) ? Number(changeValue) : null,
    secondaryValue: Number.isFinite(secondaryValue) ? Number(secondaryValue) : null,
    observedAt,
    sourceKey,
    available: required.every(Number.isFinite),
  });

  const forces: Record<SixForceKey, SixForceReading> = {
    treasury: force(
      !Number.isFinite(treasuryChange) ? "limited-history" : n(treasuryChange) > 0.25 ? "yields-rising" : n(treasuryChange) < -0.25 ? "yields-falling" : "yields-range-bound",
      treasury10y?.value,
      treasuryChange,
      treasuryCurve?.value,
      treasury10y?.date ?? treasuryCurve?.date ?? null,
      "treasury10y",
      [treasury10y?.value, treasuryCurve?.value],
    ),
    debt: force(
      !Number.isFinite(debtGrowth) ? "unavailable" : n(debtGrowth) > 5 ? "debt-accelerating" : n(debtGrowth) < 2 ? "debt-decelerating" : "debt-steady-growth",
      latest(debtSeries)?.value,
      debtGrowth,
      null,
      latest(debtSeries)?.date ?? null,
      seriesFresh(series.treasuryDebt ?? [], 14) ? "treasuryDebt" : "federalDebt",
      [latest(debtSeries)?.value, debtGrowth],
    ),
    oil: force(
      !Number.isFinite(oilMomentum) ? "unavailable" : n(oilMomentum) > 5 ? "oil-rising" : n(oilMomentum) < -5 ? "oil-falling" : "oil-range-bound",
      latest(series.oil ?? [])?.value,
      oilMomentum,
      null,
      latest(series.oil ?? [])?.date ?? null,
      "oil",
      [latest(series.oil ?? [])?.value, oilMomentum],
    ),
    manufacturing: force(
      !manufacturing ? "unavailable" : manufacturing.value > 10 ? "above-trend" : manufacturing.value < -10 ? "below-trend" : "near-trend",
      manufacturing?.value,
      delta(series.manufacturingSurvey ?? [], 31),
      null,
      manufacturing?.date ?? null,
      "manufacturingSurvey",
      [manufacturing?.value],
    ),
    dollar: force(
      !Number.isFinite(dollarMomentum) ? "unavailable" : n(dollarMomentum) > 2 ? "dollar-strengthening" : n(dollarMomentum) < -2 ? "dollar-weakening" : "dollar-range-bound",
      latest(series.dollar ?? [])?.value,
      dollarMomentum,
      null,
      latest(series.dollar ?? [])?.date ?? null,
      "dollar",
      [latest(series.dollar ?? [])?.value, dollarMomentum],
    ),
    bitcoin: force(
      !Number.isFinite(bitcoinMomentum) ? "limited-history" : n(bitcoinMomentum) > 5 ? "bitcoin-rising" : n(bitcoinMomentum) < -5 ? "bitcoin-falling" : "bitcoin-range-bound",
      bitcoinLatest,
      bitcoinMomentum,
      null,
      latest(bitcoinSeries)?.date ?? null,
      "bitcoin",
      [bitcoinLatest, bitcoinMomentum],
    ),
  };

  // Context retains old observations, but they cannot confirm a current pattern.
  for (const reading of Object.values(forces)) {
    const maxAge = MAX_OBSERVATION_AGE_DAYS[reading.sourceKey as FredSeriesKey] ?? 14;
    const age = reading.observedAt ? (Date.now()-Date.parse(reading.observedAt))/86_400_000 : Infinity;
    if (reading.available && age > maxAge) { reading.available = false; reading.state = "stale"; }
  }
  const activePatterns: string[] = [];
  if (forces.oil.available && forces.manufacturing.available && n(oilMomentum) > 5 && manufacturing && manufacturing.value < -10) activePatterns.push("energy-pressure-below-trend-manufacturing");
  if (forces.treasury.available && forces.debt.available && n(treasuryChange) > 0.25 && n(debtGrowth) > 5) activePatterns.push("rising-yields-with-fiscal-refinancing-pressure");
  if (forces.dollar.available && forces.bitcoin.available && n(dollarMomentum) > 2 && n(bitcoinMomentum) < -5) activePatterns.push("dollar-liquidity-tightening");
  if (forces.dollar.available && forces.bitcoin.available && n(dollarMomentum) < -2 && n(bitcoinMomentum) > 5) activePatterns.push("monetary-repricing");

  const divergences: string[] = [];
  if (forces.dollar.available && forces.bitcoin.available && n(dollarMomentum) > 2 && n(bitcoinMomentum) > 5) divergences.push("stronger-dollar-and-rising-bitcoin");
  if (forces.dollar.available && forces.bitcoin.available && n(dollarMomentum) < -2 && n(bitcoinMomentum) < -5) divergences.push("weaker-dollar-and-falling-bitcoin");
  if (forces.treasury.available && forces.bitcoin.available && n(treasuryChange) > 0.25 && n(bitcoinMomentum) > 5) divergences.push("rising-yields-and-rising-bitcoin");
  if (forces.manufacturing.available && forces.oil.available && manufacturing && manufacturing.value < -10 && n(oilMomentum) < -5) divergences.push("below-trend-manufacturing-and-falling-energy");

  const available = Object.values(forces).filter((reading) => reading.available).length;
  const status = available === 6 ? "complete" : available >= 4 ? "partial" : "withheld";
  const synthesis = status === "withheld"
    ? "insufficient-evidence"
    : activePatterns.length > 1
      ? "compound-pressure"
      : activePatterns[0] ?? (divergences.length ? "cross-market-divergence" : "mixed-signals");
  return { modelVersion: CONTEXT_MODEL_VERSION, status, available, total: 6, synthesis, activePatterns, divergences, forces };
}


export function referenceModel(series: Record<string, Point[]>, treasuryDebt: Point[] = [], bitcoinHistory: Point[] = [], bitcoinPrice: number | null = null) {
const results={gold:{source:"worldbank"}};
  const modelSeries = Object.fromEntries(Object.entries(series).map(([key, points]) => [key,
    seriesFresh(points, key === "gold" && results.gold.source === "worldbank" ? 75 : MAX_OBSERVATION_AGE_DAYS[key as FredSeriesKey] ?? 14) ? points : [],
  ])) as Record<string, Point[]>;
  const m2Growth = change(modelSeries.m2, 365);
  const rateChange = delta(modelSeries.fedFunds, 365);
  const cpiGrowth = change(modelSeries.cpi, 365);
  const oilMomentum = change(modelSeries.oil, 90);
  const dollarMomentum = change(modelSeries.dollar, 90);
  const industrialGrowth = change(modelSeries.industrialProduction, 365);
  const unemploymentChange = delta(modelSeries.unemployment, 365);
  const capacityChange = delta(modelSeries.capacityUtilization, 365);
  const debtSeries = seriesFresh(treasuryDebt, 14) ? treasuryDebt : modelSeries.federalDebt.map(point => ({...point,value:point.value/1000}));
  const debtGrowth = change(debtSeries, 365);
  const debtToGdp = latest(modelSeries.debtToGdp)?.value ?? null;
  const realRate = alignedRealRate(modelSeries.fedFunds, modelSeries.cpi).value;
  const engineReady: EngineReadiness = {
    liquidity: [m2Growth, rateChange, realRate].every(Number.isFinite),
    credit: [latest(modelSeries.creditSpread)?.value, latest(modelSeries.yieldCurve)?.value, latest(modelSeries.vix)?.value].every(Number.isFinite),
    realEconomy: [industrialGrowth, unemploymentChange, capacityChange].every(Number.isFinite),
    inflation: [cpiGrowth, oilMomentum, dollarMomentum].every(Number.isFinite),
    fiscal: [debtToGdp, debtGrowth].every(Number.isFinite),
  };
  const signalReady: SignalReadiness = {
    money: Number.isFinite(m2Growth),
    monetaryStance: [rateChange, realRate].every(Number.isFinite),
    creditRisk: [latest(modelSeries.creditSpread)?.value, latest(modelSeries.vix)?.value].every(Number.isFinite),
    termStructure: Number.isFinite(latest(modelSeries.yieldCurve)?.value),
    production: [industrialGrowth, capacityChange].every(Number.isFinite),
    labour: Number.isFinite(unemploymentChange),
    consumerPrices: Number.isFinite(cpiGrowth),
    resourcesFx: [oilMomentum, dollarMomentum].every(Number.isFinite),
    debtBurden: Number.isFinite(debtToGdp),
    fiscalImpulse: Number.isFinite(debtGrowth),
  };
  const modelInputs = [
    m2Growth, rateChange, realRate, latest(modelSeries.creditSpread)?.value,
    latest(modelSeries.yieldCurve)?.value, latest(modelSeries.vix)?.value,
    industrialGrowth, unemploymentChange, capacityChange, cpiGrowth,
    oilMomentum, dollarMomentum, debtToGdp, debtGrowth,
  ];
  const modelInputsAvailable = modelInputs.filter(Number.isFinite).length;
  const modelInputsTotal = modelInputs.length;
  const modelReady = Object.values(signalReady).every(Boolean);

  const signalScores = {
    money: clamp(50 + n(m2Growth) * 6),
    monetaryStance: clamp(45 - n(rateChange) * 8 - n(realRate) * 3),
    creditRisk: clamp(15 + n(latest(modelSeries.creditSpread)?.value) * 17 + n(latest(modelSeries.vix)?.value) * 0.9),
    termStructure: clamp(35 + Math.max(0, -n(latest(modelSeries.yieldCurve)?.value)) * 35),
    production: clamp(45 - n(industrialGrowth) * 6 - n(capacityChange) * 5),
    labour: clamp(35 + n(unemploymentChange) * 25),
    consumerPrices: clamp(25 + n(cpiGrowth) * 12),
    resourcesFx: clamp(40 + n(oilMomentum) * 0.55 - n(dollarMomentum) * 0.65),
    debtBurden: clamp(35 + Math.max(0, n(debtToGdp) - 80) * 0.75),
    fiscalImpulse: clamp(35 + n(debtGrowth) * 3),
  };
  const liquidityScore = clamp((signalScores.money * 0.14 + signalScores.monetaryStance * 0.13) / 0.27);
  const creditScore = clamp((signalScores.creditRisk * 0.13 + signalScores.termStructure * 0.10) / 0.23);
  const realEconomyScore = clamp((signalScores.production * 0.12 + signalScores.labour * 0.08) / 0.20);
  const inflationScore = clamp((signalScores.consumerPrices * 0.09 + signalScores.resourcesFx * 0.06) / 0.15);
  const fiscalScore = clamp((signalScores.debtBurden * 0.09 + signalScores.fiscalImpulse * 0.06) / 0.15);
  const weightedEngines = [
    { key: "money" as const, score: signalScores.money, weight: 0.14 },
    { key: "monetaryStance" as const, score: signalScores.monetaryStance, weight: 0.13 },
    { key: "creditRisk" as const, score: signalScores.creditRisk, weight: 0.13 },
    { key: "termStructure" as const, score: signalScores.termStructure, weight: 0.10 },
    { key: "production" as const, score: signalScores.production, weight: 0.12 },
    { key: "labour" as const, score: signalScores.labour, weight: 0.08 },
    { key: "consumerPrices" as const, score: signalScores.consumerPrices, weight: 0.09 },
    { key: "resourcesFx" as const, score: signalScores.resourcesFx, weight: 0.06 },
    { key: "debtBurden" as const, score: signalScores.debtBurden, weight: 0.09 },
    { key: "fiscalImpulse" as const, score: signalScores.fiscalImpulse, weight: 0.06 },
  ].filter((engine) => signalReady[engine.key]);
  const availableWeight = weightedEngines.reduce((sum, engine) => sum + engine.weight, 0);
  const composite = availableWeight >= 0.70
    ? clamp(weightedEngines.reduce((sum, engine) => sum + engine.score * engine.weight, 0) / availableWeight)
    : 0;
  const modelStatus = modelReady ? "complete" : availableWeight >= 0.70 ? "provisional" : "withheld";

  let regime = "mixed-transition";
  if (engineReady.liquidity && engineReady.credit && liquidityScore >= 62 && creditScore < 55) regime = "liquidity-led-expansion";
  else if (engineReady.liquidity && !engineReady.credit && liquidityScore >= 62) regime = "liquidity-led-credit-pending";
  if (engineReady.credit && engineReady.realEconomy && creditScore >= 65 && realEconomyScore >= 58) regime = "credit-contraction";
  if (engineReady.inflation && engineReady.realEconomy && inflationScore >= 68 && realEconomyScore >= 55) regime = "stagflation-risk";
  if (engineReady.liquidity && engineReady.realEconomy && liquidityScore < 42 && realEconomyScore < 45) regime = "disinflationary-reset";

  const correlationModel = buildCorrelations({ ...series, bitcoin: bitcoinHistory });

  const ratioModel = buildRatioModel({ ...series, bitcoin: bitcoinHistory });
  const sixForceContext = buildSixForceContext({ ...series, bitcoin: bitcoinHistory }, debtSeries, bitcoinPrice);


return {modelStatus, modelInputsAvailable, modelInputsTotal,modelReady,engineReady,signalReady,availableWeight,regime,scores:eligibleScores({liquidity:liquidityScore,credit:creditScore,realEconomy:realEconomyScore,inflation:inflationScore,fiscal:fiscalScore,...signalScores,composite},{signalReady,engineReady,modelStatus}),signals:Object.entries(signalScores).map(([key,value])=>({key,value:signalReady[key as keyof SignalReadiness]?value:null})),...correlationModel,...ratioModel,sixForce:sixForceContext};
}
export {buildCorrelations,buildRatioModel,alignedRealRate,pairedMonthlyRatio,change,delta};
