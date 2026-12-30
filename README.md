# BrangeCycle
Private development repository for JimBLogic’s Bitcoin and macro-cycle research product. [Public beta (ES)](https://brange.jimblogic.chatgpt.site/es/) · [English](https://brange.jimblogic.chatgpt.site/en/).

## Sites v83 · Privacy and beta metadata

[Release and verification record](verification/release-v83-2026-12-30.json) · [Privacy (ES)](https://brange.jimblogic.chatgpt.site/es/privacidad) · [Privacy (EN)](https://brange.jimblogic.chatgpt.site/en/privacy)

**ES** · 30 de diciembre: política bilingüe corregida (analítica automática del alojamiento y cookie de seguridad observada de Cloudflare). Metadatos de beta educativa y etiquetas de idioma comprobados; se mantiene el bloqueo de indexación mientras se revisan los derechos de redistribución. 372/372 tests, ocho etapas del control offline, histórico de 323 meses idéntico. Cuatro interfaces de datos idénticas y calendario sin cambios salvo la hora de consulta. No se ha forzado ninguna ingesta; próximo cierre natural bajo v83 pendiente. Rollback: v82 sin modificar D1.

**EN** · 30 December: corrected bilingual policy (automatic hosting analytics and the observed Cloudflare security cookie). Educational beta metadata and language alternates checked; indexing remains blocked pending redistribution rights review. 372/372 tests, all eight offline gates, and 323 historical months unchanged. Four data interfaces identical and reliability calendar unchanged except its read timestamp. No forced ingestion; first natural close under v83 pending. Rollback: v82 without changing D1.

## Sites v82 (historical release)

[Release record · 29 Dec](verification/release-v82.json) · [First natural close · 30 Dec 2026](verification/observation-v82-2026-12-30.json) · [Public snapshot](https://brange.jimblogic.chatgpt.site/api/snapshots/bc-c0226c08acad3ca7f54dcf6b)

**ES** · El 30 de diciembre la edición se guardó a las 05:01:56 de Madrid en un intento, sin recuperación. El estado nativo, el registro y la edición pública coinciden en la hora. El índice público provisional muestra 51/100 con un 87 % de cobertura. El dato de oro corresponde a la media de noviembre del Banco Mundial. La comprobación de diciembre no lo convierte en precio diario. El calendario verifica resultados guardados, sin atribuirlos a un disparador concreto.

Se comprobaron portada y calendario en español e inglés, temas claro y oscuro, teclado y cinco tamaños en Chromium. Quedan fuera los dispositivos físicos. Conserva el repositorio privado y revisa los [derechos de cada fuente](research/PRODUCER_NATIVE_MIGRATION_20261228.md) antes de redistribuir. Para volver atrás, restaura la versión guardada v81 sin modificar D1.

**EN** · On 30 December the edition was saved at 05:01:56 Madrid time in one attempt with no recovery. Native status, the ledger and the public edition agree on the time. The provisional public score is 51/100 at 87% coverage. Gold is the World Bank November monthly average. A December check does not make it a daily price. The calendar verifies stored outcomes independently of who triggered them.

Checks covered both home and calendar pages in Spanish and English, light and dark themes, keyboard controls and five Chromium viewport sizes. Physical devices remain untested. Keep the repository private and review [source rights](research/PRODUCER_NATIVE_MIGRATION_20261228.md) before redistribution. To roll back, restore saved v81 without changing D1.

The authoritative deployed application is mirrored in [sites-current](sites-current/); [the source sync manifest](sites-current/SOURCE_SYNC_MANIFEST.json) enumerates 777 files by Git blob hash (v83). This repository remains private. The prior versions are retained in Git and Sites. No GitHub Actions ingestion or deployment has been enabled.

- [Reliability calendar](https://brange.jimblogic.chatgpt.site/es/estado-datos#reliability): on 30 December, 23/28 verified windows, 20 before 06:00, 5 consecutive and 5 missing records.
- [Historical weekly comparison](https://brange.jimblogic.chatgpt.site/es/?compare=week#daily-brief-title): same-method reconstruction of Dec 21 = 50/100 at 87%, Dec 28 = 51/100 at 87%; exact change +1.08046 points. Switch language or use back/forward without losing the comparison.
- [Independent arithmetic reproduction](verification/README.md): 16/16 score outputs agree, 8/8 independent Python tests, stored public data fixture.
- [Source review](sites-current/docs/RELIABILITY_REVIEW_20261228.md) and [operational gaps](verification/operational-gaps-2026-12-28.md). [Bitcoin public reference](https://brange.jimblogic.chatgpt.site/es/bitcoin) is distinct from withheld historical BTC data.

- [Historical laboratory (ES)](https://brange.jimblogic.chatgpt.site/es/laboratorio-historico) · [EN](https://brange.jimblogic.chatgpt.site/en/historical-lab): 323 retrospective monthly cutoffs, 131 scorable, 192 withheld. Nine ABCM files and native observations total 60,154. No runtime link to ABCM and no change to real editions or live model.
- [Historical lab methodology, data provenance and limits](sites-current/docs/HISTORICAL_LAB_20261228.md). The [independent verifier](sites-current/scripts/verify-historical-lab.py) checked all 3,230 signal entries and 5,491 date/value pairs; exact-decimal composites match. 56 historical one-point labour rounding differences remain disclosed. INDPRO display now distinguishes reference bases.
- [v81 full offline release gate](sites-current/evidence/history-lab/release-gate.json): 335/335 Site tests, eight independent public-score tests, all 323 monthly outcomes, deterministic report regeneration, clean typecheck/lint/build and synthetic unchanged-state readback. [Browser evidence](sites-current/evidence/history-lab/browser-qa.json): desktop 1363 CSS px and local 320/390/768 CSS px embedded viewports; ES/EN, light/dark, CSV and direct comparison.
- [Live v81 checks](verification/live-v81-checks.json): 16 HTTP 200, one intended restricted 503; raw series, derived values and public model/coverage equal the preceding edition (51/100, 87%, 16,241 observations). Next ordinary daily check remains pending.

### Separate research (not deployed)

- [2008–2009 ALFRED vintage pilot](research/ALFRED_VINTAGE_PILOT_20261228.md): four dates, four coverage variants and 16 independently matching research outcomes; up to 81% using explicit derived equivalents. No raw vendor data stored or imported.
- [Producer-native source resilience and rights roadmap](research/PRODUCER_NATIVE_MIGRATION_20261228.md): map all sixteen public series, note DDP retirement, migration gates and prospective historical validation. No source or licensing policy is changed by this research.

- [Synthetic labour rounding review](research/LABOUR_ROUNDING_REVIEW_20261228.md): exhaustive arithmetic counterexample and versioned remediation proposal, no production formula change.
- [Archive rights separation](research/ARCHIVE_RIGHTS_REVIEW_NOTE_20261228.md): cross-project publication-policy difference requires review, not a basis for silent archive changes.

### Release record

| Sites version | Source commit | Scope |
|---|---|---|
| 73 | `a81be5f6c858f764220eacc827c2af685a973d17` | Independent Bitcoin reference |
| 74 | `2ae38a768613530c87eecc8c83f1197be5784449` | Bilingual reading panels and index breakdowns |
| 75 | `d43851b00a91d1e0738d919413e64af58d9fcadc` | Madrid-date edition comparison, mobile navigation |
| 76 | `098f887aca5a66a88e9b8945eedefcb7f8af25cf` | Daily verification window and catalog |
| 77 | `787f33e6631cf1599eb3c2aa83dbc2677fc561fe` | 28-day reliability and public historical reconstruction |
| 78 | `d492e0162ed6fa757845c27c677c27d096b07def` | Persistent comparison URL, weighted attribution and refined calendar |
| 79 | `49cfd933f18a43d5970131b3879e65ed56c2bb93` | CFSEC survey freshness and unchanged-edition health correction |
| 80 | `0fdc12372019949e16a8318394770c64418c5b42` | Durable verification parity, strict fallback equivalence, archived predecessor independence and repeatable release gate |
| 81 | `3b9b30af9830162ae7b8f78132a4d52a5e0a7a95` | Retrospective historical lab, independent arithmetic and release drift gate; no live index changes |
| 82 | `8ffe4d0979b98426bdddd9216357e650bfa09386` | Separate daily closure and current edition verification. No change to providers, history or schedule. |
| 83 | `9b0c81737d73d2c5414aea04a3523a39a8e8c413` | Bilingual privacy disclosure and beta metadata; no changes to data, model, schedule or indexing policy. |

### v80 resilience and release gate

- [Roundtable and durable controls](sites-current/docs/LONG_TERM_RESILIENCE_20261228.md): shared proof validation for public calendar, banner and owner state; exact-edition freshness; strict overlap for equivalent market fallbacks; no live ABCM dependency on native outage. Existing derived chart IDs and historical archive remain intact.
- [Repeatable release gate](sites-current/docs/RELEASE_GATE.md): `cd sites-current && npm run release:check` with locked dependencies. **322/322 tests + 8/8 independent arithmetic checks**, typecheck, lint, production build and synthetic SQLite unchanged readback (0 provider calls, 0 writes). [Gate record](verification/release-gate-v80-2026-12-28.json).
- [Live v80 readback](verification/live-v80-checks.json): 20 HTTP 200, one intended restricted-spot 503; all 16,241 observations and scores equal v79, public 51/100 at 87%, 21/28 verified windows. Owner-native 05:02:40 Madrid closure remains verified. No new collection or scheduler changes. First actual closure with v80 is pending.

### v79 Verification 28 December 2026

306/306 source tests, TypeScript, lint and Worker build passed. 20 public routes returned HTTP 200; restricted old spot returned the expected unavailable 503. At desktop viewport 1363px, verified both languages, light/dark, no document overflow, calendar and underlying evidence; relative and custom comparison, direct links, back/forward and language preservation. Physical devices and mobile browser widths not verified in this pass. v78 public payload matched v76 bytes exactly. v79 corrected contextual health without modifying a raw observation or score: all 16,241 observations match, all 16 score outputs match, 51/100 at 87%, and the canonical series SHA-256 matches `b804a11f1520df281c02a95f65711a3067d5dea05e6e65dd4039ddb556dc53ef`. Public health now shows 16/16 available series rather than 15/16; the [official FRED CFSEC survey](https://fred.stlouisfed.org/series/CFSBCACTIVITYMFG) confirms the December point was published on Dec 22. The four restricted catalog series remain excluded. No fresh collection was initiated.

Reproduce from `sites-current/` with Node 24, pinned pnpm lockfile and `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. The [Sites source README](sites-current/README.md) explains data boundaries. [Final live v79 QA](verification/live-v79-checks.json), [v78 interface QA](verification/live-v78-checks.json) and independent [v79 arithmetic](verification/arithmetic-v79-2026-12-28.json) are separate repository-only evidence.

For the historical v79 release only, rollback targets were v79, v78, v77 or v76, without resetting stored data. Historic pre-import and v73 backups remain available. The first post-release check was pending at the time of this v79 record. Private native status reports S&P/VIX degraded and the durable Bitcoin spot quote stale (15-minute SLO); historical BTC is a distinct metric and its recovery remains to be verified. Redistribution restrictions are unchanged.
