"""Synthetic SQLite-only transaction specimen; not a production migration."""
import hashlib
import json
import math
import sqlite3
from datetime import datetime, timedelta, timezone, time
from zoneinfo import ZoneInfo

SCHEMA = """
CREATE TABLE macro_refresh_integrity_activation (
 id INTEGER PRIMARY KEY CHECK(id=1),
 activated_at TEXT NOT NULL
);
CREATE TABLE macro_refresh_integrity_receipts (
 attempt_id TEXT PRIMARY KEY NOT NULL,
 version INTEGER NOT NULL CHECK(version=1),
 snapshot_id TEXT NOT NULL,
 snapshot_at TEXT NOT NULL,
 sha256 TEXT NOT NULL CHECK(length(sha256)=64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
 previous_attempt_id TEXT NULL,
 previous_sha256 TEXT NULL,
 state TEXT NOT NULL CHECK(state IN ('reserved','committed')),
 CHECK((previous_attempt_id IS NULL AND previous_sha256 IS NULL) OR
       (previous_attempt_id IS NOT NULL AND previous_sha256 IS NOT NULL
        AND length(previous_sha256)=64 AND previous_sha256 NOT GLOB '*[^0-9a-f]*'))
);
CREATE INDEX macro_refresh_integrity_receipts_at ON macro_refresh_integrity_receipts(snapshot_at);
CREATE INDEX macro_refresh_integrity_attempts_at ON macro_refresh_attempts(snapshot_at);
CREATE UNIQUE INDEX macro_refresh_integrity_receipts_predecessor
 ON macro_refresh_integrity_receipts(previous_attempt_id) WHERE previous_attempt_id IS NOT NULL;
CREATE UNIQUE INDEX macro_refresh_integrity_receipts_root
 ON macro_refresh_integrity_receipts((1)) WHERE previous_attempt_id IS NULL;
"""
FIELDS = ("id","requested_at","refresh_mode","regime","scores_json","metrics_json","provenance_json","created_at")
def _scalar_text(value):
    if not isinstance(value, str):
        raise ValueError("not a raw text field")
    try:
        # UTF-16 code units match the Web/JS allocation contract.
        return len(value.encode("utf-16-le")) // 2
    except UnicodeEncodeError as error:
        raise ValueError("invalid Unicode scalar text") from error


def _unique_pairs(pairs):
    out={}
    for key,value in pairs:
        _scalar_text(key)
        if key in out:
            raise ValueError("duplicate decoded JSON key")
        out[key]=value
    return out


def _reject_constant(_value):
    raise ValueError("invalid JSON numeric constant")


def _json_text(source, budget):
    try:
        parsed=json.loads(source,object_pairs_hook=_unique_pairs,parse_constant=_reject_constant)
        stack=[(parsed,0)]
        while stack:
            value,depth=stack.pop()
            budget[0]-=1
            if budget[0]<0:
                raise ValueError("JSON token budget exceeded")
            if isinstance(value,dict):
                if depth>=64:
                    raise ValueError("JSON nesting exceeds 64")
                for key,child in value.items():
                    budget[0]-=1
                    if budget[0]<0:
                        raise ValueError("JSON token budget exceeded")
                    stack.append((child,depth+1))
            elif isinstance(value,list):
                if depth>=64:
                    raise ValueError("JSON nesting exceeds 64")
                stack.extend((child,depth+1) for child in value)
            elif isinstance(value,str):
                _scalar_text(value)
            elif type(value) in (float,int):
                if not math.isfinite(float(value)):
                    raise ValueError("JSON number cannot be represented as finite")
    except (RecursionError,OverflowError,UnicodeEncodeError) as error:
        raise ValueError("malformed or excessive JSON") from error


def seal(row):
    fields=[row[k] for k in FIELDS]
    units=sum(map(_scalar_text,fields))
    if units>2*1024*1024 or sum(len(value.encode("utf-8")) for value in fields)>1_900_000 or any(not 0<_scalar_text(row[k])<=256 for k in ("id","refresh_mode","regime")):
        raise ValueError("row bounds exceeded")
    stamp(row["requested_at"])
    stamp(row["created_at"])
    budget=[300_000]
    for key in ("scores_json","metrics_json","provenance_json"):
        _json_text(row[key],budget)
    payload=json.dumps(["brange-snapshot-v1",*fields],separators=(",",":"),ensure_ascii=False).encode("utf-8")
    if len(payload)>4*1024*1024:
        raise ValueError("digest payload bounds exceeded")
    return hashlib.sha256(payload).hexdigest()

