# R95 · Disposable migration and rollback rehearsal
[Español](MIGRATION_REHEARSAL_R95.es.md)

Research specimen only, on R94 head `9e476f8713cc8c4fdad0bef3c3622864dd52daab`. No automatic migration or production database access. The existing R92 schema is reused exactly; neither the model nor live data, routes or schedule changes.

## Sequence
1. Compare schema and native data with an independent preserved reference. Stop active writers, including unresolved/expired lease owners and running attempts of any mode. No automatic cleanup.
2. Forward: six additive DDL statements plus an in-transaction zero-row quiescence guard. No IF NOT EXISTS or silent partial-schema repair. Native records and indexes remain unchanged.
3. Before activation, require a canonical UTC stamp; reject attempts touching or after activation, malformed attempt clocks, unresolved ownership, running attempts or existing receipts. Record an independent activation **intent before issuing** the transaction; uncertainty is not permission to roll back. The DB marker is created atomically, never backfills older receipts.
4. Only an independently known never-activated environment may attempt schema rollback: a transaction-local abort predicate requires no activation, no reserved or committed receipts, and quiescence. Then drop only the three research objects (tables and explicitly named index; table-owned indexes disappear with the tables). Exact schema and data must match the preserved reference.
5. After activation or uncertain intent, stop automatic writes and keep evidence; do not remove activation/receipts or return to an earlier reader that might report new evidence as legacy temporal. An operational disable/halt is not a destructive schema rollback. An unexpected result or missing acknowledgement requires independent investigation and readback, not a retry or claim.

`FixtureWitness` and the D1 harness witness are deliberately local state simulations. They are **not durable or authenticated external witnesses**. A future real plan must bind independent preserved activation history, schema fingerprints, backups, exact account/binding identity, operator authorization and recovery procedures. Mutable DB contents alone cannot prove that activation and all receipts have never been deleted. Failure injection does not prove power-loss or hosted behavior.

## Local results
- Python SQLite: 16/16 tests, including every interruption of the seven forward and four rollback statements, preactivation forward/rollback exact roundtrip, partial schema/duplicate forward, quiescence, malformed/boundary clocks, activation alone, reserved and committed receipt, and unknown or activation-intended independent witness. Test fixtures assert whole schema/table state before and after denied operations.
- Workerd/Miniflare D1: 16 scenarios, 26 checked groups, seven forward statements and four rollback statements. Real local D1 batch includes additive DDL and in-transaction failure injection; five-statement R92 writer committed and exact digest readback verified. Existing native rows preserved during forward/activation; schema/data exact on denied operations and roundtrip.
- No hosted migration, external witness, backup restoration or production cutover validated.

Reproduce from repository root:
```sh
(cd research/prospective-integrity/writer && python3 -B -m unittest -v test_migration_rehearsal)
(cd sites-current && node research/prospective-integrity/migration-workerd.mjs)
```
The second command uses the existing locked project Wrangler dependency in this checkout. No remote credentials.

Separate local backup API supplement: two tests in `test_backup_rehearsal.py` compare exact dumps and integrity checks after restoring disposable SQLite copies, including refusal of rollback on a marked restored copy. Hosted backup and restoration are still unverified.
