# R92 exact-row reader specimen
Synthetic and intentionally outside the active Sites app. No production reads,
migration, route wiring or live activation. On Node 22.13+:

    node --test research/prospective-integrity/reader/tests/prospective-snapshot-proof.test.mjs

The verifier consumes the existing temporal receipt verdict and the exact raw row
used for the response. A SHA-256 proof binds eight SQLite TEXT values in a
versioned ordered tuple before projection. The three stored JSON fields must parse,
have bounded nesting and total token count, and contain only Unicode scalar text
in keys and string values. Duplicate decoded keys in a single object are rejected.
Their original spelling, whitespace and string escapes are still hashed unchanged.
No Unicode normalization or model recalculation participates in the digest.
The eight raw text fields together must not exceed 1,900,000 UTF-8 bytes.
This applies before hashing or accepting an exact row, independently of the
canonical tuple's additional encoding overhead.

`readExactAttemptBundle(db, attemptId)` is the coherent evidence entry point.
It selects the attempt, exact snapshot row and relevant integrity context
within one SQLite statement, bounded to two rows so duplicate timestamps
cannot be accepted. A successful query with all snapshot columns NULL is
an explicitly missing row, not a proof; sparse or contradictory projections
and uncertain reads fail closed. These exact bytes are for server-side
composition only and must not be forwarded in public metadata. The separate
row/context helpers remain for isolated controls and do not provide this
single-statement consistency guarantee.

Once an edition has a receipt or a successful attempt touching the activation
boundary, an older legacy receipt cannot verify it. A committed, matching seal
with a canonical attempt starting no earlier than the activation is required.
Absence of the activation or exact row, conflicts, duplicates, malformed proof
or lookup errors fail closed when prospective evidence is present. If every
independent marker is removed, this local contract cannot detect simultaneous loss.
This is content binding, not a signature, external notarization or a full audit
of the predecessor chain. A dynamically recovered multi-row view is not eligible
for an exact-row badge.

The fixture uses Node SQLite and ordinary WebCrypto SHA-256. It does not establish
transaction parity in Cloudflare D1 or verify production surfaces.
