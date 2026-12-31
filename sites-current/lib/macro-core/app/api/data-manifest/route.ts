import { PUBLIC_MODEL } from "../../../../public-release";
import { PUBLIC_METADATA_HEADER, PUBLIC_METADATA_VERSION } from "../../../../public-metadata";
import { EXECUTION_POLICY } from "@/lib/macro-core/lib/execution-policy.mjs";
import { WORLD_BANK_GOLD } from '../../../lib/gold-metadata.mjs';
import { FRED_SERIES, SOURCE_REGISTRY } from "../../data/source-registry";
import { APP_VERSION, CONTEXT_MODEL_VERSION, DATA_SCHEMA_VERSION, ENGINE_VERSION, SITE_RELEASE, SOURCE_MIRROR } from "../../version";

export async function GET() {
  return Response.json({
    product: "BrangeCycle",
    editionVariant: PUBLIC_MODEL,
    execution: {
      ...EXECUTION_POLICY,
      updateEndpoint: {...EXECUTION_POLICY.updateEndpoint, access: "Owner only when private jobs are enabled"},
    },
    schemaVersion: DATA_SCHEMA_VERSION,
    build: {
      scope: "ABCM upstream version identifiers and methodology; not the current BrangeCycle deployment version or public data inventory.",
      appVersion: APP_VERSION,
      siteRelease: SITE_RELEASE,
      engineVersion: ENGINE_VERSION,
      contextModelVersion: CONTEXT_MODEL_VERSION,
      sourceMirror: SOURCE_MIRROR,
    },
    sourceReliability: {
      gold: WORLD_BANK_GOLD,
      report: "/api/macro/source-health",
      primaryPromotion: "Recorded upstream promotion criterion: manual review only, after at least 30 distinct observed days, >=99% matched daily checks and zero divergence. This is not a claim of promotion or public redistribution permission.",
      observationScope: "Checks on refresh, not a continuous availability monitor. Persisted macro editions retain validation evidence. The source registry and FRED series map below describe upstream source contracts, not the public publication allowlist, current availability or redistribution permission.",
      vix: "Upstream rule only; VIX observations and derived inputs are withheld in this public beta. FRED VIXCLS is compared with official Cboe daily CLOSE; never VIX futures, VXO or ETFs.",
      baa: "Upstream rule only; Baa spread observations and derived inputs are withheld in this public beta. FRED BAA10Y is compared with daily DBAA minus daily DGS10 on identical dates. The component route shares the FRED dependency; it is not an independent provider.",
      sp500: "Upstream rule only; S&P 500 observations and derived inputs are withheld in this public beta. FRED SP500 is compared with Cboe SPX close.",
      safeguards: ["Missing values stay missing", "Exact frequency and units", "No annual World Bank substitutes for quarterly US data", "No PAXG substitution for gold", "Scores use eligible fresh inputs from the public allowlist; withheld inputs are not treated as zero", "Bounded bodies and full-read timeouts", "HTML/invalid JSON rejected", "Retry-After respected", "Per-isolate single-flight"],
    },
    methodology: {
      originalThreePillars: {
        source: "Original AustrianBusinessCycleMonitor implementation",
        reference: "https://github.com/JimBLogic/AustrianBusinessCycleMonitor/commit/0acc1a2deb695d167e302c81966344056fb75189",
        pillars: ["monetary policy", "credit markets", "real economy"],
        mapping: {
          monetaryPolicy: "liquidity score",
          creditMarkets: "credit score",
          realEconomy: "real-economy score",
        },
        note: "The three-pillar grouping and its inflation and fiscal extensions are ABCM's operational methodology. Named educational influences are not presented as formal authors of this structure, formula or index.",
      },
      correlations: "Pearson correlation on month-over-month returns using the last finite observation in each shared calendar month, not monthly averages; minimum 24 and maximum 60 valid paired returns. Missing months and zero comparison bases are not bridged. Pairs requiring withheld S&P 500 or historical Bitcoin inputs are not published in the public beta.",
      ratios: {
        alignment: "Paired market ratios use the arithmetic averages of available observations in the latest shared calendar month at the calculation cutoff. This does not certify complete daily coverage of that month. A stale common month or zero denominator withholds the ratio rather than mixing unequal periods.",
        bitcoinGold: "Upstream rule only, not a public-beta ratio: average monthly BTC price divided by average monthly gold price, in troy ounces per BTC. Historical BTC is withheld; the separate saved reference is not a substitute.",
        sp500Gold: "Upstream rule only, not a public-beta ratio: average monthly S&P 500 index level divided by average monthly gold price. This is a tracking ratio between index points and USD per ounce, not a directly purchasable multiple. S&P 500 history is withheld.",
        debtM2: "Gross federal debt in USD billions divided by M2 in USD billions for the latest common month. Fresh daily Treasury debt is preferred; otherwise eligible quarterly federal debt is converted from millions to billions and aligned by quarter-end for this ratio. Withheld if the debt source is stale, the common month is older than 160 days or the denominator is zero.",
        approximateRealRate: "Average federal funds rate minus CPI year-over-year inflation in the latest common reference month with a prior-year CPI base. Withheld for unusable CPI base or common month older than 75 days. Backward-looking, not an ex-ante real rate.",
      },
      sixForceContext: {
        purpose: "The upstream non-scored context layer describes Treasury yields, federal debt, oil, manufacturing conditions, the broad dollar and Bitcoin. The public beta withholds the Bitcoin history-dependent force; its separate saved reference does not fill the gap. Context does not average contradictions into a positive or negative color.",
        coverageRule: "Under the upstream six-force rule, six available forces produce a complete reading, four or five an explicitly partial reading, and fewer than four withhold synthesis. The public beta can supply at most five because historical Bitcoin is withheld; this context coverage is separate from index weights.",
        treasury: "10-year Treasury level, nominal 90-day lookback change and 10Y–2Y curve. The baseline is the last available observation on or before the nominal cutoff relative to the latest observation; the actual interval may be longer. Rising/falling thresholds are ±25 basis points; direction is not a value judgment.",
        debt: "Gross federal debt level and year-over-year growth. Fresh daily Treasury debt uses the anniversary or nearest observation up to seven days before; otherwise eligible quarterly federal debt uses the same reference month one year earlier. Above 5% is accelerating, below 2% decelerating and the interval steady growth.",
        oil: "WTI level and nominal 90-day lookback percentage change, using the last available observation on or before the cutoff relative to the latest observation; the actual interval may be longer. Moves above +5% or below −5% are rising or falling; the interval is range-bound.",
        manufacturing: "Chicago Fed Survey of Economic Conditions Manufacturing Activity Index (CFSBCACTIVITYMFG). Values above +10 are above trend, below −10 below trend and the interval near trend. Zero means average historical growth, not zero output growth. Its context change is an index-point difference using a nominal 31-day lookback; the last available observation on or before that cutoff can make the actual interval longer.",
        pmiBoundary: "This public build does not reproduce or relabel the proprietary ISM Manufacturing PMI. The Chicago Fed series is a regional survey proxy, is always identified as not ISM PMI, and remains outside the scored ten-signal composite.",
        dollar: "Broad trade-weighted dollar level and nominal 90-day lookback percentage change, using the last available observation on or before the cutoff relative to the latest observation; the actual interval may be longer. Directional threshold ±2%.",
        bitcoin: "Upstream rule only: Bitcoin level and nominal 90-day lookback percentage change, directional threshold ±5%. The historical Bitcoin input and this force are withheld in the public beta. The separate saved CoinLore reference is neither live spot nor historical input.",
        patterns: {
          energyPressureBelowTrendManufacturing: "WTI rises more than 5% while the manufacturing survey is below −10.",
          risingYieldsWithFiscalRefinancingPressure: "The 10-year yield rises more than 25 basis points over its nominal 90-day lookback while federal debt grows more than 5% year over year.",
          dollarLiquidityTightening: "Upstream rule only, unavailable in the public beta: the broad dollar rises more than 2% while Bitcoin falls more than 5% over their respective nominal 90-day lookbacks.",
          monetaryRepricing: "Upstream rule only, unavailable in the public beta: the broad dollar falls more than 2% while Bitcoin rises more than 5% over their respective nominal 90-day lookbacks.",
        },
        caution: "These are conditional co-movements, not causal claims or investment signals. Divergence lowers confidence and remains visible.",
      },
      scores: {
        scale: "Each signal is rounded to an integer and clamped to 0–100. The composite is rounded after renormalizing the eligible weights. Higher means more modeled cycle pressure, not a probability. Annual month/quarter-labeled comparisons use the same reference month in the preceding year: exact observation-day label when present, otherwise one unique candidate; ambiguous or missing bases withhold the comparison. Daily Treasury debt uses the target anniversary (adjusted for leap dates) or an observation up to seven days before it. Nominal 31- and 90-day lookbacks use the last observed value on or before the cutoff relative to the latest observation; actual intervals can be longer. A zero base withholds percentage change.",
        tenSignalModel: {
          money: { inputs: ["M2 YoY"], formula: "clamp(50 + M2_YOY*6)", compositeWeight: 0.14 },
          monetaryStance: { inputs: ["fed funds 1Y delta", "approximate real rate"], formula: "clamp(45 - FEDFUNDS_1Y_DELTA*8 - REAL_RATE*3)", compositeWeight: 0.13 },
          creditRisk: { inputs: ["BAA–10Y spread", "VIX"], formula: "clamp(15 + BAA10Y*17 + VIX*0.9)", compositeWeight: 0.13 },
          termStructure: { inputs: ["10Y–2Y curve"], formula: "clamp(35 + max(0,-T10Y2Y)*35)", compositeWeight: 0.10 },
          production: { inputs: ["industrial production YoY", "capacity utilization 1Y delta"], formula: "clamp(45 - INDPRO_YOY*6 - CAPACITY_1Y_DELTA*5)", compositeWeight: 0.12 },
          labour: { inputs: ["unemployment 1Y delta"], formula: "clamp(35 + UNRATE_1Y_DELTA*25)", compositeWeight: 0.08 },
          consumerPrices: { inputs: ["CPI change against the same month of the previous year"], formula: "clamp(25 + CPI_YOY*12)", compositeWeight: 0.09 },
          resourcesFx: { inputs: ["WTI nominal 90-day lookback momentum", "broad dollar nominal 90-day lookback momentum"], formula: "clamp(40 + WTI_90D*0.55 - DOLLAR_90D*0.65)", compositeWeight: 0.06 },
          debtBurden: { inputs: ["federal debt / GDP"], formula: "clamp(35 + max(0,DEBT_GDP-80)*0.75)", compositeWeight: 0.09 },
          fiscalImpulse: { inputs: ["federal debt YoY"], formula: "clamp(35 + DEBT_YOY*3)", compositeWeight: 0.06 },
        },
        liquidity: {
          inputs: ["M2 YoY", "fed funds 1Y delta", "approximate real rate"],
          formula: "clamp((money*.14 + monetaryStance*.13) / .27)",
          groupWeight: 0.27,
        },
        credit: {
          inputs: ["BAA–10Y spread", "10Y–2Y curve", "VIX"],
          formula: "clamp((creditRisk*.13 + termStructure*.10) / .23)",
          groupWeight: 0.23,
        },
        realEconomy: {
          inputs: ["industrial production YoY", "unemployment 1Y delta", "capacity utilization 1Y delta"],
          formula: "clamp((production*.12 + labour*.08) / .20)",
          groupWeight: 0.2,
        },
        inflation: {
          inputs: ["CPI YoY", "WTI nominal 90-day lookback momentum", "broad dollar nominal 90-day lookback momentum"],
          formula: "clamp((consumerPrices*.09 + resourcesFx*.06) / .15)",
          groupWeight: 0.15,
        },
        fiscal: {
          inputs: ["federal debt YoY", "federal debt / GDP"],
          formula: "clamp((debtBurden*.09 + fiscalImpulse*.06) / .15)",
          groupWeight: 0.15,
        },
        composite: "clamp(sum(eligible signal score * original weight) / sum(eligible original weights)), only when eligible weight >= .70",
        rounding: "clamp(x) = min(100, max(0, round(x))); the final result does not round contributions individually.",
        bandsAreEditorial: true,
        bands: [
          { range: "0–20", label: "low distortion" },
          { range: "21–40", label: "contained distortion" },
          { range: "41–60", label: "mixed transition" },
          { range: "61–80", label: "elevated distortion" },
          { range: "81–100", label: "extreme distortion" },
        ],
      },
      warning: "Scores and regimes are transparent analytical models, not official statistics or investment advice.",
      publicationRule: "Under the unchanged ten-signal model, a complete score requires every declared input. A provisional composite requires at least 70% of original eligible signal weight and is renormalized over that weight. The brange-public-beta-4 publication policy excludes S&P 500, VIX, Baa spread and historical Bitcoin data pending redistribution permission; creditRisk (13% original weight) is therefore withheld, giving a theoretical public maximum eligible weight of 87%, not a measured current coverage level or an upper limit on the score. The five grouped engine scores are diagnostics only and withheld if their required inputs are not eligible. Missing observations are never assigned zero or presented as neutral. Below 70%, or when the current edition is not verifiably eligible, the composite is withheld.",
      bitcoinPrice: "Public beta: a separately saved, attributed CoinLore EUR/USD reference with its own synchronized and checked timestamps, not a live feed, a public historical series, an index input or a replacement for the Bitcoin context force. Historical Bitcoin prices and related network data are withheld. Upstream ABCM method only: Coinbase BTC-USD is confirmed against Kraken XBT-USD; a spread at or below 2% uses the midpoint, larger divergence retains the primary observation, and a single valid venue is labeled single-source. This does not assert public display or availability of those upstream quotes.",
    },
    sources: {
      registry: SOURCE_REGISTRY,
      fredSeries: FRED_SERIES,
    },
    security: {
      secrets: "Provider secrets, if configured, stay server-side; this public metadata does not disclose credentials.",
      upstreams: "The server calls a fixed allowlist of upstream endpoints; it is not an open proxy.",
      caching: "Public GET reads persisted editions; the declared daily window is 05:00 Europe/Madrid with recovery checkpoint 06:00, not proof of scheduler execution. A successful unchanged verification can retain the same saved edition, and missing exact proof can withhold a current reading. Current data responses are no-store; explicit pinned historical read endpoints retain their respective archive cache policies. Public reads never trigger provider refreshes.",
    },
    reliability: {
      strategy: ["durable daily D1 edition aligned to 05:00 Europe/Madrid", "owner-only collection when enabled", "15-minute successful-edition guard; failure/recovery uses persisted cooldown and provider Retry-After", "typed provider registry", "official source before eligible fallback; separate transport does not necessarily mean an independent producer", "bounded exponential backoff for transient 5xx, 429 and network failures", "per-isolate provider circuit breaker; persisted refresh lease and cooldown are separate", "Retry-After-aware cooldown", "per-provider bounded timeouts as documented in the upstream registry", "deterministic date sorting and duplicate removal", "per-series D1 last-known-good recovery", "explicit live / stale / backup / unavailable states", "provisional composite only at or above 70% of original eligible signal weight; theoretical public maximum 87%"],
      semantics: "A fresh request does not imply a new official observation or a newly saved edition. Observation/reference period, current edition timestamp, last valid verification and daily closure evidence are distinct; a fresh edition alone does not prove a scheduled run.",
    },
    inspiration: {
      project: "World Monitor / Finance Monitor",
      repository: "https://github.com/koala73/worldmonitor",
      liveReference: "https://finance.worldmonitor.app/",
      adoptedIdeas: ["provider health as product UI", "separate macro and market refresh cadences", "redundant market observations", "clear provenance"],
      boundary: "Architectural inspiration only. No World Monitor code, styles or undocumented endpoints are copied; ABCM keeps its own scope, implementation and source contracts.",
    },
    migration: {
      target: "AWS Lambda + API Gateway or containerized service behind CloudFront",
      contract: "Historical upstream migration plan only, not BrangeCycle’s current hosting or a commitment to migrate. Keep /api/data response schema stable if a separately reviewed migration is undertaken.",
    },
  }, {
    headers: {
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      [PUBLIC_METADATA_HEADER]: PUBLIC_METADATA_VERSION,
    },
  });
}