RECEIPT_FIELDS=("attempt_id","version","snapshot_id","snapshot_at","sha256","previous_attempt_id","previous_sha256","state")
ATTEMPT_FIELDS=("id","started_at","finished_at","outcome","mode","snapshot_at","provider_checked_at","error_code")

def conjunction(terms):
    if not terms:
        return "1"
    if len(terms)==1:
        return f"({terms[0]})"
    half=len(terms)//2
    return f"({conjunction(terms[:half])} AND {conjunction(terms[half:])})"

def exact(alias, prefix, fields=FIELDS):
    return conjunction([f"{alias}.{k} IS :{prefix}_{k} COLLATE BINARY" for k in fields])

def stamp(value):
    dt=datetime.strptime(value,"%Y-%m-%dT%H:%M:%S.%fZ").replace(tzinfo=timezone.utc)
    if dt.isoformat(timespec="milliseconds").replace("+00:00","Z")!=value:
        raise ValueError("noncanonical clock")
    return dt

def window_end(start):
    local=start.astimezone(ZoneInfo("Europe/Madrid"))
    day=local.date() if local.time()>=time(5) else local.date()-timedelta(days=1)
    return datetime.combine(day+timedelta(days=1),time(5),tzinfo=local.tzinfo).astimezone(timezone.utc)

def chronology(start, checked, finish, snapshot, created, outcome):
    t,c,f,s,r=map(stamp,(start,checked,finish,snapshot,created))
    if not(t<=c<=f<window_end(t) and s<=c and s<=r<=f and
           ((outcome=="published" and s==c) or (outcome=="unchanged" and r<=c))):
        raise ValueError("invalid prospective chronology")


