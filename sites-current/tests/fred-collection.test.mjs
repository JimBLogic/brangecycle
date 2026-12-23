import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFredHistory} from '../lib/macro-core/app/data/fred-rest.ts';
const key='a'.repeat(32);
test('daily FRED uses fixed HTTPS GET, with no Cloudflare cache override, retaining native dates and history', async()=>{
 const result=await readFredHistory('DGS10',key,async(url,init,policy)=>{
  assert.equal(url.origin,'https://api.stlouisfed.org');assert.equal(url.pathname,'/fred/series/observations');
  assert.equal(url.searchParams.get('observation_start'),'2015-01-01');assert.equal(url.searchParams.get('series_id'),'DGS10');
  assert.equal(init.method,'GET');assert.ok(!('cf' in init));assert.equal(policy.id,'fred-rest');
  return Response.json({observations:[{date:'2026-12-04',value:'3.8'},{date:'2015-01-02',value:'2.1'},{date:'2026-02-31',value:'9'},{date:'2026-12-01',value:'.'},{date:'2099-01-01',value:'9'}]});
 },Date.parse('2026-12-05T05:00:00Z'));
 assert.deepEqual(result,{points:[{date:'2015-01-02',value:2.1},{date:'2026-12-04',value:3.8}],error:null});
});
test('provider failures cannot expose URLs or credentials',async()=>{
 for(const simulated of [async()=>{throw new Error(key);},async()=>new Response(key,{status:403})]){
  const r=await readFredHistory('M2SL',key,simulated);
  assert.equal(r.points.length,0);assert.ok(r.error);assert.ok(!JSON.stringify(r).includes(key));
 }
});
