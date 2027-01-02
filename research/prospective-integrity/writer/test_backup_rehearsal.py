"""Local SQLite online backup API against disposable synthetic data only."""
import sqlite3, tempfile, unittest
from pathlib import Path
from contextlib import closing
from migration_rehearsal import forward, activate, rollback, FixtureWitness

ACT='2027-01-02T03:59:00.000Z'
class BackupRehearsal(unittest.TestCase):
 def test_backup_restore_before_activation(self):
    with tempfile.TemporaryDirectory() as directory:
      with closing(sqlite3.connect(':memory:')) as src, closing(sqlite3.connect(str(Path(directory)/'copy.sqlite'))) as backup:
        src.executescript(Path('base.sql').read_text()); src.execute("INSERT INTO macro_refresh_control VALUES('shared',NULL,?,?)",(ACT,ACT));src.commit()
        original=list(src.iterdump());src.backup(backup);forward(src)
        with closing(sqlite3.connect(':memory:')) as restored:
          backup.backup(restored);self.assertEqual(list(restored.iterdump()),original)
          self.assertEqual(restored.execute('PRAGMA integrity_check').fetchone()[0],'ok')
          forward(restored);rollback(restored,FixtureWitness());self.assertEqual(list(restored.iterdump()),original)
 def test_backup_after_activation_preserves_evidence(self):
    with tempfile.TemporaryDirectory() as directory:
      with closing(sqlite3.connect(':memory:')) as src, closing(sqlite3.connect(str(Path(directory)/'copy.sqlite'))) as backup:
        src.executescript(Path('base.sql').read_text());src.commit();forward(src);w=FixtureWitness();activate(src,ACT,w)
        marked=list(src.iterdump());src.backup(backup)
        with closing(sqlite3.connect(':memory:')) as restored:
          backup.backup(restored);self.assertEqual(list(restored.iterdump()),marked)
          self.assertEqual(restored.execute('PRAGMA integrity_check').fetchone()[0],'ok')
          with self.assertRaises((ValueError,sqlite3.DatabaseError)):rollback(restored,FixtureWitness())
          self.assertEqual(list(restored.iterdump()),marked)
if __name__=='__main__':unittest.main()