# A scalar subquery that finds no row returns NULL, violating snapshot_id NOT NULL.
# The failing statement aborts the transaction instead of relying on post-batch
# result inspection or assuming a zero-change statement throws.
RESERVE = """
INSERT INTO macro_refresh_integrity_receipts
(attempt_id,version,snapshot_id,snapshot_at,sha256,previous_attempt_id,previous_sha256,state)
VALUES(:owner,1,
 (SELECT s.id FROM macro_snapshots s
  WHERE """ + exact("s","target") + """
    AND (SELECT COUNT(*) FROM macro_snapshots WHERE requested_at=s.requested_at)=1
    AND EXISTS(SELECT 1 FROM macro_refresh_attempts a
      CROSS JOIN macro_refresh_integrity_activation x
      WHERE x.id=1 AND x.activated_at=:activation_at AND a.id=:owner AND a.outcome='running'
      AND """ + exact("a","current_attempt",ATTEMPT_FIELDS) + """
      AND a.mode IN ('daily','recovery')
      AND a.started_at>=x.activated_at AND a.started_at<=:checked
      AND s.requested_at<=:checked AND :checked<=:finish
      AND s.created_at>=s.requested_at AND s.created_at<=:finish
      AND ((:outcome='published' AND s.requested_at=:checked) OR
           (:outcome='unchanged' AND s.created_at<=:checked)))
    AND EXISTS(SELECT 1 FROM macro_refresh_control c
      WHERE c.id='shared' AND c.owner=:owner AND c.expires_at>:finish)
    AND NOT EXISTS(SELECT 1 FROM macro_refresh_attempts marked
      WHERE marked.mode IN ('daily','recovery') AND marked.outcome IN ('published','unchanged')
      AND (marked.started_at>=:activation_at OR marked.finished_at>=:activation_at)
      AND NOT EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts existing
        WHERE existing.attempt_id=marked.id AND existing.version=1 AND existing.state='committed'
        AND existing.snapshot_at=marked.snapshot_at))
    AND (
      (:predecessor_attempt_id IS NULL AND :predecessor_hash IS NULL AND NOT EXISTS
        (SELECT 1 FROM macro_refresh_integrity_receipts WHERE state='committed'))
      OR EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts p
        JOIN macro_refresh_attempts a ON a.id=p.attempt_id
        JOIN macro_snapshots old ON old.id=p.snapshot_id
        WHERE p.attempt_id=:predecessor_attempt_id AND p.state='committed' AND p.version=1
          AND p.sha256=:predecessor_hash AND p.snapshot_at=old.requested_at
          AND """ + exact("p","prior_receipt",RECEIPT_FIELDS) + """
          AND """ + exact("a","prior_attempt",ATTEMPT_FIELDS) + """
          AND a.outcome IN ('published','unchanged') AND a.finished_at<=:current_attempt_started_at
          AND a.snapshot_at=p.snapshot_at
          AND (SELECT COUNT(*) FROM macro_snapshots WHERE requested_at=old.requested_at)=1
          AND """ + exact("old","previous") + """
          AND NOT EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts q
              WHERE q.state='committed' AND q.previous_attempt_id=p.attempt_id)
          AND (SELECT COUNT(*) FROM macro_refresh_integrity_receipts tip
               WHERE tip.state='committed' AND NOT EXISTS
                (SELECT 1 FROM macro_refresh_integrity_receipts child
                 WHERE child.state='committed' AND child.previous_attempt_id=tip.attempt_id))=1)
    )
    AND NOT EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts existing
      WHERE existing.snapshot_at=s.requested_at AND
       (existing.snapshot_id<>s.id OR existing.sha256<>:target_hash OR existing.version<>1))
    AND NOT EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts
      WHERE state='reserved')
 ),
 :target_requested_at,:target_hash,:predecessor_attempt_id,:predecessor_hash,'reserved');
"""
FINISH = """
UPDATE macro_refresh_attempts SET outcome=:outcome,finished_at=:finish,
 snapshot_at=:target_requested_at,provider_checked_at=:checked,error_code=NULL
 WHERE id=:owner AND outcome='running'
 AND """ + exact("macro_refresh_attempts","current_attempt",ATTEMPT_FIELDS) + """
 AND EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts
   WHERE attempt_id=:owner AND state='reserved')
 AND EXISTS(SELECT 1 FROM macro_refresh_control
   WHERE id='shared' AND owner=:owner AND expires_at>:finish)
"""
RELEASE = """
UPDATE macro_refresh_control SET owner=NULL,expires_at=:finish,next_allowed_at=:cooldown
 WHERE id='shared' AND owner=:owner AND expires_at>:finish
 AND EXISTS(SELECT 1 FROM macro_refresh_attempts WHERE id=:owner
   AND finished_at=:finish AND outcome=:outcome
   AND snapshot_at=:target_requested_at AND provider_checked_at=:checked)
"""
COMMIT = """
UPDATE macro_refresh_integrity_receipts SET state='committed',
 snapshot_id=CASE WHEN
   EXISTS(SELECT 1 FROM macro_refresh_attempts WHERE id=:owner AND outcome=:outcome
     AND finished_at=:finish AND snapshot_at=:target_requested_at AND provider_checked_at=:checked
     AND started_at=:current_attempt_started_at AND mode=:current_attempt_mode AND error_code IS NULL)
   AND EXISTS(SELECT 1 FROM macro_refresh_control WHERE id='shared'
     AND owner IS NULL AND expires_at=:finish AND next_allowed_at=:cooldown)
   AND EXISTS(SELECT 1 FROM macro_snapshots s WHERE """ + exact("s","target") + """
     AND (SELECT COUNT(*) FROM macro_snapshots WHERE requested_at=s.requested_at)=1)
   THEN snapshot_id ELSE NULL END
 WHERE attempt_id=:owner AND state='reserved'
"""
# Final zero-change guard is intentional: if COMMIT made no change or any
# required final predicate fails, this conditional INSERT violates NOT NULL,
# rolling back the whole D1-equivalent batch before acknowledging anything.
ASSERT_COMMITTED = """
INSERT INTO macro_refresh_integrity_receipts
(attempt_id,version,snapshot_id,snapshot_at,sha256,previous_attempt_id,previous_sha256,state)
SELECT NULL,1,NULL,NULL,NULL,NULL,NULL,'committed'
WHERE NOT EXISTS(SELECT 1 FROM macro_refresh_integrity_receipts p
 WHERE p.attempt_id=:owner AND p.version=1 AND p.state='committed'
 AND p.snapshot_id=:target_id AND p.snapshot_at=:target_requested_at AND p.sha256=:target_hash
 AND p.previous_attempt_id IS :predecessor_attempt_id
 AND p.previous_sha256 IS :predecessor_hash
 AND EXISTS(SELECT 1 FROM macro_refresh_attempts WHERE id=:owner AND outcome=:outcome
     AND finished_at=:finish AND snapshot_at=:target_requested_at AND provider_checked_at=:checked
     AND started_at=:current_attempt_started_at AND mode=:current_attempt_mode AND error_code IS NULL)
 AND EXISTS(SELECT 1 FROM macro_refresh_control WHERE id='shared'
     AND owner IS NULL AND expires_at=:finish AND next_allowed_at=:cooldown)
 AND EXISTS(SELECT 1 FROM macro_snapshots s WHERE """ + exact("s","target") + """
     AND (SELECT COUNT(*) FROM macro_snapshots WHERE requested_at=s.requested_at)=1));
"""
def execute(db, binds, interrupt=None):
    """SQLite transaction analogue of one D1 batch, never a remote call."""
    with db:
        results=[]
        for i, sql in enumerate((RESERVE, FINISH, RELEASE, COMMIT, ASSERT_COMMITTED),1):
            cur=db.execute(sql, binds)
            results.append(cur.rowcount)
            if interrupt == i:
                raise RuntimeError("synthetic interrupt")
    # D1 returns meta after commit. This check is an acknowledgement check,
    # NOT a rollback mechanism; transactional predicates above do the latter.
    if results != [1,1,1,1,0]:
        raise RuntimeError("unexpected acknowledgement")
    return results

