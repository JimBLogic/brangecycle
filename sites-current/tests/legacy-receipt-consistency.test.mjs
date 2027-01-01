import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LocalD1} from './d1-adapter.mjs';

const env=globalThis.__brangeTestEnv={};
const {readPublicReliability,readVerifiedEditionCheck}=await import('../lib/public-reliability.ts');
const {readPublicFreshness}=await import('../lib/public-freshness.ts');
const {readRefreshEvidence,completedDaily}=await import('../lib/macro-core/db/refresh.ts');

const now=Date.parse('2026-12-28T10:00:00.000Z');
const start='2026-12-28T04:01:00.000Z', at='2026-12-28T04:02:00.000Z', finish='2026-12-28T04:03:00.000Z';

for(const [label,created,duplicate,expected] of [
 ['ordinary saved snapshot',at,false,true],
 ['two rows with same timestamp',at,true,false],
 ['replacement created after close','2026-12-28T05:30:00.000Z',false,false],
 ['created before its edition','2026-12-28T04:01:00.000Z',false,false],
 ['noncanonical creation timestamp','2026-12-28T04:02:31Z',false,false],
 ['valid persistence delay','2026-12-28T04:02:31.999Z',false,true],
 ['created at exact finish',finish,false,true],
 // A timestamp receipt cannot authenticate raw bytes. This control explicitly
 // records the remaining legacy limitation, rather than calling it fixed.
 ['same-clock content substitution remains unproven',at,false,true],
]){
 test('legacy receipt consistency: '+label,async t=>{
  const d=env.DB=new LocalD1();
  t.after(()=>{delete env.DB;d.close();});
  const insert=d.db.prepare('INSERT INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)');
  insert.run('original',at,'daily','mixed','{}','{}','{}',at);
  d.db.prepare('INSERT INTO macro_refresh_attempts VALUES (?,?,?,?,?,?,?,?)')
    .run('run',start,finish,'published','daily',at,at,null);
  if(label==='same-clock content substitution remains unproven'){
   d.db.prepare('DELETE FROM macro_snapshots').run();
   insert.run('replacement',at,'daily','mixed','{"composite":88}','{}','{}',at);
  }else if(created!==at){
   d.db.prepare('DELETE FROM macro_snapshots').run();
   insert.run('replacement',at,'daily','mixed','{}','{}','{}',created);
  }
  if(duplicate)insert.run('duplicate',at,'daily','mixed','{}','{}','{}',at);
  const original=d.db.prepare('SELECT * FROM macro_snapshots ORDER BY id').all();
  const calendar=await readPublicReliability(now);
  const edition=await readVerifiedEditionCheck(at,now);
  const freshness=await readPublicFreshness(now);
  const evidence=await readRefreshEvidence(now);
  const results=[calendar?.verified===1,Boolean(edition),freshness.state==='checked',completedDaily(evidence,now)];
  assert.deepEqual(results,[expected,expected,expected,expected],'all four readers must agree');
  assert.equal(d.writes,0,'reader performs no writes');
  assert.deepEqual(d.db.prepare('SELECT * FROM macro_snapshots ORDER BY id').all(),original);
 });
}

// An unchanged outcome must refer to a snapshot that already existed when
// providers were checked. Unlike a newly published row, it cannot be created
// between the verification clock and completion.
for(const [label,created,expected] of [
 ['original prior date','2026-12-27T04:02:00.000Z',true],
 ['one millisecond before check','2026-12-28T04:01:59.999Z',true],
 ['exactly at check',at,true],
 ['one millisecond after check','2026-12-28T04:02:00.001Z',false],
 ['at finish',finish,false],
 ['one millisecond after finish','2026-12-28T04:03:00.001Z',false],
]){
 test('unchanged receipt chronology: '+label,async t=>{
  const d=env.DB=new LocalD1();
  t.after(()=>{delete env.DB;d.close();});
  const older='2026-12-27T04:02:00.000Z';
  d.db.prepare('INSERT INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)').run('prior',older,'daily','mixed','{}','{}','{}',created);
  d.db.prepare('INSERT INTO macro_refresh_attempts VALUES (?,?,?,?,?,?,?,?)').run('run',start,finish,'unchanged','daily',older,at,null);
  const calendar=await readPublicReliability(now);
  const edition=await readVerifiedEditionCheck(older,now);
  const freshness=await readPublicFreshness(now);
  const evidence=await readRefreshEvidence(now);
  assert.deepEqual([calendar?.verified===1,Boolean(edition),freshness.state==='checked',completedDaily(evidence,now)],[expected,expected,expected,expected]);
  assert.equal(d.writes,0);
 });
}
