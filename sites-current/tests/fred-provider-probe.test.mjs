import {test} from 'node:test';
import assert from 'node:assert/strict';
import {probeFredM2} from '../lib/fred-provider-probe.ts';
const key='a'.repeat(32),clock=Date.parse('2026-12-04T15:00:00Z');
test('the official probe uses only the fixed M2SL endpoint and returns dates, never secrets',async()=>{
 const r=await probeFredM2(key,async(url,init)=>{
  assert.equal(url.origin,'https://api.stlouisfed.org');assert.equal(url.pathname,'/fred/series/observations');
  assert.equal(url.searchParams.get('series_id'),'M2SL');assert.equal(init.redirect,'manual');assert.equal(init.method,'GET');
  return Response.json({observations:[{date:'2026-10-01',value:'21000'},{date:'2099-01-01',value:'21000'},{date:'2026-09-01',value:'.'}]});
 },clock);
 assert.equal(r.status,'VERIFIED');assert.equal(r.latestObservation,'2026-10-01');assert.equal(r.validPoints,1);assert.ok(!JSON.stringify(r).includes(key));
});
test('transport, permission, key rejection, invalid body and unavailable data remain distinct and sanitized',async()=>{
 const run=f=>probeFredM2(key,f,clock);
 for(const [f,status] of [
  [async()=>{throw new Error('unsafe message '+key);},'TRANSPORT_FAILED'],
  [async()=>new Response('private response '+key,{status:403}),'ACCESS_DENIED'],
  [async()=>Response.json({error_message:'api_key is not registered: '+key},{status:400}),'KEY_REJECTED'],
  [async()=>new Response('HTML not valid'),'INVALID_RESPONSE'],
  [async()=>Response.json({observations:[{date:'2026-10-01',value:'.'}]}),'NO_VALID_OBSERVATION']
 ]){const r=await run(f);assert.equal(r.status,status);assert.ok(!JSON.stringify(r).includes(key));}
 assert.equal((await probeFredM2(undefined,()=>assert.fail())).status,'NOT_CONFIGURED');
});
