import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {publicMacro,publicEdition,publicEvents} from '../lib/public-release.ts';
const input=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
const n=9876543.21;
test('publication uses permitted series and recomputes rather than copying the private model',()=>{
 const fixture={...input,derived:{changes:{sp500:n,cpi:1},scores:{composite:n},ratioEvidence:{sp500Gold:{numerator:n}}}};
 fixture.series={...fixture.series,sp500:[{date:'2020-01-01',value:n}],futureFeed:[{date:'2020-01-01',value:n}]};
 fixture.freshness=[...input.freshness,{key:'futureFeed',error:`internal-${n}`}];
 const out=publicMacro(fixture);
 assert.ok(out.series.gold.length);
 assert.ok(out.series.m2.length);
 for(const key of ['sp500','vix','creditSpread','bitcoin','futureFeed']) {
   assert.equal(out.series[key],undefined);
   assert.equal(out.latest[key],undefined);
 }
 assert.equal(out.derived.scores.creditRisk,null);
 assert.equal(out.derived.ratios.sp500Gold,null);
 assert.equal(out.derived.ratioEvidence.sp500Gold.numerator,null);
 assert.equal(out.bitcoin.price,null);
 assert.ok(!JSON.stringify(out).includes(String(n)));
});
test('public freshness coverage excludes withheld instruments',()=>{
 const out=publicMacro({...input,derived:{changes:{}},health:{indicators:[
  {indicator:'gold',status:'HEALTHY'},{indicator:'federalDebt',status:'STALE'},{indicator:'sp500',status:'HEALTHY'},
 ]}});
 assert.equal(out.provenance.fredAvailable,1);
 assert.equal(out.provenance.fredTotal,2);
});
test('withheld private editions cannot produce a current public composite',()=>{
 const out=publicMacro({...input,provenance:{...input.provenance,modelStatus:'withheld'},derived:{changes:{}}});
 assert.equal(out.provenance.modelStatus,'withheld');
 assert.equal(out.derived.scores.composite,null);
});
test('snapshot and event projections omit private market data',()=>{
 const {edition}=JSON.parse(readFileSync('evidence/source-sample.json','utf8'));
 const out=publicEdition(edition);
 assert.ok(out.series.gold.length);
 assert.equal(out.observations.sp500,undefined);
 assert.equal(out.model.ratios.sp500Gold,null);
 assert.deepEqual(publicEvents([{seriesId:'sp500',before:n},{seriesId:null,after:n}]),[]);
});
test('anonymous calls cannot use private tooling or the database export',async()=>{
 globalThis.__brangeTestEnv={PRIVATE_JOBS_ENABLED:'true',MACRO_MCP_OWNER_EMAIL:'owner@example.test'};
 const {POST:job}=await import('../app/api/jobs/check/route.ts');
 const {GET:backup}=await import('../app/api/export/route.ts');
 const {POST:mcp}=await import('../app/mcp/route.ts');
 assert.equal((await job(new Request('https://example.test/api/jobs/check',{method:'POST'}))).status,403);
 assert.equal((await backup(new Request('https://example.test/api/export'))).status,403);
 const r=await mcp(new Request('https://example.test/mcp',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'read_brangecycle'}})}));
 assert.equal((await r.json()).error.message,'OWNER_REQUIRED');
});
