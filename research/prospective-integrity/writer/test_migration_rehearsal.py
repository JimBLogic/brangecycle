"""SQLite in-memory only, exact schema and data readback."""
import sqlite3, unittest
from pathlib import Path
from migration_rehearsal import *
from writer_prototype import FIELDS,ATTEMPT_FIELDS,seal,params,execute

LEGACY='2027-01-01T04:02:00.000Z'
ACT='2027-01-02T03:59:00.000Z'
START='2027-01-02T04:00:00.000Z'
AT='2027-01-02T04:01:00.000Z'
FINISH='2027-01-02T04:02:00.000Z'
END='2027-01-02T04:30:00.000Z'
class Migration(unittest.TestCase):
 def setUp(self):
    self.db=sqlite3.connect(':memory:');self.db.row_factory=sqlite3.Row
    self.db.executescript(Path('base.sql').read_text())
    self.db.execute('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)',('legacy',LEGACY,'daily','mixed','{}','{}','{}',LEGACY))
    self.db.execute('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)',('legacy','2027-01-01T04:01:00.000Z','2027-01-01T04:03:00.000Z','published','daily',LEGACY,LEGACY,None))
    self.db.execute("INSERT INTO macro_refresh_control VALUES('shared',NULL,?,?)",(LEGACY,LEGACY))
    self.db.commit()
    self.w=FixtureWitness()
 def tearDown(self): self.db.close()
 def state(self):
    self.db.commit()
    schema=tuple(tuple(r) for r in self.db.execute("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name"))
    return (schema,tuple((r[1],tuple(tuple(x) for x in self.db.execute('SELECT * FROM "'+r[1]+'" ORDER BY 1'))) for r in schema if r[0]=='table'))
 def native(self):
    return tuple(tuple(tuple(r) for r in self.db.execute('SELECT * FROM '+x+' ORDER BY 1')) for x in ('macro_snapshots','macro_refresh_attempts','macro_refresh_control'))
 def refused(self,call):
    before=self.state()
    with self.assertRaises((sqlite3.DatabaseError,ValueError,RuntimeError)): call()
    self.assertEqual(self.state(),before)
 def test_forward_rollback_roundtrip(self):
    before=self.state();n=self.native()
    forward(self.db);self.assertEqual(self.native(),n);self.assertEqual(self.db.execute('SELECT COUNT(*) FROM macro_refresh_integrity_receipts').fetchone()[0],0)
    rollback(self.db,self.w);self.assertEqual(self.state(),before)
 def test_every_forward_interruption_atomic(self):
    for i in range(1,len(FORWARD)+1):
      with self.subTest(i=i): self.refused(lambda:forward(self.db,i))
 def test_every_rollback_interruption_atomic(self):
    forward(self.db)
    for i in range(1,len(ROLLBACK)+1):
      with self.subTest(i=i): self.refused(lambda:rollback(self.db,self.w,i))
 def test_forward_requires_quiescence(self):
    self.db.execute("UPDATE macro_refresh_control SET owner='unresolved'");self.refused(lambda:forward(self.db))
    self.db.execute("UPDATE macro_refresh_control SET owner=NULL")
    self.db.execute("INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES('run',?,'running','manual')",(START,));self.refused(lambda:forward(self.db))
 def test_malformed_legacy_clock_denied_activation(self):
    forward(self.db);self.db.execute("UPDATE macro_refresh_attempts SET started_at='0000-bad'");self.refused(lambda:activate(self.db,ACT,self.w))
 def test_double_forward_rejected_no_changes(self):
    forward(self.db);self.refused(lambda:forward(self.db))
 def test_partial_schema_no_automatic_repair(self):
    self.db.execute(FORWARD[0]);self.refused(lambda:forward(self.db))
 def test_inflight_activation_denied(self):
    forward(self.db);self.db.execute("INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES('run',?,'running','manual')",(START,))
    self.refused(lambda:activate(self.db,ACT,self.w));self.assertEqual(self.w.state,'activation-intended')
    self.db.execute("DELETE FROM macro_refresh_attempts WHERE id='run'");self.refused(lambda:rollback(self.db,self.w))
 def test_owner_activation_denied(self):
    forward(self.db);self.db.execute("UPDATE macro_refresh_control SET owner='unresolved'");self.refused(lambda:activate(self.db,ACT,self.w))
 def test_future_or_touching_attempt_activation_denied(self):
    forward(self.db);self.db.execute("UPDATE macro_refresh_attempts SET finished_at=? WHERE id='legacy'",(ACT,));self.refused(lambda:activate(self.db,ACT,self.w))
 def test_invalid_activation_clock_no_witness_change(self):
    forward(self.db);self.refused(lambda:activate(self.db,'broken',self.w));self.assertEqual(self.w.state,'never-activated')
 def test_activation_alone_forbids_rollback(self):
    forward(self.db);n=self.native();activate(self.db,ACT,self.w);self.assertEqual(n,self.native())
    self.refused(lambda:rollback(self.db,self.w));self.refused(lambda:rollback(self.db,FixtureWitness()))
 def test_reserved_receipt_without_activation_forbids_rollback(self):
    forward(self.db);self.db.execute("INSERT INTO macro_refresh_integrity_receipts VALUES('r',1,'legacy',?,?,NULL,NULL,'reserved')",(LEGACY,'0'*64))
    self.refused(lambda:rollback(self.db,self.w))
 def test_unresolved_owner_or_attempt_forbids_pre_activation_rollback(self):
    forward(self.db);self.db.execute("UPDATE macro_refresh_control SET owner='unresolved'");self.refused(lambda:rollback(self.db,self.w))
    self.db.execute("UPDATE macro_refresh_control SET owner=NULL")
    self.db.execute("INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES('run',?,'running','daily')",(START,));self.refused(lambda:rollback(self.db,self.w))
 def test_activation_witness_keeps_evidence_even_if_mutable_markers_gone(self):
    forward(self.db);activate(self.db,ACT,self.w);self.db.execute('DELETE FROM macro_refresh_integrity_activation')
    self.refused(lambda:rollback(self.db,self.w));self.refused(lambda:rollback(self.db,FixtureWitness('unknown')))
 def test_committed_receipt_and_safe_rejection(self):
    forward(self.db);activate(self.db,ACT,self.w)
    self.db.execute("UPDATE macro_refresh_control SET owner='owner',expires_at=?,next_allowed_at=?",(END,START))
    self.db.execute("INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES('owner',?,'running','daily')",(START,))
    row=dict(zip(FIELDS,['fresh',AT,'daily','mixed','{}','{}','{}',AT]))
    self.db.execute('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)',tuple(row.values()));self.db.commit()
    a=dict(zip(ATTEMPT_FIELDS,['owner',START,None,'running','daily',None,None,None]))
    self.assertEqual(execute(self.db,params('owner',row,'published',AT,FINISH,END,current_attempt=a,activation_at=ACT)),[1,1,1,1,0])
    self.assertEqual(self.db.execute("SELECT sha256 FROM macro_refresh_integrity_receipts WHERE attempt_id='owner'").fetchone()[0],seal(row))
    self.refused(lambda:rollback(self.db,self.w));self.refused(lambda:rollback(self.db,FixtureWitness()))
if __name__=='__main__':unittest.main()
