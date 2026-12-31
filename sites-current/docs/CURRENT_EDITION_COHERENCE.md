# Current-edition coherence

[Español](CURRENT_EDITION_COHERENCE.es.md) · [Release gate](RELEASE_GATE.md)

A historical edition is a frozen record; its latest verification is not. A new manual edition must not borrow a previous edition's proof, a fresh check of the same edition must not wait for an old cache entry, and losing the native store cannot justify showing a cached current score.

```mermaid
flowchart TD
    A["Current request"] --> B["Read durable native snapshot and exact proof"]
    B --> C{"Native readback valid?"}
    C -->|Yes| D["Adapt validated immutable input (bounded content-hash memo)"]
    D --> E["Apply this request's proof and cutoff"]
    E --> F["Home / cycle / monitor / comparison / current API"]
    C -->|No| G["Historical fallback or unavailable"]
    G --> H["Withhold current score and check"]
    F --> I["Current HTTP: no-store; exact fresh validator"]
    J["Pinned historical edition"] --> K["Unchanged archive/cache policy"]
```

| Transition | Expected current behavior |
|---|---|
| New manual edition, no exact proof | Withheld composite on the new edition; never reuse an old score. |
| A valid check of the same saved edition arrives | The next authoritative read uses that new evidence without a 300-second view TTL. |
| A later attempt fails | A still-valid prior exact proof may remain usable; the failed attempt does not create a new check. |
| Exact proof age reaches 36 hours, then exceeds it | Eligibility at the boundary, withheld immediately beyond it. |
| Two distinct snapshot rows share one exact timestamp | Do not accept the timestamp as uniquely identifying an edition; withhold current score/proof and historical comparison. |
| Native data unavailable or invalid | No current score certified. Public permitted archived observations may remain available; macro API can return 503. |

**Implementation.** A request carries its own native readback, exact proof and projection clock; a macro page uses it for both the index and monitor. Historical comparison uses the captured current proof rather than rerunning that lookup. A bounded four-entry per-binding adaptation memo is content-addressed, including all validation-relevant input fields; it contains no proof or mutable current view and refuses reuse after clock rewind. Archive-ID existence memoization is separate and does not authorize a score. A calendar-date optimization caches only canonical timestamps and rechecks the cutoff every call.

The current data, native macro, comparison and unpinned signal endpoints use `Cache-Control: no-store`. Current JSON content validators are assessed only after a fresh read and projection. An exact unchanged tag can return 304; a stale tag receives a new representation. The current helper does not use a wildcard as an identity validator. Pinned historical routes keep their existing cache behavior and permissions.

The already-rendered page is not a continuous live stream. Comparison interactions revalidate, reject incompatible current proof or score and offer an explicit reload instead of mixing readings. An independent request that arrives during a real database transition may observe a different durable state; this is not a claim of atomicity across arbitrary concurrent requests or of zero browser back-forward cache behavior.

## Reproduce

From `sites-current/` with locked dependencies:

```sh
node --import ./tests/loader.mjs --test   tests/cache-transition-coherence.test.mjs   tests/current-route-render.test.mjs   tests/native-adaptation-memo.test.mjs   tests/date-validation-cache.test.mjs
npm run release:check
```

These synthetic LocalD1 tests do not start provider collection. The date/observation fixtures and model weights are not replaced. Performance should be compared cold and warm with the same fixtures, query counts and test scope; a previous 0-read warm cache was unsafe and is not an achievable correctness baseline by itself. Timings are local diagnostics, not a production latency guarantee.

An exact timestamp must match one durable snapshot row. This is an ambiguity guard, not a cryptographic binding of proof to contents: external mutation of a single stored row is outside the INSERT-only runtime contract and would require a separately designed content-bound proof. Daily-window closure counts still describe their own durable record; they are not current score eligibility.

The previous [transitional ABCM architecture](ABCM_SHARED_SOURCE.md) is a dated historical record.