def params(owner,target,outcome,checked,finish,cooldown,previous_receipt=None,previous_row=None,
           previous_attempt=None,*,current_attempt,activation_at):
    # Application layer: strict UTC stamps, actual 05:00 Madrid/DST window,
    # monotonic attempt chronology, activation and captured proof metadata.
    if current_attempt["id"]!=owner or current_attempt["mode"] not in ("daily","recovery") or current_attempt["outcome"]!="running":
        raise ValueError("unexpected attempt state")
    if stamp(current_attempt["started_at"])<stamp(activation_at):
        raise ValueError("preactivation attempt")
    if any(current_attempt[k] is not None for k in ("finished_at","snapshot_at","provider_checked_at","error_code")):
        raise ValueError("running attempt already populated")
    chronology(current_attempt["started_at"],checked,finish,target["requested_at"],target["created_at"],outcome)
    if stamp(cooldown)<stamp(finish):
        raise ValueError("invalid cooldown")
    out={"owner":owner,"outcome":outcome,"checked":checked,"finish":finish,
         "cooldown":cooldown,"target_hash":seal(target),"activation_at":activation_at}
    out.update({"target_"+k:target[k] for k in FIELDS})
    out.update({"current_attempt_"+k:current_attempt[k] for k in ATTEMPT_FIELDS})
    if previous_receipt is not None:
        if previous_row is None or previous_attempt is None:
            raise ValueError("predecessor capture incomplete")
        if (seal(previous_row)!=previous_receipt["sha256"]
            or previous_receipt["snapshot_id"]!=previous_row["id"]
            or previous_receipt["snapshot_at"]!=previous_row["requested_at"]
            or previous_receipt["version"]!=1 or previous_receipt["state"]!="committed"
            or previous_attempt["id"]!=previous_receipt["attempt_id"]
            or previous_attempt["snapshot_at"]!=previous_row["requested_at"]
            or previous_attempt["mode"] not in ("daily","recovery")
            or previous_attempt["error_code"] is not None):
            raise ValueError("predecessor capture mismatch")
        if stamp(previous_attempt["started_at"])<stamp(activation_at) or stamp(previous_attempt["finished_at"])>stamp(current_attempt["started_at"]):
            raise ValueError("predecessor chronology mismatch")
        chronology(previous_attempt["started_at"],previous_attempt["provider_checked_at"],
                   previous_attempt["finished_at"],previous_row["requested_at"],
                   previous_row["created_at"],previous_attempt["outcome"])
    elif previous_row is not None or previous_attempt is not None:
        raise ValueError("unexpected partial predecessor")
    out.update({"predecessor_attempt_id":None if previous_receipt is None else previous_receipt["attempt_id"],
                "predecessor_hash":None if previous_receipt is None else previous_receipt["sha256"]})
    out.update({"previous_"+k:None if previous_row is None else previous_row[k] for k in FIELDS})
    out.update({"prior_receipt_"+k:None if previous_receipt is None else previous_receipt[k] for k in RECEIPT_FIELDS})
    out.update({"prior_attempt_"+k:None if previous_attempt is None else previous_attempt[k] for k in ATTEMPT_FIELDS})
    return out


def rollback_unactivated(db):
    """Destructive only in this isolated disposable SQLite research database."""
    db.execute("BEGIN IMMEDIATE")
    try:
        if (db.execute("SELECT COUNT(*) FROM macro_refresh_integrity_activation").fetchone()[0]
            or db.execute("SELECT COUNT(*) FROM macro_refresh_integrity_receipts").fetchone()[0]):
            raise ValueError("rollback refused: activation or receipt exists")
        db.execute("DROP INDEX macro_refresh_integrity_attempts_at")
        db.execute("DROP TABLE macro_refresh_integrity_receipts")
        db.execute("DROP TABLE macro_refresh_integrity_activation")
        db.commit()
    except Exception:
        db.rollback()
        raise
