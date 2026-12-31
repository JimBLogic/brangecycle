import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {interpretationTrace} from '../lib/interpretation-trace.ts';
const raw=JSON.parse(readFileSync(new URL('../evidence/source-sample.json',import.meta.url))).edition;
// Standalone finite synthetic test: no providers, storage or public proof.
let providerCalls=0,dbCalls=0;
globalThis.fetch=()=>{providerCalls++;throw Error('forbidden provider call');};
globalThis.__brangeTestEnv={DB:new Proxy({}, {get(){dbCalls++;throw Error('forbidden D1 call');}})};
const D=86400000;
const day=t=>new Date(t).toISOString().slice(0,10);
let fixed=0,annual=0,monthly=0;
const rawFor=(series,end)=>({...raw,series,checkedAt:new Date(end+12*3600000).toISOString(),modelVersion:'local-synthetic-diagnostic',sourcePolicyVersion:'local-synthetic-diagnostic'});
// Independent UTC day arithmetic, complete range includes leap and year boundaries. 
for(let e=Date.UTC(2024,0,1);e<=Date.UTC(2026,11,31);e+=D){
 for(const lag of [0,1,2,7,31,92,180]){
  const cutoff=e-90*D,start=cutoff-lag*D;
  const points=[{date:day(start),value:75},{date:day(cutoff+D),value:80},{date:day(e),value:90}];
  const t=interpretationTrace(rawFor({oil:points,dollar:points},e)).resourcesFx.inputs[0];
  assert.equal(t.start,day(start));assert.equal(t.end,day(e));assert.equal(t.window.nominalTarget,day(cutoff));assert.equal(t.window.actualDays,90+lag);assert.equal(t.window.lagDays,lag);assert.equal(t.window.reason,'available');fixed++;
 }
 const end=new Date(e), y=end.getUTCFullYear()-1,m=end.getUTCMonth(),d=end.getUTCDate();
 const nominal=Date.UTC(y,m,Math.min(d,new Date(Date.UTC(y,m+1,0)).getUTCDate()));
 for(const lag of [0,1,7,8,31]){
  const start=nominal-lag*D;
  const points=[{date:day(start),value:100},{date:day(nominal+D),value:105},{date:day(e),value:125}];
  const t=interpretationTrace(rawFor({treasuryDebt:points,federalDebt:[]},e)).fiscalImpulse.inputs[0];
  if(lag<=7){assert.equal(t.start,day(start));assert.equal(t.end,day(e));assert.equal(t.window.nominalTarget,day(nominal));assert.equal(t.window.lagDays,lag);assert.equal(t.window.actualDays,(e-start)/D)}
  else{assert.equal(t.start,null);assert.equal(t.end,null);assert.equal(t.window.reason,'missing-comparator')}
  annual++;
 }
}
for(let m=0;m<36;m++){
 const e=Date.UTC(2024, m,1), end=new Date(e), prior=Date.UTC(end.getUTCFullYear()-1,end.getUTCMonth(),1), priorEnd=Date.UTC(end.getUTCFullYear()-1,end.getUTCMonth()+1,0);
 for(const pattern of ['exact','single-different-day','exact-plus-other','ambiguous','missing']){
   let starts=[];
   if(pattern==='exact')starts=[prior];
   if(pattern==='single-different-day')starts=[priorEnd];
   if(pattern==='exact-plus-other')starts=[prior,priorEnd];
   if(pattern==='ambiguous')starts=[prior+14*D,priorEnd];
   if(pattern==='missing')starts=[Date.UTC(end.getUTCFullYear()-1,end.getUTCMonth()-1,15)];
   const points=[...starts.map(t=>({date:day(t),value:100})),{date:day(e),value:120}];
   const t=interpretationTrace(rawFor({m2:points},Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,5))).money.inputs[0];
   if(pattern==='ambiguous'||pattern==='missing'){assert.equal(t.start,null);assert.equal(t.window.reason,'missing-comparator')}
   else{assert.equal(t.start,day(pattern==='single-different-day'?priorEnd:prior));assert.equal(t.end,day(e));assert.equal(t.window.nominalTarget,day(prior).slice(0,7));assert.equal(t.window.referenceMonths,12)}
   monthly++;
 }
}
assert.equal(fixed,7672);assert.equal(annual,5480);assert.equal(monthly,180);assert.equal(providerCalls,0);assert.equal(dbCalls,0);
console.log(JSON.stringify({status:'PASS_SYNTHETIC_WINDOW_DATE_ORACLE',scope:'independent date oracle on raw synthetic diagnostic only, never public proof; no providers/D1',fixed90:fixed,annualTreasury:annual,annualMonthly:monthly,total:fixed+annual+monthly,mismatches:0,providerCalls,dbCalls,publicProof:false}));
