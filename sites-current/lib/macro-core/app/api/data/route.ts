import {researchReadOnly,researchFreshness,readResearchScope,unavailableScope,type ResearchScope} from "@/lib/research-surface";
import {currentEditionCheckState,hasExactEditionProofReadback,type EditionProofReadback} from '@/lib/durable-refresh-proof';
import {readVerifiedEditionCheck,type EditionCheck} from '@/lib/public-reliability';
import {hasSignalScores} from '../../../../economics/index-math';
import {annualBase} from '../../../../economics/annual-base';
import {saveBitcoinReference} from '@/lib/bitcoin-reference';
import {collectReference} from "../../data/coinlore";
import {annualBitcoinFlow, bitcoinHeight} from "@/lib/bitcoin-issuance";
import { aggregateSignals, hasDisinflation } from "@/lib/economics/index-math";
import {env} from "cloudflare:workers";
import { claimRefresh, completedDaily, latestAttemptVerified, finishRefresh, readRefreshEvidence } from "../../../db/refresh";
import { editionContent } from "@/lib/macro-core/lib/edition-content.mjs";
import { madridRefreshWindow, nextMadridRefreshWindow } from "@/lib/macro-core/lib/daily-refresh.mjs";
import { parseFredDownload } from "@/lib/macro-core/lib/fred-download.mjs";
import { snapshotHealth } from "../../data/snapshot-health";
import { treasuryDebtPoints, retainHistory, eligibleScores, quarterlyDebtInBillions, retainedSeriesIsNewer } from "@/lib/macro-core/lib/observation-integrity.mjs";
import { finiteObservation, normalizeSeries, parseCboeCsv, alignedDifference, compareSeries, canSelectComparedFallback, seriesFresh } from "@/lib/macro-core/lib/series-quality.mjs";
import { observationAgeDays, seriesFreshForKey } from "@/lib/macro-core/lib/observation-freshness.mjs";
import { SOURCE_POLICY_VERSION } from "@/lib/macro-core/lib/snapshot-policy.mjs";
import { hasUsableIndex, improvesRecovery, isRecoveryWindow } from "@/lib/macro-core/lib/recovery-policy.mjs";
import { refreshFailure, unavailableRefreshCode } from "@/lib/macro-core/lib/refresh-diagnostics.mjs";
import { getRuntimeBindings, readLatestMacroSnapshot, readSnapshotWithOrigin, recordMacroSnapshot } from "../../../db/runtime";
import { readWorldBankGold } from "../../data/world-bank-gold";
import {
  FRED_SERIES,
  MAX_OBSERVATION_AGE_DAYS,
  sourcePolicy,
  type FredSeriesKey,
} from "../../data/source-registry";
import { loadBitcoinSpot } from "../../data/bitcoin-spot";
import { collectBitcoinHistory } from "../../data/bitcoin-history";
import { fetchUpstream, getUpstreamHealth } from "../../data/upstream";
import { readFredHistory } from "../../data/fred-rest";
import { readEiaWti } from "../../data/eia-wti";
import { APP_VERSION, CONTEXT_MODEL_VERSION, DATA_SCHEMA_VERSION, ENGINE_VERSION, SITE_RELEASE } from "../../version";

export const dynamic = "force-dynamic";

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
type SeriesSource = "api" | "csv" | "dbnomics" | "bls" | "cboe" | "worldbank" | "coinbase" | "fred-derived" | "eia";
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

const FRED: Record<FredSeriesKey, string> = FRED_SERIES;


