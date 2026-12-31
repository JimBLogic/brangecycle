import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const native=new DatabaseSync(':memory:');
const migration=readFileSync('drizzle/0001_cute_trauma.sql','utf8');
native.exec(readFileSync('drizzle/0000_complete_loki.sql','utf8'));native.exec(migration);
function wrap(sql,params=[]){return {bind:(...args)=>wrap(sql,args),async all(){return {success:true,results:native.prepare(sql).all(...params)}},async first(){return native.prepare(sql).get(...params)??null},async run(){return {success:true,meta:native.prepare(sql).run(...params)}}};}
globalThis.__brangeTestEnv={DB:{prepare:sql=>wrap(sql),batch:async xs=>Promise.all(xs.map(x=>x.run()))}};
const {GET,POST}=await import('../app/api/macro/data/route.ts');
const {GET:health}=await import('../app/api/macro/health/route.ts');
const {default:Monitor}=await import('../lib/macro-core/app/monitor.tsx');
const {refreshScheduledMacro}=await import('../lib/macro-core/brange-scheduled.ts');
const {SOURCE_POLICY_VERSION}=await import('../lib/macro-core/lib/snapshot-policy.mjs');
const url='https://brangecycle.jimblogic.chatgpt.site/api/macro/data';
test('cold read never starts providers; only configured owner can write',async()=>{
 const originalFetch=globalThis.fetch; globalThis.fetch=()=>{throw new Error('ordinary read called a provider')};
 try{
  assert.equal((await GET(new Request(url))).status,503);
  assert.equal((await POST(new Request(url,{method:'POST'}))).status,403);
  globalThis.__brangeTestEnv.PRIVATE_JOBS_ENABLED='true';
  globalThis.__brangeTestEnv.MACRO_REFRESH_OWNER_ID='test-owner';
  assert.equal((await POST(new Request(url,{method:'POST'}))).status,403);
  assert.equal((await POST(new Request(url,{method:'POST',headers:{origin:'https://other.invalid','oai-authenticated-user-id':'test-owner'}}))).status,403);
  assert.equal(native.prepare('select count(*) as count from macro_refresh_attempts').get().count,0);
 }finally{globalThis.fetch=originalFetch;}
});
test('Brange D1 provides the same local edition to the API, health and full bilingual monitor',async()=>{
 const stamp=new Date(Date.now()-10000).toISOString(),day=stamp.slice(0,10);
 const series={m2:[{date:day,value:23456}]};
 // The public API and overview now share source validation. Provide a real
 // minimal native readback shape instead of bypassing metadata checks.
 const freshness=[{key:'m2',id:'M2SL',observedAt:day,last_success:stamp,last_attempt:stamp,status:'live',source:'api',error:null}];
 native.prepare('insert into macro_snapshots values (?,?,?,?,?,?,?,?)').run('integration',stamp,'daily','mixed-transition','{"composite":52,"money":55}',JSON.stringify({series,latest:{m2:series.m2[0]},freshness,bitcoin:{}}),JSON.stringify({sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),stamp);
 native.prepare('insert into macro_refresh_attempts values (?,?,?,?,?,?,?,?)').run('proof',stamp,stamp,'published','daily',stamp,stamp,null);
 const result=await GET(new Request(url)),data=await result.json(),status=await (await health()).json();
 assert.equal(result.status,200);assert.equal(data.requestedAt,stamp);assert.equal(status.editionAt,stamp);assert.equal(status.status,'AVAILABLE');
 assert.equal(data.series.m2[0].value,23456);
 assert.equal(data.editionVariant,'brange-public-beta-4');assert.equal(data.updateEvidence,undefined);
 assert.equal(status.freshness.lastCheckedAt,stamp);assert.equal(status.freshness.state,'checked');
 const {FreshnessStatus}=await import('../components/freshness-status.tsx');
 for(const [locale,heading] of [['es','Seis fuerzas'],['en','Six forces']]){
  const body=renderToStaticMarkup(createElement(Monitor,{locale,initialData:data,freshnessStatus:createElement(FreshnessStatus,{locale,check:status.freshness,editionAt:stamp,compact:true})}));
  for(const id of ['dashboard','signal-board-title','market-tape-title','six-forces','hard-assets','discrimination-title','normalized-title','correlation-title','ratio-title','return-tools','sources'])assert.ok(body.includes('id="'+id+'"'),id);
  const order=['monitor-hero-intro','regime-card','monitor-hero-operations','id="snapshot-status"'].map(marker=>body.indexOf(marker));
  assert.ok(order.every((pos,i)=>pos>=0&&(!i||pos>order[i-1])),order.join(','));
  assert.ok(body.includes(heading));assert.ok(!body.includes('https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/api/'));
 }
 assert.equal(native.prepare('select count(*) as count from editions').get().count,0);
});
test('overnight and prior-day events cannot start a second collection',async()=>{
 const later=Date.parse('2026-12-04T10:00:00Z');
 const noCall=()=>assert.fail('provider job must not start');
 assert.equal((await refreshScheduledMacro(Date.parse('2026-12-04T03:00:00Z'),url,noCall,later)).status,'OUTSIDE_WINDOW');
 assert.equal((await refreshScheduledMacro(Date.parse('2026-12-03T04:00:00Z'),url,noCall,later)).status,'OUTSIDE_WINDOW');
});
test('native pages accept a full stored edition without fetching ABCM',async()=>{
 const sample=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
 const stamp=new Date(Date.now()-10000).toISOString();
 native.prepare('delete from macro_snapshots').run();
 native.prepare('insert into macro_snapshots values (?,?,?,?,?,?,?,?)').run('full',stamp,'daily','mixed-transition','{}',JSON.stringify({series:sample.series,bitcoin:sample.bitcoin,freshness:sample.freshness}),JSON.stringify({...sample.provenance,sourcePolicyVersion:SOURCE_POLICY_VERSION}),stamp);
 native.exec('CREATE TABLE IF NOT EXISTS shared_source_editions (id TEXT PRIMARY KEY, source_at TEXT NOT NULL, payload_json TEXT NOT NULL)');
 const {readShared,sharedSnapshot}=await import('../lib/shared-source.ts');
 let outbound=0;const original=globalThis.fetch;globalThis.fetch=()=>{outbound++;throw new Error('must not fetch ABCM once Brange has an edition');};
 try{
  const store={db:globalThis.__brangeTestEnv.DB,readState:async()=>({edition:null,checks:[],run:null}),quote:async()=>null};
  const page=await readShared(store);
  assert.equal(page.provenance.mode,'BRANGE_NATIVE');
  assert.equal(page.provenance.sourceEditionAt,stamp);
  assert.equal(outbound,0);
  assert.equal((await sharedSnapshot(store,page.edition.id)).contentHash,page.edition.contentHash);
 }finally{globalThis.fetch=original;}
});
