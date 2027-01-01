import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {LocalD1} from './d1-adapter.mjs';
globalThis.__brangeTestEnv??={};
const {projectReliability,readPublicReliability}=await import('../lib/public-reliability.ts');
const {ReliabilityCalendar}=await import('../components/reliability-calendar.tsx');
const now=Date.parse('2026-12-28T10:00:00.000Z');
const iso=(date,hour='04:02:00')=>date+'T'+hour+'.000Z';
const row=(date,overrides={})=>({
 mode:'daily',outcome:'published',started_at:iso(date,'04:01:00'),finished_at:iso(date,'04:03:00'),
 provider_checked_at:iso(date),snapshot_at:iso(date),snapshot_exists:1,...overrides,
});
const sum=r=>r.published+r.unchanged+r.incomplete+r.noRecord+r.pending;

test('28 Madrid windows include missing records and unchanged successes, not just snapshots',()=>{
 const r=projectReliability([
  row('2026-12-25'),row('2026-12-26',{outcome:'failed',snapshot_exists:0}),
  row('2026-12-27',{outcome:'unchanged',snapshot_at:iso('2026-12-25')}),
  row('2026-12-28',{mode:'recovery',started_at:iso('2026-12-28','06:01:00'),
   finished_at:iso('2026-12-28','06:03:00'),provider_checked_at:iso('2026-12-28','06:02:00'),snapshot_at:iso('2026-12-28','06:02:00')}),
 ],now);
 assert.equal(sum(r),28);assert.equal(r.verified,3);assert.equal(r.onTime,2);assert.equal(r.streak,2);
 assert.equal(r.incomplete,1);assert.equal(r.published,2);assert.equal(r.unchanged,1);assert.equal(r.noRecord,24);
 assert.equal(r.windows[0].date,'2026-12-01');assert.equal(r.windows.at(-1).date,'2026-12-28');
 assert.equal(r.windows.at(-2).latestEditionAt,iso('2026-12-25'));
});
test('successful labels lacking proof, out-of-order clocks, future completion and manual runs do not count',()=>{
 const bad=[
  row('2026-12-28',{snapshot_exists:0}),row('2026-12-28',{provider_checked_at:null}),
  row('2026-12-28',{snapshot_at:iso('2026-12-27')}),
  row('2026-12-28',{finished_at:iso('2026-12-28','04:01:30')}),
  row('2026-12-28',{finished_at:iso('2026-12-28','12:00:00')}),
  row('2026-12-28',{mode:'manual'}),
  row('2026-12-28',{started_at:iso('2026-12-28','12:00:00')}),
 ];
 const r=projectReliability(bad,now);
 assert.equal(r.verified,0);assert.equal(r.windows.at(-1).attempts,5);
 assert.equal(r.windows.at(-1).unverifiedAttempts,5);assert.equal(r.ignoredMalformed,1);
 assert.equal(r.incomplete,1);
});
test('retry does not inflate distinct windows; earliest valid check defines timeliness',()=>{
 const r=projectReliability([
  row('2026-12-28'),row('2026-12-28',{outcome:'unchanged',started_at:iso('2026-12-28','06:00:00'),provider_checked_at:iso('2026-12-28','06:01:00'),finished_at:iso('2026-12-28','06:02:00')}),
  row('2026-12-28',{outcome:'failed',snapshot_exists:0}),
 ],now);
 const w=r.windows.at(-1);
 assert.equal(r.verified,1);assert.equal(r.onTime,1);assert.equal(w.state,'published');
 assert.equal(w.verifiedAttempts,2);assert.equal(w.attempts,3);
 assert.equal(w.firstCompletedAt,iso('2026-12-28','04:03:00'));assert.equal(w.latestCheckedAt,iso('2026-12-28','06:01:00'));
});
test('an unfinished current window is pending; strict crossing of boundaries is not certified',()=>{
 const cross=row('2026-12-27',{started_at:iso('2026-12-28','03:59:00'),provider_checked_at:iso('2026-12-28','04:00:01'),finished_at:iso('2026-12-28','04:00:02'),snapshot_at:iso('2026-12-28','04:00:01')});
 const r=projectReliability([row('2026-12-26'),row('2026-12-27'),cross],now);
 assert.equal(r.windows.at(-1).state,'pending');assert.equal(r.windows.at(-2).attempts,2);assert.equal(r.windows.at(-2).unverifiedAttempts,1);
 assert.equal(r.streak,2);assert.equal(r.verified,2);
});
test('spring and autumn DST have correct 23/25 hour Madrid windows',()=>{
 for(const [clock,day,expected] of [['2026-03-30T08:00:00.000Z','2026-03-28',23],['2026-10-26T08:00:00.000Z','2026-10-24',25]]){
  const r=projectReliability([],Date.parse(clock));
  const w=r.windows.find(w=>w.date===day);
  assert.equal((Date.parse(w.until)-Date.parse(w.from))/3600000,expected);assert.equal(sum(r),28);
 }
});
test('SQLite read-back joins actual stored reference, excludes manual, performs one read and no writes',async()=>{
 const db=new LocalD1();
 try{
  globalThis.__brangeTestEnv.DB=db;
  db.db.prepare("INSERT INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)").run('private-id',iso('2026-12-28'),'daily','mixed','{}','{}','{}',iso('2026-12-28'));
  const insert=db.db.prepare('INSERT INTO macro_refresh_attempts VALUES (?,?,?,?,?,?,?,?)');
  for(const [id,data] of [['secret-good',row('2026-12-28')],['secret-fake',row('2026-12-27')],['secret-manual',row('2026-12-28',{mode:'manual'})]])
   insert.run(id,data.started_at,data.finished_at,data.outcome,data.mode,data.snapshot_at,data.provider_checked_at,'private-error');
  const r=await readPublicReliability(now);
  assert.equal(r.verified,1);assert.equal(r.incomplete,1);assert.equal(db.reads,1);assert.equal(db.writes,0);
  assert.doesNotMatch(JSON.stringify(r),/private|secret/);
 }finally{delete globalThis.__brangeTestEnv.DB;db.close();}
});
test('ledger read failure returns unavailable, never 28 missing windows',async()=>{
 globalThis.__brangeTestEnv.DB={prepare(){throw new Error('D1 failure')}};
 try{assert.equal(await readPublicReliability(now),null);}finally{delete globalThis.__brangeTestEnv.DB;}
});
test('ES and EN show explicit status, count and data link without colour-only semantics',()=>{
 const r=projectReliability([row('2026-12-28')],now);
 for(const l of ['es','en']){
  const html=renderToStaticMarkup(h(ReliabilityCalendar,{locale:l,data:r}));
  assert.match(html,/1\/28/);assert.match(html,/href="\/api\/reliability"/);
  assert.equal((html.match(/data-window-state=/g)||[]).length,28);
  assert.match(html,l==='es'?/Edición publicada/:/Edition published/);
  assert.match(html,l==='es'?/no por una huella criptográfica/:/not bound to a cryptographic content digest/);
  const empty=renderToStaticMarkup(h(ReliabilityCalendar,{locale:l,data:null}));
  assert.match(empty,/role="status"/);assert.doesNotMatch(empty,/0\/28/);
 }
});

