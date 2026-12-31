# Source metadata: definition, vintage and delivery path

[Español](SOURCE_METADATA.es.md) · [Calculation windows](TRANSFORMATION_PERIODS.md) · [Public-beta policy](PUBLIC_BETA.md)

## Simple · what does a source label tell us?

A statistical definition, a stored observation and the provider that delivered it are three different facts. A catalogue link identifies the series; it does not prove which provider delivered every point in a merged history. An observation date is not its release date, and a successful later check does not establish a retained observation's vintage.

![Three different facts: an official reference-base revision, an observation with an independently unverified release vintage, and neutral index-point presentation.](visuals/source-metadata.en.svg)

The Federal Reserve changed the official industrial production index (INDPRO) base from **2017 = 100 to 2022 = 100 on 24 November 2026**. The revision also changed benchmark data, seasonal factors and weights. [Federal Reserve G.17 annual revision](https://www.federalreserve.gov/releases/g17/Revisions/20261124/DefaultRev.htm) · [FRED current definition](https://fred.stlouisfed.org/series/INDPRO) · [ALFRED dated release metadata](https://alfred.stlouisfed.org/series?seid=INDPRO). ALFRED dates describe release metadata, not the dates of individual observations; an older observation can be revised into a new reference base.

BrangeCycle's persisted observations do not independently certify a reference base for each captured vintage. Public generic INDPRO levels are therefore described as **index points**, without relabelling them 2022 = 100 or recomputing them. Do not compare absolute levels across unknown vintages as though they shared a base. The explicitly identified [historical lab study](HISTORICAL_LAB_20261228.md) retains its own pinned, checked 2022-basis evidence; that does not establish the basis of every stored edition.

## Advanced · precise statistical meaning

| Source | Reading and limitation |
| --- | --- |
| [INDPRO](https://fred.stlouisfed.org/series/INDPRO) | Industrial production index, monthly, seasonally adjusted; current source base 2022 = 100. Generic stored levels have no independently verified base. |
| [GFDEBTN](https://fred.stlouisfed.org/series/GFDEBTN) and [GFDEGDQ188S](https://fred.stlouisfed.org/series/GFDEGDQ188S) | Quarter-end debt stock, and debt over nominal GDP at a seasonally adjusted annual rate, respectively. The published citation names the U.S. Office of Management and Budget and the St. Louis Fed, which constructs the ratio using the debt stock in billions divided by [nominal GDP](https://fred.stlouisfed.org/series/GDP), multiplied by 100. Not debt divided by a single quarter's unannualized output. The daily [Treasury Debt to the Penny](https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/) and quarterly series are distinct sources; displayed calculation evidence identifies the branch actually accepted. |
| [CPIAUCSL](https://fred.stlouisfed.org/series/CPIAUCSL) | Seasonally adjusted consumer price index, reference base 1982–84 = 100; the level is not inflation. The change against the same month of the prior year gives the model's annual inflation input. |
| [DTWEXBGS](https://fred.stlouisfed.org/series/DTWEXBGS) | Nominal broad trade-weighted dollar index, January 2006 = 100, not DXY. Its nominal 90-day lookback may span longer. |
| [DCOILWTICO](https://fred.stlouisfed.org/series/DCOILWTICO) and [EIA spot prices](https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm) | Daily Cushing WTI spot in USD/barrel, not futures. A verified equivalent delivery fallback is labelled separately; the catalogue link is not proof of the provider for each historical point. |
| [A191RL1Q225SBEA](https://fred.stlouisfed.org/series/A191RL1Q225SBEA) | The previous-quarter real GDP growth rate expressed at a seasonally adjusted annual rate. It is not year-on-year growth or the unannualized actual quarter change. |
| [CFSBCACTIVITYMFG](https://fred.stlouisfed.org/series/CFSBCACTIVITYMFG) · [Chicago Fed definition](https://www.chicagofed.org/research/data/cfsec/about) | A regional manufacturing diffusion survey relative to respondents' own long-run average. Zero represents average growth, not zero change in output. The ±10 interpretation bands are BrangeCycle conventions, not official ISM PMI cutoffs. The survey is context, not a scored input. |
| [World Bank Pink Sheet](https://www.worldbank.org/en/research/commodity-markets) | Monthly gold average in USD per troy ounce, not a live quote. |

## Public metadata revision · `brange-public-metadata-v2`

This revision corrects presentation and documentation. Public data/model JSON key sets, existing schema version, snapshot IDs, values, dates, numeric transformations, weights (70% publication floor, current policy ceiling 87%), and source-rights allowlist are not changed. The internal registry and its legacy labels remain unchanged for input validation and archived compatibility. No D1 migrations or rewriting of immutable observations is performed.

- `/api/data`, `/api/snapshots/:id`, `/api/signals/:slug` (JSON and CSV), `/api/macro/data-manifest`: successful representations include `X-Brange-Metadata-Version: brange-public-metadata-v2`. Content validators remain based on the actual response; changed JSON metadata has a different ETag. Snapshot data remain the same; the public presentation may improve over time. Clients holding an older cached representation may see the legacy label until the applicable cache window expires or they revalidate.
- Generic INDPRO definition and public observation `unit` now use `index points` instead of the legacy fixed `2017 = 100`. CSV column names, data, order and pagination are unchanged; `source_url` identifies a catalogue, not authenticated per-point delivery provenance. Consumers must not parse this descriptive unit as a fixed numerical base.
- Description/producer labels for debt/GDP, WTI, GDP and manufacturing distinguish official definitions, current public publication policy and model conventions. The data manifest describes the pinned upstream methodology as such; its source catalogue is not a public rights allowlist or evidence of current provider availability. Restricted credit/VIX/S&P/BTC history and derived ratios remain withheld. The separately saved CoinLore quote is a reference, not a continuous price history or a model operand.
- `/api/macro/source-health` is a public alias of `/api/health`, a summary of the persisted edition and freshness proof, not a detailed per-provider operational log. The transport circuit breakers are per isolate; the cross-isolate refresh lease and cooldown are persisted. A 15-minute successful-edition guard is not an unconditional failure retry interval. Public reads do not collect from providers; the existing shared-edition archival memo may record an already persisted edition (no new observations or proof created).
- Nominal lookbacks of 31 and 90 days select a comparison at or before the cutoff; they are not promises of exact duration. The [calculation-window guide](TRANSFORMATION_PERIODS.md) explains the accepted dates. No new maximum baseline gap is adopted here.

The source documentation cited above was checked in December 2026. A future benchmark or provider change requires a new metadata review; the current document never certifies unobserved historical release vintages.
