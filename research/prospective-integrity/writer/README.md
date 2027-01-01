# Transaction specimen (isolated research only)

This folder is outside Sites runtime inputs and automatic Drizzle migrations. `base.sql` is a verbatim copy of the pre-existing macro schema from `sites-current/drizzle/0001_cute_trauma.sql`, included so the offline fixture can be run on its own. Run from this directory:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v
```

The proposed writer uses a single transaction with five statements:

1. Reserve proof with an insert whose snapshot ID is a scalar subquery and a NOT NULL constraint. The guard checks active lease owner, running daily/recovery attempt, activation, captured target row identity and exact raw content, unique timestamp, creation/check clocks, current predecessor identity/content and the absence of abandoned reservations or conflicting previous seals for the selected edition. Every post-activation daily/recovery successful attempt (start OR finish at/after activation) must have a matching committed receipt; otherwise new proof creation is blocked, even if all old receipts were deleted. A closure crossing activation is deliberately quarantined. No root recreation from timestamp evidence is permitted.
2. Finish the attempt, fenced by the same owner.
3. Release the control row, fenced by the same owner and completed attempt.
4. Finalize the reserved proof only when post-state predicates match. A failed predicate causes a NOT NULL constraint violation.
5. Assert committed state with an intentionally conditional failing INSERT if the expected state is missing. Its normal affected-row count is zero. This also detects an unexpected no-op finalization.

Expected acknowledgement vector: `[1, 1, 1, 1, 0]`. Checking counts after the transaction cannot undo writes; the SQL predicates and in-transaction assertions are the rollback mechanism. A caller must treat unexpected/missing acknowledgement as unconfirmed and perform independent readback before claiming success. Never retry by silently using historical timestamp proof.

The snapshot digest covers exact UTF-8 bytes of the versioned JSON string tuple containing all eight raw row fields. No reconstructed/public projection, normalization or generated score is hashed instead. The predecessor digest binds its snapshot bytes, not a fully authenticated append-log signature. The uniqueness constraints prevent roots/forks in writer-managed rows, not deliberate database rewriting.

Integration seams (not changed):
- `sites-current/lib/macro-core/db/runtime.ts`: expose exact row capture, not timestamp/Boolean only; do not attach row integrity to cross-row reconstructed data.
- `sites-current/lib/macro-core/app/api/data/route.ts`: return internal server candidate/readback metadata separately from public payload, for published and unchanged paths. Reject a raced row even when timestamp and public payload look identical.
- `sites-current/lib/macro-core/db/refresh.ts`: replace two-step successful finish/release with validated, activation-gated atomic D1 batch, maintaining existing failure/cooldown behavior and rejecting uncertain acknowledgements. D1 binding/result typing and raw row SHA-256 are separate requirements.

This Python standard-library fixture proves the listed SQLite statements on synthetic data and simulates failures. It does NOT prove Cloudflare D1/Wrangler behavior or production data integrity, and does NOT activate anything. It starts with a retained snapshot (so an interrupted original snapshot insertion can remain an orphan); such a row cannot acquire a prospective successful receipt merely from its timestamp. Moving snapshot creation inside the same batch would be a separate stronger design requiring route changes and new tests. Porting canonical timestamp/provider-window checks, explicit row-size bounds, UTF-16 validity, exact reader behavior for recovered history, pre-activation in-flight policy, D1 parameter limits, and independent post-write readback into the production TypeScript writer remain integration requirements. No claims are made about unseen Codex changes.

## Refined preflight and rollback

Preparation captures all eight raw target fields, and where a predecessor exists captures the complete predecessor receipt and all eight attempt fields, including clocks, mode, outcome and nullable predecessor links. SQL binds the captured values null-safely within the reservation transaction (not just the digest/ID). Current attempt and activation stamp are captured too. The Python application specimen validates canonical UTC stamps, timing order and the actual 05:00 Madrid boundary via standard-library zoneinfo (IANA time-zone data must be available). Tests include 23-/25-hour DST day boundaries. Exact previous raw snapshot hash admission for supported JSON and row sizes is implemented separately by the reader; this writer's hash is equivalent on admissible rows, not a duplicate admission validator.

The isolated `rollback_unactivated` function requires no existing transaction and acquires an immediate SQLite write transaction. It refuses to remove the research schema if either an activation row or any reservation/committed receipt exists. Only the empty preactivation tables and their explicitly named research index on the unchanged attempt table can be removed; base data remains intact. Production activation must independently establish that no active lease or in-flight attempt exists. A privileged actor deleting both all receipts and the activation marker cannot be ruled out from mutable storage alone; a production rollback gate therefore needs independent, preserved activation history, operator authorization and archival plan. Do not execute this research rollback against real storage.