test('fresh unchanged confirmation is bound to the exact older saved edition',async()=>{
 const {readVerifiedEditionCheck}=await import('../lib/public-reliability.ts');
 const db=new LocalD1();
 try{
  globalThis.__brangeTestEnv.DB=db;
  db.db.prepare("INSERT INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)").run('private-id',iso('2026-12-25'),'daily','mixed','{}','{}','{}',iso('2026-12-25'));
  const r=row('2026-12-28',{outcome:'unchanged',snapshot_at:iso('2026-12-25')});
  db.db.prepare('INSERT INTO macro_refresh_attempts VALUES (?,?,?,?,?,?,?,?)').run('secret',r.started_at,r.finished_at,r.outcome,r.mode,r.snapshot_at,r.provider_checked_at,null);
  assert.deepEqual(await readVerifiedEditionCheck(iso('2026-12-25'),now),{checkedAt:iso('2026-12-28'),editionAt:iso('2026-12-25'),outcome:'unchanged'});
  assert.equal(await readVerifiedEditionCheck(iso('2026-12-28'),now),null);
  assert.equal(db.writes,0);
 }finally{delete globalThis.__brangeTestEnv.DB;db.close();}
});

test('current open window after deadline is explicitly late, distinct from unreadable log',()=>{
 const r=projectReliability([],Date.parse('2026-12-28T10:00:00.000Z'));
 for(const locale of ['es','en']){
  const html=renderToStaticMarkup(h(ReliabilityCalendar,{locale,data:r}));
  assert.match(html,locale==='es'?/Plazo de las 06:00 superado/:/06:00 target missed/);
  assert.match(html,locale==='es'?/Registro consultado/:/Log read at/);
  const unreadable=renderToStaticMarkup(h(ReliabilityCalendar,{locale,data:null}));
  assert.doesNotMatch(unreadable,/06:00 target missed|Plazo de las 06:00 superado/);
 }
});
