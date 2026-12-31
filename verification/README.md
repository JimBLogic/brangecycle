# Independent public score verification

**Navigation / Navegación (v88):** [release evidence / evidencia de publicación](release-v88-2026-12-31.json) · [synthetic browser fixture (EN)](comparison-browser-fixture/README.md) · [fixture de navegador sintético (ES)](comparison-browser-fixture/README.es.md). The component fixture is separate from the independent arithmetic below. / El fixture de componentes es independiente de la aritmética que sigue.

This is a repository-only, offline audit harness. It is not part of the hosted Worker, does not call providers, and does not change model weights, source data, the daily schedule, or the database. The gzip fixture is the allowlisted public macro JSON actually read from the deployed site on 28 December 2026 at 12:07 UTC. Raw SHA-256 `dc2cf152bbe4d99d679bde62efba311dff8a37fa473374d9d37044b6d78e849b` matched the pre-deployment read exactly. No restricted series or private credentials included.

Reproduce with Python 3 (standard library only):

```sh
python verification/verify-public-score.py verification/fixtures/public-macro-2026-12-28.json.gz --as-of 2026-12-28T12:07:13.662967+00:00
python verification/test_verify_public_score.py -v
```

The independent decimal arithmetic reproduces the ten component labels/values (nine eligible, credit stress withheld), five pillar outputs, composite 51/100 and 87% weight. Integer-weight numerator 4,473 / 87 = 51.413793…; display rounds to 51. All 16 score outputs matched; 4/4 independent test cases passed (known fixture plus incorrect score, future observation and restricted series rejection).

[Arithmetic report](arithmetic-2026-12-28.json) · [live v78 checks](live-v78-checks.json) · [source review](../sites-current/docs/RELIABILITY_REVIEW_20261228.md).

The results establish arithmetic agreement for this dated input, not a claim that providers' measurements are independently verified, that the index is predictive, or that future editions will match. For every other edition use its own observations, public policy and explicit as-of time. A withheld edition is intentionally not a score.

## Exact-edition unchanged health integration (v79)

From the repository root:

```sh
cd sites-current
node --import ./tests/loader.mjs ../verification/test-unchanged-native-readback.mjs
```

[Recorded output](unchanged-native-readback.json) demonstrates the native read entry point with a synthetic older edition and valid later unchanged check, using a local SQLite database. Health goes from zero to 16 public eligible observations while leaving the edition timestamp and snapshot count unchanged; zero provider fetches and read-path writes. This is intentionally a synthetic integration result, not a live unchanged run.

[Final v79 live readback](live-v79-checks.json) and [independent v79 arithmetic](arithmetic-v79-2026-12-28.json) verify the survey health-only correction while preserving every permitted observation and score.

## Long-term repeatability

Run `npm run release:check` from `sites-current/` in the full mirror. See [the release gate contract](../sites-current/docs/RELEASE_GATE.md). Its full offline result includes this independent test suite and the synthetic SQLite readback. The original dated fixture and recorded reports remain immutable. The independent audit now also rejects non-numeric and out-of-domain observations, invalid date labels, duplicate JSON members, duplicate/unsorted series and non-finite constants, and recognizes a valid regional manufacturing survey within its reference month without treating incomplete M2 or CPI as fresh. Eight independent test cases pass; this is expanded validation of the same beta-4 method, not a recalculation of historical market observations. The release gate does not include live smoke checks or independently prove a scheduled closure.

## Historical visual asset navigation / Navegación de recursos visuales históricos

[Original v3 visual-assets record](../sites-current/docs/BRAND_ASSETS.md) / [Registro original de recursos visuales v3](../sites-current/docs/BRAND_ASSETS.md).

The historical record includes links that were only usable in its original authoring environment. The following repository-relative replacements resolve without changing the saved Sites source mirror or the assets themselves. They refer to v3, not necessarily the live site's current identity.

El registro histórico incluye enlaces que solo funcionaban en su entorno de creación original. Las siguientes rutas relativas al repositorio funcionan sin modificar la réplica de código fuente de Sites ni los recursos. Se refieren a v3, no necesariamente a la identidad actual del sitio publicado.

| Asset / Recurso | Repository path / Ruta en el repositorio |
| --- | --- |
| Dark logo / Logotipo oscuro | [logo-dark-v3.svg](../sites-current/public/logo-dark-v3.svg) |
| Light logo / Logotipo claro | [logo-light-v3.svg](../sites-current/public/logo-light-v3.svg) |
| Monochrome logo / Logotipo monocromo | [logo-mono-v3.svg](../sites-current/public/logo-mono-v3.svg) |
| Monogram / Monograma | [monogram-v3.svg](../sites-current/public/monogram-v3.svg) |
| Favicon | [favicon-v3.svg](../sites-current/public/favicon-v3.svg) |
| English sharing card / Tarjeta en inglés | [og-en-v3.png](../sites-current/public/og-en-v3.png) |
| Spanish sharing card / Tarjeta en español | [og-es-v3.png](../sites-current/public/og-es-v3.png) |
| Original image prompts / Indicaciones originales de imágenes | [image-prompts.json](../sites-current/assets/image-prompts.json) |
| Illustration hashes / Hashes de ilustraciones | [manifest.json](../sites-current/assets/manifest.json) |
| Vector identity hashes / Hashes de identidad vectorial | [brand-identity-v3.json](../sites-current/assets/brand-identity-v3.json) |

The v3 asset-check report referenced in the original document has no exact counterpart in the checked repository tree. It remains unresolved; no substitute evidence is asserted. / El informe de comprobación de recursos v3 al que alude el documento original no tiene un equivalente exacto en el árbol del repositorio comprobado. Sigue sin resolverse y no se presenta ninguna evidencia sustitutiva.

Repository paths checked / Rutas comprobadas: `3f671462301fe9c015fc6dc912aacbdeb7a2416d`.
