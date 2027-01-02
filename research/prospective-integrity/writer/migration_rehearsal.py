"""Disposable R95 migration contract; never import into a production workload."""
from writer_prototype import SCHEMA, stamp

FORWARD_DDL = tuple(s.strip() for s in SCHEMA.split(";") if s.strip())
# Refuse unresolved leases, including expired owners; explicit cleanup would
# be separately reviewed. No automatic expiry or provider operation here.
QUIESCENT = """NOT EXISTS(SELECT 1 FROM macro_refresh_control WHERE owner IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM macro_refresh_attempts WHERE outcome='running')"""
# Additive DDL is also refused if existing writers are not quiescent; the
# fresh activation table makes this a transaction-local zero-row guard.
FORWARD_GUARD = f"""INSERT INTO macro_refresh_integrity_activation(id,activated_at)
 SELECT NULL,NULL WHERE NOT ({QUIESCENT})"""
FORWARD = (*FORWARD_DDL, FORWARD_GUARD)
# A failed scalar projection violates NOT NULL and aborts the transaction.
ACTIVATE = f"""INSERT INTO macro_refresh_integrity_activation(id,activated_at)
 SELECT 1, CASE WHEN {QUIESCENT}
 AND NOT EXISTS(SELECT 1 FROM macro_refresh_attempts
   WHERE started_at >= :at OR finished_at >= :at
     OR started_at IS NULL OR strftime('%Y-%m-%dT%H:%M:%fZ',started_at) IS NOT started_at
     OR (finished_at IS NOT NULL AND (strftime('%Y-%m-%dT%H:%M:%fZ',finished_at) IS NOT finished_at OR finished_at<started_at))
     OR (outcome IN ('published','unchanged') AND finished_at IS NULL))
 AND NOT EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts)
 THEN :at ELSE NULL END"""
# Use a failing INSERT, not a separately observed count, to place the guard
# inside the same transaction as the DDL. Allowed rollback inserts zero rows.
ROLLBACK_GUARD = f"""INSERT INTO macro_refresh_integrity_activation(id,activated_at)
 SELECT NULL,NULL WHERE NOT ({QUIESCENT})
 OR EXISTS(SELECT 1 FROM macro_refresh_integrity_activation)
 OR EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts)"""
ROLLBACK = (ROLLBACK_GUARD,
 "DROP INDEX macro_refresh_integrity_attempts_at",
 "DROP TABLE macro_refresh_integrity_receipts",
 "DROP TABLE macro_refresh_integrity_activation")

# Explicit *local simulation* of an independent, append-only activation witness.
# This object is NOT a durable external production control.
class FixtureWitness:
    def __init__(self, state="never-activated"):
        self.state=state
    def mark_intent(self):
        if self.state!="never-activated":
            raise ValueError("activation witness is not pristine")
        self.state="activation-intended"
    def mark_confirmed(self):
        if self.state!="activation-intended":
            raise ValueError("activation witness has no recorded intent")
        self.state="activation-confirmed"

def batch(db, statements, binds=None, interrupt=None):
    """DDL via individual execute in one transaction (not executescript)."""
    db.execute("BEGIN IMMEDIATE")
    try:
        for i, sql in enumerate(statements,1):
            db.execute(sql,binds or {})
            if interrupt==i:
                raise RuntimeError("synthetic interrupt")
        db.commit()
    except Exception:
        db.rollback()
        raise

def forward(db, interrupt=None):
    batch(db,FORWARD,interrupt=interrupt)

def activate(db, at, witness):
    stamp(at)
    witness.mark_intent() # outside the mutable DB transaction, fail closed
    batch(db,(ACTIVATE,),{"at":at})
    witness.mark_confirmed()

def rollback(db,witness,interrupt=None):
    if witness.state!="never-activated":
        raise ValueError("independent witness is active or uncertain")
    batch(db,ROLLBACK,interrupt=interrupt)
