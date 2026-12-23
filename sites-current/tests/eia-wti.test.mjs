import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readEiaWti} from '../lib/macro-core/app/data/eia-wti.ts';
const clock=Date.parse('2026-12-05T05:00:00Z');
const key='test-secret-not-a-real-key';
test('official EIA fallback validates exact WTI series, dates and units without rejecting legitimate negative observations', async()=>{
 const x=await readEiaWti(key,async(url,init,policy)=>{
   assert.equal(url.origin,'https://api.eia.gov');assert.equal(url.pathname,'/v2/petroleum/pri/spt/data/');
   assert.equal(url.searchParams.get('facets[series][]'),'RWTC');assert.equal(url.searchParams.get('frequency'),'daily');
   assert.equal(url.searchParams.get('end'),'2026-12-05');assert.ok(!('cf' in init));assert.equal(policy.maxAttempts,1);
   return Response.json({response:{data:[
    {series:'RWTC',period:'2026-12-04',value:'60.1',units:'$/BBL'},
    {series:'RWTC',period:'2020-04-20',value:'-36.98',units:'$/BBL'},
    {series:'RWTC',period:'2026-12-06',value:'50',units:'$/BBL'},
    {series:'RWTC',period:'2026-12-03',value:'50',units:'EUR/BBL'},
    {series:'OTHER',period:'2026-12-02',value:'50',units:'$/BBL'},
    {series:'RWTC',period:'2026-12-01',value:null,units:'$/BBL'},
   ]}});
 },clock);
 assert.deepEqual(x,{source:'eia',error:null,points:[{date:'2020-04-20',value:-36.98},{date:'2026-12-04',value:60.1}]});
});
test('no secret means no call; secret is absent from diagnostics on failure',async()=>{
 const absent=await readEiaWti(undefined,()=>assert.fail());
 assert.equal(absent.error,'EIA key not configured');
 const error=await readEiaWti(key,async()=>{throw new Error(key);},clock);
 assert.equal(error.points.length,0);assert.ok(!JSON.stringify(error).includes(key));
});