async function fredSeries(series: string): Promise<SeriesResult> {
  if (series === "GOLDAMGBD228NLBM") return { points: [], error: "Former FRED gold series retired; use World Bank monthly gold" };
  const fredApiKey = getRuntimeBindings()?.FRED_API_KEY;
  if (fredApiKey) {
    const result = await readFredHistory(series, fredApiKey);
    if (result.points.length) return { ...result, source: "api" };
    console.warn(`[upstream:FRED_API] ${series} ${result.error}`);
  }
  try {
    const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${series}&cosd=2015-01-01`;
    const response = await fetchUpstream(url, {
      headers: { Accept: "text/csv" },
    }, sourcePolicy("fred-csv"));
    if (!response.ok) {
      await response.body?.cancel();
      console.warn(`[upstream:FRED_CSV] ${series} HTTP ${response.status}`);
      return { points: [], error: `HTTP ${response.status}` };
    }
    const points = parseFredDownload(await response.arrayBuffer())[series] ?? [];
    return { points, error: points.length ? null : "empty series", source: "csv" };
  } catch (error) {
    console.warn(`[upstream:FRED_CSV] ${series} ${error instanceof Error ? error.message : "request failed"}`);
    return { points: [], error: error instanceof Error ? error.message : "fetch failed" };
  }
}

async function fredBatch(): Promise<Record<string, SeriesResult>> {
  try {
    const url = new URL("https://fred.stlouisfed.org/graph/fredgraph.csv");
    url.searchParams.set("id", Object.values(FRED).filter((id) => id !== "GOLDAMGBD228NLBM").join(","));
    url.searchParams.set("cosd", "2015-01-01");
    const response = await fetchUpstream(url, {
      headers: { Accept: "text/csv" },
    }, sourcePolicy("fred-csv"));
    if (!response.ok) {
      await response.body?.cancel();
      console.warn(`[upstream:FRED_CSV_BATCH] HTTP ${response.status}`);
      return Object.fromEntries(Object.keys(FRED).map((key) => [key, { points: [], error: `HTTP ${response.status}` }]));
    }
    const byId = parseFredDownload(await response.arrayBuffer());
    return Object.fromEntries(Object.entries(FRED).map(([key, id]) => [
      key,
      { points: byId[id] ?? [], error: byId[id]?.length ? null : "empty series", source: "csv" },
    ]));
  } catch (error) {
    const message = error instanceof Error ? error.message : "fetch failed";
    console.warn(`[upstream:FRED_CSV_BATCH] ${message}`);
    return Object.fromEntries(Object.keys(FRED).map((key) => [key, { points: [], error: message }]));
  }
}

async function safeJson<T=unknown>(url: string, force: boolean, timeoutMs = 6000) {
  try {
    const response = await fetchUpstream(url, {
      headers: { Accept: "application/json" },
      ...(force ? {} : { cf: { cacheTtl: 30, cacheEverything: true } }),
    } as RequestInit, { id: new URL(url).hostname, timeoutMs, maxAttempts: 2 });
    if (response.ok) return await response.json() as T;
    await response.body?.cancel();
    const target = new URL(url);
    console.warn(`[upstream:${target.hostname}${target.pathname}] HTTP ${response.status}`);
  } catch (error) {
    const target = new URL(url);
    console.warn(`[upstream:${target.hostname}${target.pathname}] ${error instanceof Error ? error.message : "request failed"}`);
  }
  return null;
}

async function safeText(url: string, timeoutMs = 6000) {
  try {
    const response = await fetchUpstream(url, {
      headers: { Accept: "text/plain, text/csv, */*" },
    }, { id: new URL(url).hostname, timeoutMs, maxAttempts: 2 });
    if (response.ok) return await response.text();
    await response.body?.cancel();
    const target = new URL(url);
    console.warn(`[upstream:${target.hostname}${target.pathname}] HTTP ${response.status}`);
  } catch (error) {
    const target = new URL(url);
    console.warn(`[upstream:${target.hostname}${target.pathname}] ${error instanceof Error ? error.message : "request failed"}`);
  }
  return null;
}

async function runLimited<T>(jobs: Array<() => Promise<T>>, concurrency = 3): Promise<T[]> {
  const output = new Array<T>(jobs.length);
  let cursor = 0;
  async function worker() {
    while (cursor < jobs.length) {
      const index = cursor++;
      output[index] = await jobs[index]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, () => worker()));
  return output;
}

function normalizedDate(period: string) {
  if (/^\d{4}$/.test(period)) return `${period}-01-01`;
  if (/^\d{4}-\d{2}$/.test(period)) return `${period}-01`;
  const quarter = period.match(/^(\d{4})-Q([1-4])$/);
  if (quarter) return `${quarter[1]}-${String((Number(quarter[2]) - 1) * 3 + 1).padStart(2, "0")}-01`;
  return period.slice(0, 10);
}

async function dbnomicsSeries(provider: string, dataset: string, code: string): Promise<SeriesResult> {
  const url = `https://api.db.nomics.world/v22/series/${encodeURIComponent(provider)}/${encodeURIComponent(dataset)}/${encodeURIComponent(code)}?observations=1`;
  const payload = await safeJson<{series?:{docs?:unknown[]}}>(url, true, 12000);
  const document = payload?.series?.docs?.[0] as { period?: string[]; value?: Array<number | string | null> } | undefined;
  if (!document?.period || !document.value) return { points: [], error: "DBnomics unavailable" };
  const points = document.period.map((period, index) => ({
    date: normalizedDate(period),
    value: finiteObservation(document.value?.[index]),
  })).filter((point): point is Point => point.date >= "2015-01-01" && point.value != null);
  return { points, error: points.length ? null : "empty series", source: "dbnomics" };
}

function differenceSeries(left: Point[], right: Point[]) { return alignedDifference(left, right); }

async function blsMacro(): Promise<{ cpi: SeriesResult; unemployment: SeriesResult }> {
  try {
    const endYear = new Date().getUTCFullYear();
    const blsKey = getRuntimeBindings()?.BLS_API_KEY;
    const response = await fetchUpstream(`https://api.bls.gov/publicAPI/${blsKey ? "v2" : "v1"}/timeseries/data/`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        seriesid: ["CUSR0000SA0", "LNS14000000"],
        ...(blsKey ? { registrationkey: blsKey } : {}),
        startyear: String(endYear - 9),
        endyear: String(endYear),
      }),
    }, sourcePolicy("bls"));
    if (!response.ok) {
      await response.body?.cancel();
      console.warn(`[upstream:api.bls.gov/publicAPI/v2/timeseries/data] HTTP ${response.status}`);
      const error = { points: [], error: `HTTP ${response.status}` };
      return { cpi: error, unemployment: error };
    }
    const payload = await response.json() as {
      status?: string;
      Results?: { series?: Array<{ seriesID: string; data?: Array<{ year: string; period: string; value: string }> }> };
    };
    if (payload.status !== "REQUEST_SUCCEEDED") return { cpi: { points: [], error: "BLS application error" }, unemployment: { points: [], error: "BLS application error" } };
    const parse = (seriesId: string): SeriesResult => {
      const rows = payload.Results?.series?.find((item) => item.seriesID === seriesId)?.data ?? [];
      const points = rows.flatMap((item) => /^M(0[1-9]|1[0-2])$/.test(item.period)
        ? [{ date: `${item.year}-${item.period.slice(1)}-01`, value: finiteObservation(item.value) }]
        : []).filter((point): point is Point => point.value != null).sort((a, b) => a.date.localeCompare(b.date));
      return { points, error: points.length ? null : "empty series", source: "bls" };
    };
    return { cpi: parse("CUSR0000SA0"), unemployment: parse("LNS14000000") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "fetch failed";
    console.warn(`[upstream:api.bls.gov/publicAPI/v2/timeseries/data] ${message}`);
    const result = { points: [], error: message };
    return { cpi: result, unemployment: result };
  }
}

async function cboeSeries(code: "SPX" | "VIX"): Promise<SeriesResult> {
  for (const host of ["cdn-api.cboe.com", "cdn.cboe.com"]) {
    const text = await safeText(`https://${host}/api/global/us_indices/daily_prices/${code}_History.csv`, 12000);
    if (!text) continue;
    const points = parseCboeCsv(text, code);
    if (seriesFresh(points, 14)) return { points, error: null, source: "cboe" };
  }
  return { points: [], error: "Cboe missing, invalid or stale" };
}

async function baaComponents(): Promise<SeriesResult> {
  const [baa, treasury] = await Promise.all([fredSeries("DBAA"), fredSeries("DGS10")]);
  const points = differenceSeries(baa.points, treasury.points);
  return { points, error: points.length ? null : "Daily DBAA and DGS10 unavailable", source: "fred-derived" };
}

