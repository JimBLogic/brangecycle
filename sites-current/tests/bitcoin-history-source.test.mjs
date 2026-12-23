import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectBitcoinHistory,BTC_HISTORY_PROVIDER} from '../lib/macro-core/app/data/bitcoin-history.ts';
const day=86_400_000, now=Date.parse('2026-12-10T05:00:00Z');
const previous=(date,value=10)=>({date,value});
const payload=(...dates)=>({values:dates.map(date=>({x:Date.parse(date)/1000,y:20}))});
const json=(...dates)=>Response.json(payload(...dates));
const outage=(status,headers)=>new Response(null,{status,headers});
function harness(entries,health=[]){
 const calls=[];
 return {calls,deps:{health:()=>health,request:async(url,_init,policy)=>{
  calls.push({window:new URL(url).searchParams.get('timespan'),policy});
  const item=entries[calls.length-1];assert.ok(item,'unexpected fetch');
  if(item instanceof Error)throw item;return item;
 }}};
}
test('uses the existing daily USD series when the full window returns recent observations',async()=>{
 const h=harness([json('2026-12-08','2026-12-09','2026-12-11')]);
 const out=await collectBitcoinHistory([],now,h.deps);
 assert.equal(out.source,BTC_HISTORY_PROVIDER);assert.deepEqual(out.points.map(p=>p.date),['2026-12-08','2026-12-09']);assert.equal(h.calls[0].window,'5years');assert.equal(h.calls.length,1);
});
test('recovers current point through the short window and retains old same-source dates',async()=>{
 const h=harness([outage(503),json('2026-12-09')]);
 const out=await collectBitcoinHistory([previous('2022-01-01')],now,h.deps);
 assert.equal(out.source,BTC_HISTORY_PROVIDER);
 assert.deepEqual(out.points,[previous('2022-01-01'),previous('2026-12-09',20)]);
 assert.deepEqual(h.calls.map(x=>x.window),['5years','30days']);
 assert.ok(h.calls.every(x=>x.policy.maxAttempts===1));
});
test('with deep recent durable history only the cheap short query is needed',async()=>{
 const rows=Array.from({length:400},(_,i)=>previous(new Date(Date.parse('2026-12-08')-(399-i)*day).toISOString().slice(0,10)));
 const h=harness([json('2026-12-09')]);
 const out=await collectBitcoinHistory(rows,now,h.deps);
 assert.equal(out.points.length,401);assert.equal(h.calls[0].window,'30days');assert.equal(h.calls.length,1);
});
test('a stale response or a date regression cannot turn the historical series current',async()=>{
 const old=[previous('2026-12-09')];const h=harness([json('2026-12-01'),json('2026-12-08')]);
 const out=await collectBitcoinHistory(old,now,h.deps);
 assert.deepEqual(out.points,old);assert.match(out.source,/last-known-good/);
});
test('obeys access and rate controls and retry advice instead of trying an alternate query',async()=>{
 for(const [status,headers] of [[401,{}],[403,{}],[429,{}],[503,{'Retry-After':'60'}]]){
  const h=harness([outage(status,headers)]);
  assert.equal((await collectBitcoinHistory([],now,h.deps)).source,'unavailable');
  assert.equal(h.calls.length,1);
 }
});
test('falls back after a genuine timeout but not after a blocked or unclassified request',async()=>{
 for(const kind of ['timeout','authorization',null]){
  const h=harness([new Error('request failed'),json('2026-12-09')],[{id:'blockchain-history-5years',failureKind:kind}]);
  assert.equal((await collectBitcoinHistory([],now,h.deps)).source,kind==='timeout'?BTC_HISTORY_PROVIDER:'unavailable');
  assert.equal(h.calls.length,kind==='timeout'?2:1);
 }
});
