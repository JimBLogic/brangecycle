# Comparison navigation · URL and evidence must agree

[Español](COMPARISON_NAVIGATION.es.md) · [Current-edition coherence](CURRENT_EDITION_COHERENCE.md)

The overview comparison is a choice of a historical baseline for the **already displayed current edition**. It is not a new economic observation. In v87, rapid Back/Forward in the English overview could initially select the previous edition correctly, then revert to the weekly selection while the address remained unchanged. This was reproduced in a real desktop Chrome session; the current index and weight stayed unchanged. The Spanish control sequence passed. The internal router event order was not captured, so this is not an assertion that Vinext caused the issue.

```mermaid
flowchart TD
    A["URL / history / page restoration"] --> B["Allowlisted committed comparison"]
    C["Incomplete custom date"] --> D["Local draft; last committed period remains selected"]
    D -->|Valid past date| B
    B --> E{"SSR or fetched reading matches selection and current proof?"}
    E -->|Yes| F["Show baseline, dates and comparison"]
    E -->|No| G["Hide incompatible baseline; fetch with no-store"]
    G --> H{"Still latest selection and exact current proof?"}
    H -->|Yes| F
    H -->|No| I["Discard stale response or offer reload"]
```

- The browser address is authoritative for the committed comparison; SSR supplies its initial snapshot. Mounting a restored server tree with a stale comparison must reconcile to the actual address. Back/Forward, page restoration and the app's comparison-location event are observed without globally patching history.
- The selected control and visible baseline are keyed by choice, date and current edition/proof/model identity. An older response or remount must not show another period; a pending comparison hides the old baseline. Requests have an abort signal and are accepted only for the matching generation and evidence. No forced animation, polling or ingestion.
- A custom date is only committed when it is a valid day prior to the edition. While editing an incomplete or invalid date, the existing choice remains selected and its comparison stays unchanged. Previous edition has no date field and displays “Comparing…” when pending.
- Clicking an already selected valid period explicitly revalidates it without duplicating an identical history entry. Matched initial server data does not require a duplicate client request. If the current proof changes, the user must reload before mixing evidence.
- The language link observes the same location events; unrelated query parameters are not carried across locale changes.

## Reproduce

From the exact source checkout with its locked dependencies:

```sh
node --import ./tests/loader.mjs --test tests/comparison-controller.test.mjs tests/comparison-location.test.mjs tests/comparison-day.test.mjs tests/current-route-render.test.mjs
npm run release:check
```

The component-controller test uses the real component handlers with an isolated React dispatcher and in-memory browser/fetch services. It is a synthetic regression harness, not a browser runner. Verify Back/Forward and delayed responses separately in a real browser; confirm that locale, URL, selected control and displayed baseline agree after settling. Check an invalid custom draft; use the app's previous-period control; check missing/changed evidence. Narrow CSS fixtures are not a physical mobile device or a complete Site test.

No change to the scoring formulas, provider rights, model weights, historical reports, API contracts, stored data, collection schedule or date of a natural closure is implied by this navigation correction.
