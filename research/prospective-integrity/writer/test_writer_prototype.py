import sqlite3
import json
import unittest
from pathlib import Path
from writer_prototype import SCHEMA,FIELDS,params,execute,rollback_unactivated,seal

T0='2027-01-02T03:59:00.000Z'
T1='2027-01-02T04:00:00.000Z'
T2='2027-01-02T04:01:00.000Z'
T3='2027-01-02T04:02:00.000Z'
T4='2027-01-02T04:03:00.000Z'
T5='2027-01-02T04:04:00.000Z'
T6='2027-01-02T04:05:00.000Z'
END='2027-01-02T05:00:00.000Z'

class Transaction(unittest.TestCase):
 def setUp(self):
    self.db=sqlite3.connect(':memory:')
    self.db.row_factory=sqlite3.Row
    self.db.executescript(Path('base.sql').read_text()+SCHEMA)
    self.db.execute('INSERT INTO macro_refresh_integrity_activation VALUES (1,?)',(T0,))
    self.start('owner',T1)
    self.target=self.row('snap',T2)
    self.db.commit()
    self.initial=self.capture_params('owner',self.target,'published',T2,T3,T4)
 def tearDown(self):
    self.db.close()
 def row(self,id,at):
    self.db.execute('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)',(id,at,'daily','mixed','{}','{}','{}',at))
    return dict(self.db.execute('SELECT * FROM macro_snapshots WHERE id=?',(id,)).fetchone())
 def start(self,owner,at):
    self.db.execute("INSERT INTO macro_refresh_control VALUES('shared',?,?,?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at,next_allowed_at=excluded.next_allowed_at",(owner,END,at))
    self.db.execute("INSERT INTO macro_refresh_attempts(id,started_at,outcome,mode) VALUES(?,?,'running','daily')",(owner,at))
 def capture_params(self,owner,target,outcome,checked,finish,cooldown,p=None,previous_row=None):
    current=dict(self.db.execute("SELECT * FROM macro_refresh_attempts WHERE id=?",(owner,)).fetchone())
    previous_attempt=None if p is None else dict(self.db.execute("SELECT * FROM macro_refresh_attempts WHERE id=?",(p["attempt_id"],)).fetchone())
    activation=self.db.execute("SELECT activated_at FROM macro_refresh_integrity_activation").fetchone()[0]
    return params(owner,target,outcome,checked,finish,cooldown,p,previous_row,previous_attempt,current_attempt=current,activation_at=activation)
 def binds(self):
    return self.initial
 def digest(self):
    self.db.commit()
    return tuple(tuple(tuple(r) for r in self.db.execute('SELECT * FROM '+x+' ORDER BY 1')) for x in ('macro_snapshots','macro_refresh_attempts','macro_refresh_control','macro_refresh_integrity_receipts'))
 def rejected(self,b=None,interrupt=None):
    before=self.digest()
    with self.assertRaises((sqlite3.IntegrityError,RuntimeError)):
        execute(self.db,self.binds() if b is None else b,interrupt)
    self.assertEqual(self.digest(),before)
 def prior(self):
    execute(self.db,self.binds())
    p=dict(self.db.execute("SELECT * FROM macro_refresh_integrity_receipts").fetchone())
    self.start('next',T4)
    self.db.commit()
    return p
 def test_writer_refuses_malformed_unicode_keys_and_nonfinite_decoded_numbers(self):
    for text in [r'{"\ud800":1}',r'{"bad":"\udc00"}',r'{"a":1,"\u0061":2}','{"n":1e309}','{"n":NaN}','{"n":Infinity}','{"broken":}',"["*65+"0"+"]"*65]:
        with self.subTest(text=text[:40]):
            before=self.digest()
            with self.assertRaises(ValueError): seal({**self.target,"metrics_json":text})
            self.assertEqual(self.digest(),before)
 def test_raw_utf8_budget_accounts_for_non_ascii(self):
    before=self.digest()
    with self.assertRaises(ValueError):
        seal({**self.target,"metrics_json":json.dumps({"v":"漢"*640000},ensure_ascii=False)})
    self.assertEqual(self.digest(),before)
 def test_escaped_unicode_valid_and_raw_spelling_remains_distinct(self):
    a=seal({**self.target,"metrics_json":r'{"emoji":"\ud83d\udfe0"}'})
    b=seal({**self.target,"metrics_json":'{"emoji":"🟠"}'})
    self.assertNotEqual(a,b)
 def test_published(self):
    self.assertEqual(execute(self.db,self.binds()),[1,1,1,1,0])
    row=self.db.execute('SELECT * FROM macro_refresh_integrity_receipts').fetchone()
    self.assertEqual(row['snapshot_id'],'snap')
    self.assertEqual(row['state'],'committed')
    self.assertIsNone(self.db.execute('SELECT owner FROM macro_refresh_control').fetchone()[0])
 def test_unchanged_new_receipt(self):
    previous=self.prior()
    b=self.capture_params('next',self.target,'unchanged',T5,T6,END,previous,self.target)
    self.assertEqual(execute(self.db,b),[1,1,1,1,0])
    self.assertEqual(self.db.execute('SELECT COUNT(*) FROM macro_snapshots').fetchone()[0],1)
 def test_rolled_back_at_every_statement(self):
    for i in range(1,6):
        with self.subTest(i=i): self.rejected(interrupt=i)
 def test_raced_content(self):
    self.db.execute("UPDATE macro_snapshots SET metrics_json='[]'")
    self.rejected()
 def test_duplicate_timestamp(self):
    self.row('other',T2)
    self.rejected()
 def test_missing_row(self):
    self.db.execute('DELETE FROM macro_snapshots')
    self.rejected()
 def test_expired_lease(self):
    self.db.execute('UPDATE macro_refresh_control SET expires_at=?',(T3,))
    self.rejected()
 def test_other_owner(self):
    self.db.execute("UPDATE macro_refresh_control SET owner='other'")
    self.rejected()
 def test_missing_activation(self):
    self.db.execute('DELETE FROM macro_refresh_integrity_activation')
    self.rejected()
 def test_pre_activation(self):
    self.db.execute('UPDATE macro_refresh_integrity_activation SET activated_at=?',(T2,))
    self.rejected()
 def test_zero_effect_attempt_update(self):
    self.db.executescript("CREATE TRIGGER skip_attempt BEFORE UPDATE ON macro_refresh_attempts BEGIN SELECT RAISE(IGNORE); END;")
    self.rejected()
 def test_zero_effect_release(self):
    self.db.executescript("CREATE TRIGGER skip_release BEFORE UPDATE ON macro_refresh_control BEGIN SELECT RAISE(IGNORE); END;")
    self.rejected()
 def test_zero_effect_finalize(self):
    self.db.executescript("CREATE TRIGGER skip_finalize BEFORE UPDATE ON macro_refresh_integrity_receipts BEGIN SELECT RAISE(IGNORE); END;")
    self.rejected()
 def test_raced_predecessor_bytes(self):
    p=self.prior()
    b=self.capture_params('next',self.target,'unchanged',T5,T6,END,p,self.target)
    self.db.execute("UPDATE macro_snapshots SET regime='mutated'")
    self.rejected(b)
 def test_predecessor_omission(self):
    self.prior()
    self.rejected(self.capture_params('next',self.target,'unchanged',T5,T6,END))
 def test_reserved_record_quarantine(self):
    self.db.execute("INSERT INTO macro_refresh_integrity_receipts VALUES ('interrupted',1,'snap',?, ?,NULL,NULL,'reserved')",(T2,'a'*64))
    self.rejected()
 def test_reseal_old_conflicting_digest(self):
    first=self.prior()
    next_row=self.row('second',T5)
    execute(self.db,self.capture_params('next',next_row,'published',T5,T6,END,first,self.target))
    latest=dict(self.db.execute("SELECT * FROM macro_refresh_integrity_receipts WHERE attempt_id='next'").fetchone())
    self.start('later',T6)
    self.db.execute("UPDATE macro_snapshots SET metrics_json='[]' WHERE id='snap'")
    altered=dict(self.db.execute("SELECT * FROM macro_snapshots WHERE id='snap'").fetchone())
    self.rejected(self.capture_params('later',altered,'unchanged',T6,T6,END,latest,next_row))
 def test_stale_predecessor(self):
    p=self.prior()
    execute(self.db,self.capture_params('next',self.target,'unchanged',T5,T6,END,p,self.target))
    self.start('later',T6)
    self.rejected(self.capture_params('later',self.target,'unchanged',T6,T6,END,p,self.target))

 def test_deleted_all_receipts_no_new_root(self):
    self.prior()
    self.db.execute("DELETE FROM macro_refresh_integrity_receipts")
    b=self.capture_params('next',self.target,'unchanged',T5,T6,END)
    self.rejected(b)

 def test_deleted_non_tip_receipt_blocks_reseal(self):
    p=self.prior()
    second=self.row('second',T5)
    execute(self.db,self.capture_params('next',second,'published',T5,T6,END,p,self.target))
    latest=dict(self.db.execute("SELECT * FROM macro_refresh_integrity_receipts WHERE attempt_id='next'").fetchone())
    self.start('later',T6)
    b=self.capture_params('later',self.target,'unchanged',T6,T6,END,latest,second)
    self.db.execute("DELETE FROM macro_refresh_integrity_receipts WHERE attempt_id='owner'")
    self.rejected(b)

 def test_changed_predecessor_receipt_fields(self):
    p=self.prior()
    b=self.capture_params('next',self.target,'unchanged',T5,T6,END,p,self.target)
    for sql in ("UPDATE macro_refresh_integrity_receipts SET state='reserved'",
                "UPDATE macro_refresh_integrity_receipts SET previous_attempt_id='different',previous_sha256='"+'b'*64+"'",
                "UPDATE macro_refresh_integrity_receipts SET version=2"):
        with self.subTest(sql=sql):
            # Synthetic damage fixture only. Ignore CHECK constraints for version corruption.
            self.db.execute("SAVEPOINT damage")
            self.db.execute("PRAGMA ignore_check_constraints=ON")
            self.db.execute(sql)
            self.db.execute("PRAGMA ignore_check_constraints=OFF")
            self.db.execute("RELEASE damage")
            self.rejected(b)
            self.db.execute("UPDATE macro_refresh_integrity_receipts SET state='committed',version=1,previous_attempt_id=NULL,previous_sha256=NULL")

 def test_changed_predecessor_attempt_clocks_and_fields(self):
    p=self.prior()
    b=self.capture_params('next',self.target,'unchanged',T5,T6,END,p,self.target)
    changes=(
        ("started_at",T2,T1), ("finished_at",T2,T3),
        ("provider_checked_at",T1,T2), ("mode","recovery","daily"),
        ("outcome","unchanged","published"), ("error_code","synthetic","ignored"))
    for field,new,old in changes:
        with self.subTest(field=field):
            self.db.execute("UPDATE macro_refresh_attempts SET "+field+"=? WHERE id='owner'",(new,))
            self.rejected(b)
            self.db.execute("UPDATE macro_refresh_attempts SET "+field+"=? WHERE id='owner'",(None if field=="error_code" else old,))

 def test_changed_current_attempt_clock(self):
    self.db.execute("UPDATE macro_refresh_attempts SET started_at=? WHERE id='owner'",(T2,))
    self.rejected()

 def test_cross_window_rejected_in_preparation(self):
    next_day='2027-01-03T04:00:00.000Z'
    with self.assertRaises(ValueError):
        self.capture_params('owner',self.target,'published',T2,next_day,next_day)

 def test_rollback_refuses_activation(self):
    before=self.digest()
    with self.assertRaises(ValueError): rollback_unactivated(self.db)
    self.assertEqual(self.digest(),before)

 def test_rollback_refuses_reserved_with_no_activation(self):
    self.db.execute("INSERT INTO macro_refresh_integrity_receipts VALUES ('interrupted',1,'snap',?, ?,NULL,NULL,'reserved')",(T2,'a'*64))
    self.db.execute("DELETE FROM macro_refresh_integrity_activation")
    self.db.commit()
    with self.assertRaises(ValueError): rollback_unactivated(self.db)

 def test_rollback_refuses_committed_with_no_activation(self):
    execute(self.db,self.binds())
    self.db.execute("DELETE FROM macro_refresh_integrity_activation")
    self.db.commit()
    with self.assertRaises(ValueError): rollback_unactivated(self.db)

 def test_rollback_pre_activation_only(self):
    self.db.execute("DELETE FROM macro_refresh_integrity_activation")
    self.db.commit()
    rollback_unactivated(self.db)
    self.assertEqual(self.db.execute("SELECT COUNT(*) FROM sqlite_master WHERE name LIKE 'macro_refresh_integrity_%'").fetchone()[0],0)
    self.assertEqual(self.db.execute("SELECT COUNT(*) FROM macro_snapshots").fetchone()[0],1)

 def test_cross_activation_in_flight_success_blocks_root(self):
    self.db.execute("INSERT INTO macro_refresh_attempts VALUES ('legacy','2027-01-02T03:58:00.000Z',?,'unchanged','daily',?,?,NULL)",(T0,T0,T0))
    self.rejected()

 def test_entirely_pre_activation_success_allows_first_root(self):
    legacy='2027-01-02T03:58:00.000Z'
    self.db.execute("INSERT INTO macro_refresh_attempts VALUES ('legacy',?,?,'unchanged','daily',?,?,NULL)",(legacy,legacy,legacy,legacy))
    self.assertEqual(execute(self.db,self.binds()),[1,1,1,1,0])

 def test_dst_window_chronology(self):
    from writer_prototype import stamp,window_end,chronology
    for start,end in [('2027-03-27T04:00:00.000Z','2027-03-28T03:00:00.000Z'),('2027-10-30T03:00:00.000Z','2027-10-31T04:00:00.000Z')]:
        with self.subTest(start=start):
            self.assertEqual(window_end(stamp(start)),stamp(end))
            with self.assertRaises(ValueError): chronology(start,start,end,start,start,"published")

if __name__=='__main__': unittest.main()