async function fillMacroFallbacks(results: Record<string, SeriesResult>) {
  const needs = (key: FredSeriesKey) => !seriesFreshForKey(results[key].points, key, MAX_OBSERVATION_AGE_DAYS[key]);
  const select = (key: FredSeriesKey, candidate: SeriesResult) => {
    // Keep verified historical observations even when their publication is late.
    // Freshness labels and modelSeries still exclude stale inputs from scoring.
    const points = normalizePoints(candidate.points);
    if (points.length && (!results[key].points.length || (points.at(-1)?.date ?? "") >= (results[key].points.at(-1)?.date ?? ""))) {
      results[key] = { ...candidate, points };
    }
  };
  // Only retry individual series after the keyless batch. The keyed path
  // has already tried each series and must not repeat a provider outage.
  if (!getRuntimeBindings()?.FRED_API_KEY) {
    await runLimited(Object.entries(FRED).filter(([key]) => key !== "gold" && needs(key as FredSeriesKey)).map(([key,id]) => async () => select(key as FredSeriesKey, await fredSeries(id))), 2);
  }
  const previous = await readLatestMacroSnapshot().catch(() => null);
  let blsCheckedAt = previous?.provenance?.blsCheckedAt as string | undefined;
  const blsRecentlyChecked = blsCheckedAt && Date.now() - Date.parse(blsCheckedAt) < 2 * 60 * 60_000;
  const jobs: Array<() => Promise<void>> = [];
  const add = (key: FredSeriesKey, provider: string, dataset: string, code: string) => {
    if (needs(key)) jobs.push(async () => select(key, await dbnomicsSeries(provider,dataset,code)));
  };
  add("m2","FED","H6_H6_M2","M2.M");
  add("fedFunds","FED","H15","RIFSPFF_N.M");
  add("treasury10y","FED","H15","RIFLGFCY10_N.B");
  add("treasury2y","FED","H15","RIFLGFCY02_N.B");
  add("dollar","FED","H10","JRXWTFB_N.B");
  add("industrialProduction","FED","G17_IP_MAJOR_INDUSTRY_GROUPS","IP.B50001.S");
  add("capacityUtilization","FED","G17_CAPUTL","CAPUTL.B50001.S");
  if (needs("oil")) jobs.push(async () => {
    const secret=getRuntimeBindings()?.EIA_API_KEY;
    if (secret) select("oil",await readEiaWti(secret));
    if (needs("oil")) select("oil",await dbnomicsSeries("EIA","PET","RWTC.D"));
  });
  if (needs("yieldCurve")) jobs.push(async () => {
    const [ten,two]=await Promise.all([dbnomicsSeries("FED","H15","RIFLGFCY10_N.B"),dbnomicsSeries("FED","H15","RIFLGFCY02_N.B")]);
    select("yieldCurve",{points:differenceSeries(ten.points,two.points),error:null,source:"dbnomics"});
  });
  if (needs("cpi") || needs("unemployment")) jobs.push(async () => {
    if (blsRecentlyChecked) {
      for (const key of ["cpi","unemployment"] as const) {
        const source = previous?.metrics?.freshness?.find((item: {key:string}) => item.key === key)?.source;
        if (needs(key) && source === "bls") select(key,{ points:previous?.metrics?.series?.[key] ?? [],error:null,source:"bls" });
      }
      return;
    }
    blsCheckedAt = new Date().toISOString();
    const labour=await blsMacro(); if(needs("cpi")) select("cpi",labour.cpi); if(needs("unemployment")) select("unemployment",labour.unemployment);
  });
  if (needs("gold")) jobs.push(async () => {
    const gold = await readWorldBankGold();
    if (gold.points.length) select("gold", gold);
    else if (!results.gold.points.length) results.gold = gold;
  });
  await runLimited(jobs,3);
  // Run these candidates even when primary data works: record independent comparisons before promotion.
  const [vixBackup, baaBackup, spxBackup] = await Promise.all([cboeSeries("VIX"), baaComponents(), cboeSeries("SPX")]);
  const checks = [
    { key:"vix", candidate:"Cboe official daily close", independence:"different delivery origin; same index producer", ...compareSeries(results.vix.points.length ? results.vix.points : previous?.metrics?.series?.vix ?? [],vixBackup.points) },
    { key:"creditSpread", candidate:"DBAA − DGS10 on identical dates", independence:"same FRED dependency; alternative component calculation", ...compareSeries(results.creditSpread.points.length ? results.creditSpread.points : previous?.metrics?.series?.creditSpread ?? [],baaBackup.points) },
    { key:"sp500", candidate:"Cboe SPX daily history", independence:"different delivery origin; same underlying index", ...compareSeries(results.sp500.points.length ? results.sp500.points : previous?.metrics?.series?.sp500 ?? [],spxBackup.points) },
  ];
  for (const [key,candidate,check] of [["vix",vixBackup,checks[0]],["creditSpread",baaBackup,checks[1]],["sp500",spxBackup,checks[2]]] as const) {
    // Revalidate a previously selected backup even when the primary is fresh
    // but lags that backup by a day. Otherwise retention below restores the
    // newer backup and incorrectly calls it unverified despite this live check.
    const previousSource = previous?.metrics?.freshness?.find((row: {key:string;source?:string}) => row.key === key)?.source;
    const previousDate = previous?.metrics?.series?.[key]?.at(-1)?.date;
    // Uncompared or insufficient overlaps are diagnostic evidence, not proof
    // of equivalence. Preserve any durable prior series through retention below.
    if (canSelectComparedFallback(check, needs(key), previousSource, previousDate, candidate.source)) select(key,candidate);
  }
  return { checks, blsCheckedAt };
}

function latest(points: Point[]) {
  return points.at(-1) ?? null;
}

function normalizePoints(points: Point[]) { return normalizeSeries(points); }

function freshnessStatus(key: FredSeriesKey, result: SeriesResult) {
  if (result.error === "live providers unavailable; last verified snapshot") return "last-known-good";
  const observation = latest(result.points);
  if (!observation) return "unavailable";
  const ageDays = observationAgeDays(key, observation.date);
  const maximumAgeDays = key === "gold" && result.source === "worldbank"
    ? 75
    : MAX_OBSERVATION_AGE_DAYS[key];
  return ageDays != null && ageDays <= maximumAgeDays ? "live" : "stale";
}

function valueBefore(points: Point[], days: number, daily=false) {
  const end = latest(points);
  if (!end) return null;
  if(days===365)return annualBase(points,daily);
  const cutoff = new Date(end.date).getTime() - days * 86_400_000;
  let candidate: Point | null = null;
  for (const point of points) {
    if (new Date(point.date).getTime() <= cutoff) candidate = point;
    else break;
  }
  return candidate;
}

function change(points: Point[], days: number, daily=false) {
  const end = latest(points);
  const start = valueBefore(points, days, daily);
  if (!end || !start || start.value === 0) return null;
  return ((end.value / start.value) - 1) * 100;
}

function delta(points: Point[], days: number, daily=false) {
  const end = latest(points);
  const start = valueBefore(points, days, daily);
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
  const debtSourceFresh = seriesFresh(series.treasuryDebt ?? [], 14) ||
    seriesFreshForKey(series.federalDebt ?? [], "federalDebt", 160);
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
  const debtGrowth = change(debtSeries, 365, debtSeries === series.treasuryDebt);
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
    const age = reading.observedAt ? observationAgeDays(reading.sourceKey, reading.observedAt) : null;
    if (reading.available && (age == null || age > maxAge)) { reading.available = false; reading.state = "stale"; }
  }
  // The Treasury reading also consumes the curve; a current 10Y yield must
  // not lend its timestamp to an expired T10Y2Y secondary observation.
  if (forces.treasury.available && !seriesFreshForKey(series.yieldCurve ?? [], "yieldCurve", MAX_OBSERVATION_AGE_DAYS.yieldCurve)) {
    forces.treasury.available = false;
    forces.treasury.state = "stale";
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

function bitcoinNetworkProvenance(hasMempool: boolean, hasBlockchain: boolean) {
  if (hasMempool && hasBlockchain) return "Mempool.space + Blockchain.com";
  if (hasMempool) return "Mempool.space";
  if (hasBlockchain) return "Blockchain.com";
  return "unavailable";
}

function dailyMadridWindow(now = new Date()) {
  const boundary = madridRefreshWindow(now.getTime());
  return { currentBoundary: new Date(boundary), nextBoundary: new Date(nextMadridRefreshWindow(boundary)) };
}

// Stored scores belong to the edition that calculated them. Recheck only
// their actual observation dependencies at read time; provider labels, monthly
// gold context and the separate stored BTC quote do not change model eligibility.
function storedModelInputExpired(
  series: Record<string, Point[]>,
  scores: Record<string, number>,
  provenance: { signalReady?: Partial<SignalReadiness>; engineReady?: Partial<EngineReadiness> },
  generatedAt: number,
) {
  // Reconstruct the original debt-source choice at generation, never silently
  // replace an expired daily input with a quarterly value for an old score.
  const debtKey = seriesFresh(series.treasuryDebt ?? [], 14, generatedAt) ? "treasuryDebt" : "federalDebt";
  const signalInputs: Record<keyof SignalReadiness, string[]> = {
    money: ["m2"],
    monetaryStance: ["fedFunds", "cpi"],
    creditRisk: ["creditSpread", "vix"],
    termStructure: ["yieldCurve"],
    production: ["industrialProduction", "capacityUtilization"],
    labour: ["unemployment"],
    consumerPrices: ["cpi"],
    resourcesFx: ["oil", "dollar"],
    debtBurden: ["debtToGdp"],
    fiscalImpulse: [debtKey],
  };
  const engineSignals: Record<keyof EngineReadiness, Array<keyof SignalReadiness>> = {
    liquidity: ["money", "monetaryStance"],
    credit: ["creditRisk", "termStructure"],
    realEconomy: ["production", "labour"],
    inflation: ["consumerPrices", "resourcesFx"],
    fiscal: ["debtBurden", "fiscalImpulse"],
  };
  const expired = (key: string) => !seriesFreshForKey(series[key] ?? [], key,
    key === "treasuryDebt" ? 14 : MAX_OBSERVATION_AGE_DAYS[key as FredSeriesKey]);
  const usedSignalExpired = Object.entries(signalInputs).some(([key, inputs]) =>
    Number.isFinite(scores[key]) && provenance.signalReady?.[key as keyof SignalReadiness] !== false && inputs.some(expired));
  const usedEngineExpired = Object.entries(engineSignals).some(([key, signals]) =>
    Number.isFinite(scores[key]) && provenance.engineReady?.[key as keyof EngineReadiness] !== false &&
    signals.some(signal => signalInputs[signal].some(expired)));
  return usedSignalExpired || usedEngineExpired;
}

// The optional observer is for request-scoped server composition only. It
// carries the exact readback proof and clock without adding API payload fields.
export async function readPersistedEdition(request: Request,onReadback?:(proof:EditionCheck|null,now:number,scope?:ResearchScope,raw?:Record<string,string>|null)=>void) {
  const research=researchReadOnly();
  const manual = request.method === "POST";
  const daily = request.headers.get("X-ABCM-Update-Mode") === "daily";
  const now=Date.now();
  const updateEvidence = await readRefreshEvidence(now).catch(() => null);
  const dayClosed=completedDaily(updateEvidence,now);
  if(manual && daily && (!updateEvidence || updateEvidence.dailyEvidenceUnavailable))
    return refreshFailure('persistence_unconfirmed');
  try {
    const origin=research?await readSnapshotWithOrigin(now):null;
    const persisted=origin?origin.snapshot:await readLatestMacroSnapshot();
    const persistedAt = persisted?.requestedAt ? Date.parse(persisted.requestedAt) : Number.NaN;
    const minimumAgeMs = 15 * 60_000;
    const madridWindow = dailyMadridWindow(new Date(now));
    let currentEditionVerified=!!persisted&&completedDaily(updateEvidence,now,persisted.requestedAt);
    // Keep the 15 minute guard independent of calendar closure. A manual
    // snapshot alone must never postpone the ordinary deadline to tomorrow.
    const recent=persistedAt>=madridWindow.currentBoundary.getTime()&&now-persistedAt<minimumAgeMs;
    const currentSourcePolicy = persisted?.provenance?.sourcePolicyVersion === SOURCE_POLICY_VERSION;
    if (persisted && currentSourcePolicy && (!manual || (daily && dayClosed) || recent)) {
      const metrics = persisted.metrics as {
        latest?: Record<string, Point | null>;
        series?: Record<string, Point[]>;
        bitcoin?: Record<string, unknown>;
        changes?: Record<string, number | null>;
        derived?: Record<string, unknown>;
        freshness?: Array<Record<string, unknown>>;
      };
      const storedSeries = metrics.series ?? {};
      const storedCorrelationModel = buildCorrelations(storedSeries);
      const storedDebtSeries = seriesFresh(storedSeries.treasuryDebt ?? [], 14) ? storedSeries.treasuryDebt : (storedSeries.federalDebt ?? []).map(point => ({...point,value:point.value/1000}));
      const storedRatioModel = buildRatioModel(storedSeries);
      const storedLatest = metrics.latest ?? {};
      const storedBitcoin = metrics.bitcoin ?? {};
      const storedSixForce = buildSixForceContext(
        storedSeries,
        storedDebtSeries,
        Number.isFinite(storedBitcoin.price) ? Number(storedBitcoin.price) : null,
      );
      const storedBitcoinNetwork = bitcoinNetworkProvenance(
        Number.isFinite(storedBitcoin.blockHeight) || Number.isFinite(storedBitcoin.feeFast) || Number.isFinite(storedBitcoin.feeHour),
        Number.isFinite(storedBitcoin.supply) || Number.isFinite(storedBitcoin.hashRate) || Number.isFinite(storedBitcoin.difficulty),
      );
      let verifiedEditionCheck=updateEvidence&&!updateEvidence.dailyEvidenceUnavailable
        ?await readVerifiedEditionCheck(persisted.requestedAt,now):null;
      const scope=research?await readResearchScope(origin?.raw,persisted.requestedAt,origin?.derived??true,now,verifiedEditionCheck):undefined;
      if(scope&&scope.status!=='content-bound'&&scope.status!=='legacy-temporal'){verifiedEditionCheck=null;currentEditionVerified=false;}
      const health = snapshotHealth(persisted,research?now:Date.now(),verifiedEditionCheck);
      const storedFreshness = (metrics.freshness ?? []).map((item) => {
        const audited = health.indicators.find(row => row.indicator === item.key);
        const recovered = item.status === "stale" && audited?.freshness.state === "FRESH" && !item.error;
        return { ...item, status: audited?.status === "STALE" ? "stale" : recovered ? "live" : item.status };
      });
      const storedScores = persisted.scores as Record<string, number>;
      // The exact verified query, not persistence time or the last attempt,
      // controls current eligibility independently of today's closure.
      const checkState = currentEditionCheckState(verifiedEditionCheck?.checkedAt,now,persisted.requestedAt);
      const storedModelUnverified = checkState==='unverified';
      const storedModelExpired = checkState==='expired';
      // Missing legacy ten-signal components are not reconstructed from parent
      // scores: those are different formulas and cannot serve as substitutes.
      const normalizedScores = { ...storedScores };
      const hasNativeTenSignals = hasSignalScores(storedScores, persisted.provenance.signalReady);
      const modelInputExpired = storedModelInputExpired(storedSeries, storedScores, persisted.provenance, persistedAt);
      const storedModelWithheld = storedModelUnverified || storedModelExpired || !hasNativeTenSignals || modelInputExpired;
      const generatedAt = persisted.requestedAt;
      const nextManualAt = new Date(Math.max(persistedAt + 15 * 60_000, Date.parse(updateEvidence?.nextAllowedAt ?? "") || 0)).toISOString();
      const effectiveDayClosed=scope?researchFreshness(scope,now).checkedToday:dayClosed;
      const nextDailyAt = (dayClosed ? madridWindow.nextBoundary : madridWindow.currentBoundary).toISOString();
      const response=Response.json({
        schemaVersion: DATA_SCHEMA_VERSION,
        engineVersion: ENGINE_VERSION,
        contextModelVersion: CONTEXT_MODEL_VERSION,
        siteRelease: SITE_RELEASE,
        appVersion: APP_VERSION,
        updateEvidence: updateEvidence?{...updateEvidence,dayClosed:effectiveDayClosed,currentEditionVerified,lastValidProviderQueryAt:verifiedEditionCheck?.checkedAt??null,...(scope?{temporalDayClosed:dayClosed,dailyCompletedAt:effectiveDayClosed?updateEvidence.dailyCompletedAt:null,latestValidDaily:currentEditionVerified?updateEvidence.latestValidDaily:null}: {})}:null,
        requestedAt: generatedAt,
        observedAt: generatedAt,
        refreshMode: manual ? "manual-cooldown" : currentEditionVerified ? "daily-edition" : "stale-while-refresh",
        cache: {
          generatedAt,
          validUntil: nextManualAt,
          nextManualAt,
          nextDailyAt,
          ttlSeconds: 900,
          editionTtlSeconds: 86400,
          mode: "durable-daily-edition",
        },
        series: storedSeries,
        latest: storedLatest,
        bitcoin: storedBitcoin,
        derived: {
          changes: metrics.changes ?? {},
          scores: eligibleScores(normalizedScores, persisted.provenance, storedModelWithheld),
          regime: persisted.regime,
          correlations: storedCorrelationModel.correlations,
          correlationEvidence: storedCorrelationModel.correlationEvidence,
          ratios: storedRatioModel.ratios,
          ratioEvidence: storedRatioModel.ratioEvidence,
          sixForce: storedSixForce,
        },
        freshness: storedFreshness,
        health,
        upstreams: getUpstreamHealth(),
        provenance: {
          ...persisted.provenance,
          bitcoinNetwork: storedBitcoinNetwork,
          mode: currentEditionVerified ? "daily-persisted" : "stale-persisted",
          modelStatus: storedModelWithheld ? "withheld" : persisted.provenance.modelStatus,
          ...(storedModelWithheld ? {
            modelReady: false,
            modelInputsAvailable: 0,
            availableWeight: 0,
            modelWithheldReason: storedModelUnverified ? "edition-unverified" : modelInputExpired ? "input-expired" : storedModelExpired ? "edition-expired" : "legacy-model-unavailable",
            signalReady: Object.fromEntries(Object.keys(persisted.provenance.signalReady ?? {}).map(key => [key,false])),
            engineReady: Object.fromEntries(Object.keys(persisted.provenance.engineReady ?? {}).map(key => [key,false])),
          } : {}),
        },
      }, {
        headers: {
          "Cache-Control": "no-store",
          "X-ABCM-Refresh": manual ? "manual-cooldown" : currentEditionVerified ? "daily-edition" : "stale-while-refresh",
          "X-ABCM-Next-Manual-Refresh": nextManualAt,
          "X-ABCM-Next-Daily-Edition": nextDailyAt,
          "X-Content-Type-Options": "nosniff",
        },
      });
      onReadback?.(verifiedEditionCheck,now,scope,scope?.status==='content-bound'||scope?.status==='legacy-temporal'?origin?.raw:null);
      return response;
    }
  } catch {
    if(manual && daily)return refreshFailure('persistence_unconfirmed');
  }
  // An unreadable edition must not turn a closed day into a fresh collection.
  if(manual && daily && dayClosed)return refreshFailure('persistence_unconfirmed');
  if(research)onReadback?.(null,now,unavailableScope(),null);
  return null;
}

async function rejectRefresh(request: Request, code: string, providerCheckedAt?: string) {
  const failure = refreshFailure(code);
  const retained = await readPersistedEdition(new Request(request.url, { method: 'GET' }));
  if (!retained) {
    if (!providerCheckedAt) return failure;
    return Response.json({...await failure.json() as Record<string,unknown>,providerCheckedAt},{status:failure.status,headers:failure.headers});
  }
  const previous = await retained.json() as Record<string,unknown> & {provenance?:Record<string,unknown>};
  const diagnostic = await failure.json() as Record<string,unknown> & {provenance?:Record<string,unknown>};
  return Response.json({ ...previous, ...diagnostic, ...(providerCheckedAt ? {providerCheckedAt} : {}), provenance: { ...previous.provenance, ...diagnostic.provenance } }, {
    status: failure.status, headers: failure.headers,
  });
}

async function generateEdition(request: Request, leaseOwner: string, recovery=false) {
  const manual = request.method === "POST" && request.headers.get("X-ABCM-Update-Mode") !== "daily";
  const force = false;
  const runtimeIsSites = Boolean(getRuntimeBindings()?.DB);
  const attemptAt = new Date().toISOString();

  let results: Record<string, SeriesResult>;
  if (getRuntimeBindings()?.FRED_API_KEY) {
    const fredEntries: Array<readonly [string, SeriesResult]> = [];
    const definitions = Object.entries(FRED);
    for (let index = 0; index < definitions.length; index += 2) {
      fredEntries.push(...await Promise.all(definitions.slice(index, index + 2).map(async ([key, id]) => {
        const result = await fredSeries(id);
        return [key, result] as const;
      })));
    }
    results = Object.fromEntries(fredEntries) as Record<string, SeriesResult>;
  } else {
    results = await fredBatch();
  }
  const { checks: backupValidation, blsCheckedAt } = await fillMacroFallbacks(results);
  for (const [key, result] of Object.entries(results)) {
    results[key] = { ...result, points: normalizePoints(result.points) };
  }

  let persistedSnapshot: Awaited<ReturnType<typeof readLatestMacroSnapshot>> = null;
  try {
    persistedSnapshot = await readLatestMacroSnapshot();
    const persistedSeries = persistedSnapshot?.metrics?.series as Record<string, Point[]> | undefined;
    if (persistedSeries) {
      for (const [key, result] of Object.entries(results)) {
        const backup = persistedSeries[key];
        if (retainedSeriesIsNewer(key, backup, result.points)) {
          results[key] = {
            points: normalizePoints(backup),
            error: "live providers unavailable; last verified snapshot",
            source: (persistedSnapshot?.metrics?.freshness as Array<{key: string; source?: SeriesSource}> | undefined)?.find(item => item.key === key)?.source ?? result.source,
          };
        }
      }
    }
  } catch {
    // Persistence is a circuit breaker, never a requirement for public reads.
  }
  const series = Object.fromEntries(Object.entries(results).map(([key, result]) => [key, result.points])) as Record<string, Point[]>;

  // Keep the independent enrichments in one parallel wave. Previously the
  // network calls ran in two serial waves and could exceed the Worker budget.
  const treasuryPromise = safeJson("https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny?filter=record_date:gte:2015-01-01&sort=record_date&page%5Bsize%5D=10000", force, 12000);
  const [bitcoinSpot, coin, chain, fees, heightText, bitcoinDaily, coinlore] = await Promise.all([
    loadBitcoinSpot(true),
    runtimeIsSites
      ? Promise.resolve(null)
      : safeJson<{bitcoin?:{usd_market_cap?:number;usd_24h_change?:number}}>("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_last_updated_at=true", true),
    safeJson<{totalbc?:number;hash_rate?:number;difficulty?:number}>("https://blockchain.info/stats?format=json", true),
    safeJson<{fastestFee?:number;hourFee?:number}>("https://mempool.space/api/v1/fees/recommended", true),
    safeText("https://mempool.space/api/blocks/tip/height"),
    collectBitcoinHistory(persistedSnapshot?.metrics?.series?.bitcoin ?? []),
    recovery ? Promise.resolve(null) : collectReference(),
  ]);
  const treasury = await treasuryPromise;
  // Persist the independent quote even if macro data are unchanged or unavailable.
  // Failure here must never prevent an otherwise valid macro edition.
  if(coinlore){
    try{await saveBitcoinReference(coinlore);}catch{console.warn('Public BTC reference persistence failed');}
  }

  // A new request timestamp must not turn a complete provider outage into a
  // successful daily edition made entirely from retained observations.
  const validatedMacro = Object.values(results).some(result => result.points.length && result.error !== "live providers unavailable; last verified snapshot");
  const treasuryCandidate = treasuryDebtPoints(treasury);
  if (!validatedMacro && bitcoinSpot.price == null && !treasuryCandidate.length) {
    return rejectRefresh(request, unavailableRefreshCode(getUpstreamHealth()));
  }

  const bitcoinHistory: Point[] = bitcoinDaily.points;
  const treasuryDebt: Point[] = retainHistory(treasuryCandidate, persistedSnapshot?.metrics?.series?.treasuryDebt ?? []);
  if (treasuryDebt.length) series.treasuryDebt = treasuryDebt;

  const bitcoinPrice = bitcoinSpot.price ?? persistedSnapshot?.metrics?.bitcoin?.price ?? null;
  const supply = coin?.bitcoin?.usd_market_cap && bitcoinPrice
    ? coin.bitcoin.usd_market_cap / bitcoinPrice
    : chain?.totalbc ? chain.totalbc / 100_000_000 : null;
  const blockHeight = bitcoinHeight(heightText);
  const annualFlow = annualBitcoinFlow(blockHeight);

  const modelSeries = Object.fromEntries(Object.entries(series).map(([key, points]) => [key,
    seriesFreshForKey(points, key, key === "gold" && results.gold.source === "worldbank" ? 75 : MAX_OBSERVATION_AGE_DAYS[key as FredSeriesKey] ?? 14) ? points : [],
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
  const debtGrowth = change(debtSeries, 365, debtSeries === treasuryDebt);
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
  const { liquidityScore, creditScore, realEconomyScore, inflationScore, fiscalScore, availableWeight, composite } =
    aggregateSignals(signalScores, signalReady);
  const modelStatus = modelReady ? "complete" : composite === null ? "withheld" : "provisional";

  let regime = "mixed-transition";
  if (engineReady.liquidity && engineReady.credit && liquidityScore >= 62 && creditScore < 55) regime = "liquidity-led-expansion";
  else if (engineReady.liquidity && !engineReady.credit && liquidityScore >= 62) regime = "liquidity-led-credit-pending";
  if (engineReady.credit && engineReady.realEconomy && creditScore >= 65 && realEconomyScore >= 58) regime = "credit-contraction";
  if (engineReady.inflation && engineReady.realEconomy && inflationScore >= 68 && realEconomyScore >= 55) regime = "stagflation-risk";
  if (engineReady.liquidity && engineReady.realEconomy && liquidityScore < 42 && realEconomyScore < 45 && hasDisinflation(modelSeries.cpi)) regime = "disinflationary-reset";

  const correlationModel = buildCorrelations({ ...series, bitcoin: bitcoinHistory });

  const ratioModel = buildRatioModel({ ...series, bitcoin: bitcoinHistory });
  const sixForceContext = buildSixForceContext({ ...series, bitcoin: bitcoinHistory }, debtSeries, bitcoinPrice);

  const freshness = Object.entries(FRED).map(([key, id]) => ({
    key, id, observedAt: latest(series[key])?.date ?? null,
    status: freshnessStatus(key as FredSeriesKey, results[key]),
    error: results[key].error,
    last_attempt: attemptAt,
    last_success: results[key].error === "live providers unavailable; last verified snapshot"
      ? persistedSnapshot?.metrics?.freshness?.find((item: {key:string}) => item.key === key)?.last_success ?? persistedSnapshot?.requestedAt ?? null
      : series[key].length ? new Date().toISOString() : null,
    source: results[key].source ?? null,
  }));
  const fredAvailable = freshness.filter((item) => item.status === "live").length;
  const fredProvenance = getRuntimeBindings()?.FRED_API_KEY
    ? "FRED API v1 (private server key)"
    : fredAvailable === Object.keys(FRED).length && freshness.every((item) => item.source === "csv")
      ? "FRED official CSV endpoint"
      : "Official-source fallback mesh (FRED REST ready)";

  const requestedAt = new Date().toISOString();
  const cacheTtlSeconds = 900;
  const editionTtlSeconds = 86_400;
  const madridWindow = dailyMadridWindow(new Date(requestedAt));
  const payload = {
    schemaVersion: DATA_SCHEMA_VERSION,
    engineVersion: ENGINE_VERSION,
    contextModelVersion: CONTEXT_MODEL_VERSION,
    siteRelease: SITE_RELEASE,
    appVersion: APP_VERSION,
    requestedAt,
    observedAt: requestedAt,
    refreshMode: manual ? "manual-refresh" : "daily-edition",
    cache: {
      generatedAt: requestedAt,
      validUntil: new Date(Date.parse(requestedAt) + cacheTtlSeconds * 1000).toISOString(),
      nextManualAt: new Date(Date.parse(requestedAt) + cacheTtlSeconds * 1000).toISOString(),
      nextDailyAt: madridWindow.nextBoundary.toISOString(),
      ttlSeconds: cacheTtlSeconds,
      editionTtlSeconds,
      mode: "durable-daily-edition",
    },
    series: { ...series, bitcoin: bitcoinHistory },
    latest: Object.fromEntries(Object.entries(series).map(([key, points]) => [key, latest(points)])),
    bitcoin: {
      price: bitcoinPrice,
      change24h: coin?.bitcoin?.usd_24h_change ?? null,
      marketCap: coin?.bitcoin?.usd_market_cap ?? null,
      priceObservedAt: bitcoinSpot.observedAt ?? persistedSnapshot?.metrics?.bitcoin?.priceObservedAt ?? null,
      priceConsensus: bitcoinSpot.price == null && bitcoinPrice != null ? "stale" : bitcoinSpot.consensus,
      priceSpreadPercent: bitcoinSpot.spreadPercent,
      priceSources: bitcoinSpot.sources,
      supply,
      stockToFlow: supply == null || annualFlow == null ? null : supply / annualFlow,
      blockHeight,
      hashRate: chain?.hash_rate ?? null,
      difficulty: chain?.difficulty ?? null,
      feeFast: fees?.fastestFee ?? null,
      feeHour: fees?.hourFee ?? null,
    },
    derived: {
      changes: { m2Growth, rateChange, cpiGrowth, oilMomentum, dollarMomentum, industrialGrowth, unemploymentChange, capacityChange, debtGrowth },
      scores: eligibleScores({ liquidity: liquidityScore, credit: creditScore, realEconomy: realEconomyScore, inflation: inflationScore, fiscal: fiscalScore, ...signalScores, composite }, {signalReady, engineReady, modelStatus}),
      regime,
      correlations: correlationModel.correlations,
      correlationEvidence: correlationModel.correlationEvidence,
      ratios: ratioModel.ratios,
      ratioEvidence: ratioModel.ratioEvidence,
      sixForce: sixForceContext,
    },
    freshness,
    upstreams: getUpstreamHealth(),
    provenance: {
      sourcePolicyVersion: SOURCE_POLICY_VERSION,
      persistence: "ready",
      backupValidation,
      blsCheckedAt,
      transportHealth: getUpstreamHealth(),
      fred: fredProvenance,
      bitcoinPrice: bitcoinSpot.price ? bitcoinSpot.provider : bitcoinPrice != null ? persistedSnapshot?.provenance?.bitcoinPrice ?? "last-known-good" : "unavailable",
      bitcoinNetwork: bitcoinNetworkProvenance(Boolean(blockHeight != null || fees), Boolean(chain)),
      bitcoinHistory: bitcoinDaily.source,
      federalDebt: treasuryDebt.length
        ? "U.S. Treasury Fiscal Data"
        : results.federalDebt.source === "worldbank"
          ? "World Bank"
          : results.federalDebt.source === "dbnomics"
            ? "DBnomics"
            : "FRED",
      fredAvailable,
      fredTotal: Object.keys(FRED).length,
      modelReady,
      modelStatus,
      modelInputsAvailable,
      modelInputsTotal,
      engineReady,
      signalReady,
      availableWeight,
      mode: fredAvailable > 0 || bitcoinPrice || treasuryDebt.length ? "live" : "fallback",
    },
  };

  if (validatedMacro || bitcoinPrice || treasuryDebt.length) {
    try {
      const candidate = {regime, scores:payload.derived.scores,
        metrics:{latest:payload.latest,series:payload.series,bitcoin:payload.bitcoin,changes:payload.derived.changes,
          derived:{correlations:payload.derived.correlations,correlationEvidence:payload.derived.correlationEvidence,ratios:payload.derived.ratios,ratioEvidence:payload.derived.ratioEvidence,sixForce:payload.derived.sixForce},freshness:payload.freshness},
        provenance:payload.provenance};
      if (recovery && persistedSnapshot) {
        const oldCount=Object.values(persistedSnapshot.metrics.series).filter(points=>Array.isArray(points)&&points.length>0).length;
        const newCount=Object.values(payload.series).filter(points=>Array.isArray(points)&&points.length>0).length;
        const retained=await readPersistedEdition(new Request(request.url));
        const retainedPayload=retained ? await retained.json() as RecoveryReadback : null;
        if(!retainedPayload||retainedPayload.requestedAt!==persistedSnapshot.requestedAt)
          return rejectRefresh(request,'persistence_unconfirmed',requestedAt);
        const previousIndex=hasUsableIndex(retainedPayload.provenance,retainedPayload.derived?.scores?.composite);
        const nextIndex=hasUsableIndex(payload.provenance,payload.derived.scores.composite);
        if(!improvesRecovery(persistedSnapshot.provenance.availableWeight,oldCount,availableWeight,newCount,previousIndex,nextIndex)){
          return Response.json({...retainedPayload,refreshResult:"unchanged",providerCheckedAt:requestedAt,recoveryCoverageImproved:false},{headers:{"Cache-Control":"no-store"}});
        }
      }
      if (persistedSnapshot && editionContent(candidate) === editionContent(persistedSnapshot)) {
        const retained = await readPersistedEdition(new Request(request.url));
        if (retained) return Response.json({...await retained.json() as Record<string,unknown>, refreshResult:"unchanged", providerCheckedAt:requestedAt}, {headers:{"Cache-Control":"no-store"}});
      }
      const written = await recordMacroSnapshot({
        requestedAt,
        refreshMode: payload.refreshMode,
        regime,
        scores: payload.derived.scores,
        metrics: { coinlore, latest: payload.latest, series: payload.series, bitcoin: payload.bitcoin, changes: payload.derived.changes, derived: { correlations: payload.derived.correlations, correlationEvidence: payload.derived.correlationEvidence, ratios: payload.derived.ratios, ratioEvidence: payload.derived.ratioEvidence, sixForce: payload.derived.sixForce }, freshness: payload.freshness },
        provenance: payload.provenance,
      }, force, dailyMadridWindow(new Date(requestedAt)).currentBoundary.toISOString(), leaseOwner);
      if (!written) {
        // Another request has already saved the shared edition. Return that
        // durable response, not this generation's discarded values/timestamp.
        const retained = await readPersistedEdition(new Request(request.url, {method:"GET"}));
        if (retained) return retained;
        return rejectRefresh(request, 'writer_conflict');
      }
    } catch (error) {
      return rejectRefresh(request, error instanceof Error && ['snapshot_validation','persistence_unconfirmed'].includes(error.message) ? error.message : 'persistence_failed', requestedAt);
    }
  }

  return Response.json({...payload, refreshResult:"published", providerCheckedAt:requestedAt, health:snapshotHealth({requestedAt,metrics:{series:payload.series,freshness:payload.freshness,bitcoin:payload.bitcoin},provenance:payload.provenance})}, {
    headers: {
      "Cache-Control": `public, max-age=60, s-maxage=${cacheTtlSeconds}, stale-while-revalidate=${editionTtlSeconds}`,
      "X-ABCM-Refresh": payload.refreshMode,
      "X-ABCM-Next-Manual-Refresh": payload.cache.nextManualAt,
      "X-ABCM-Next-Daily-Edition": payload.cache.nextDailyAt,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

type BufferedEdition = {body:string;status:number;headers:Array<[string,string]>};
let editionInFlight: Promise<BufferedEdition> | null = null;

async function collectWithLease(request:Request, recovery=false):Promise<Response> {
  let owner:string|null=null;
  try {
    owner=await claimRefresh(recovery?"recovery":request.headers.get("X-ABCM-Update-Mode") === "daily" ? "daily" : "manual");
    if (!owner) {
      const evidence=await readRefreshEvidence();
      const retained=await readPersistedEdition(new Request(request.url));
      const body=retained ? await retained.json() as Record<string,unknown> : {};
      const deadline=evidence.active ? evidence.leaseExpiresAt : evidence.nextAllowedAt;
      const retry=Math.max(1,Math.ceil((Date.parse(deadline ?? '')-Date.now())/1000)||30);
      return Response.json({...body,updateEvidence:evidence,errorCode:evidence.active ? "refresh_busy" : "refresh_cooldown",refreshResult:evidence.active ? "busy" : "cooldown"},
        {status:503,headers:{"Cache-Control":"no-store","Retry-After":String(evidence.active ? Math.min(30,retry) : retry)}});
    }
    const response=await generateEdition(request,owner,recovery);
    const body=await response.json() as Record<string,unknown> & {requestedAt?:string;providerCheckedAt?:string;errorCode?:string};
    const successful=response.ok && typeof body.requestedAt === "string" && typeof body.providerCheckedAt === "string" && ["published","unchanged"].includes(String(body.refreshResult));
    const checkedAt=body.providerCheckedAt ?? null;
    const cooling=getUpstreamHealth().reduce((max,row)=>Math.max(max,Date.parse(row.coolingUntil ?? '')||0),0);
    const retryAfter=response.headers.get("Retry-After");
    const retryMs=retryAfter ? Math.max(0,Number(retryAfter)*1000||Date.parse(retryAfter)-Date.now()) : 0;
    await finishRefresh(owner,successful ? (body.refreshResult === "published" ? "published" : "unchanged") : "failed",
      body.requestedAt ?? null,checkedAt,successful ? null : body.errorCode ?? "internal_error",
      Math.max(successful?900_000:60_000,retryMs,cooling-Date.now()));
    owner=null;
    const finishedAt=Date.now();
    const updateEvidence=await readRefreshEvidence(finishedAt);
    const headers=new Headers(response.headers);headers.set("Cache-Control","no-store");
    // Generation and unchanged readback both precede finishRefresh. Only the
    // post-lease evidence may advance the deadline in the returned response.
    if(body.cache && typeof body.cache==="object"){
      const window=dailyMadridWindow(new Date(finishedAt));
      const nextDailyAt=(completedDaily(updateEvidence,finishedAt)?window.nextBoundary:window.currentBoundary).toISOString();
      body.cache={...body.cache,nextDailyAt};
      headers.set("X-ABCM-Next-Daily-Edition",nextDailyAt);
    }
    return Response.json({...body,updateEvidence},{status:response.status,headers});
  } catch {
    if(owner) await finishRefresh(owner,"failed",null,null,"internal_error",60_000).catch(()=>undefined);
    return rejectRefresh(request,"persistence_failed");
  }
}

export async function GET(request: Request) {
  if(researchReadOnly())return await readPersistedEdition(new Request(request.url))??refreshFailure('persistence_unconfirmed');
  const stored = await readPersistedEdition(request);
  if (stored) return stored;
  // Share bytes only within an isolate; D1 is the cross-isolate authority.
  if (!editionInFlight) {
    const pending = collectWithLease(request).then(async response => ({
      body:await response.text(),status:response.status,headers:[...response.headers.entries()],
    }));
    editionInFlight = pending;
    void pending.finally(() => { if (editionInFlight === pending) editionInFlight = null; }).catch(() => undefined);
  }
  try {
    const result = await editionInFlight;
    return new Response(result.body,{status:result.status,headers:result.headers});
  } catch {
    if (request.method === 'POST') return rejectRefresh(request, 'internal_error');
    return await readPersistedEdition(new Request(request.url)) ?? refreshFailure('internal_error');
  }
}

export async function POST(request: Request) {
  if(researchReadOnly())return Response.json({errorCode:"research_read_only"},{status:409});
  return GET(new Request(request.url, { method: "POST", headers: request.headers }));
}


type RecoveryReadback = EditionProofReadback & {
  provenance?:{modelStatus?:string;availableWeight?:number;modelWithheldReason?:string};
  derived?:{scores?:{composite?:number|null}};
};
const recoveryDependencies = {now:()=>Date.now(),readRefreshEvidence,readLatestMacroSnapshot,readPersistedEdition,collectWithLease};

// Called only by the authenticated BrangeCycle maintenance tool, never a request header.
export async function recoverPartialEdition(request:Request,deps=recoveryDependencies):Promise<Response> {
  if(researchReadOnly())return Response.json({errorCode:"research_read_only"},{status:409});
  const now=deps.now();
  if(!isRecoveryWindow(now,env.MACRO_COMMISSION_AT_UTC))return Response.json({errorCode:"recovery_outside_window"},{status:409});
  const ev=await deps.readRefreshEvidence(now);
  const snapshot=await deps.readLatestMacroSnapshot();
  if(!snapshot||!latestAttemptVerified(ev,now,snapshot.requestedAt))
    return Response.json({errorCode:"recovery_not_needed"},{status:409});
  if(ev.futureRecovery||(ev.lastRecoveryAt&&Date.parse(ev.lastRecoveryAt)>=madridRefreshWindow(now)))
    return Response.json({errorCode:"recovery_already_attempted"},{status:409});
  // An unavailable exact-check readback must not be interpreted as a partial
  // model and consume the one permitted recovery. Require it for every model,
  // including already-partial snapshots, before contacting providers.
  const readback=await deps.readPersistedEdition(new Request(request.url)).catch(()=>null);
  const edition=readback?.ok?await readback.json().catch(()=>null) as RecoveryReadback|null:null;
  if(!edition||!hasExactEditionProofReadback(edition,snapshot.requestedAt,ev.latestValidDaily,now))
    return Response.json({errorCode:"persistence_unconfirmed"},{status:503});
  if(snapshot.provenance.modelStatus==="complete"&&Object.values(snapshot.metrics.series).filter(p=>Array.isArray(p)&&p.length).length>=20){
    if(hasUsableIndex(edition.provenance,edition.derived?.scores?.composite))
      return Response.json({errorCode:"recovery_not_needed"},{status:409});
  }
  return deps.collectWithLease(request,true);
}
