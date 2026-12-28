import assert from 'node:assert/strict';
import {exactLabourScore,legacyLabourScore,compareLabour,aggregate,WEIGHT_UNITS} from './labour-rational-v1.mjs';
assert.equal(exactLabourScore('0.0','1.1'),8);assert.equal(legacyLabourScore('0.0','1.1'),7);
assert.equal(exactLabourScore('0.019999999999999999','0'),35);assert.equal(exactLabourScore('0.020000000000000000','0'),36);assert.equal(exactLabourScore('0.020000000000000001','0'),36);
assert.equal(exactLabourScore('10.00','10'),35);assert.equal(exactLabourScore('100','0'),100);assert.equal(exactLabourScore('0','100'),0);
const invalids=[0.1,null,undefined,NaN,'','0e0','1e-1',' 0','0 ','-0','-0.1','01','.2','0.','100.000000000000000001','101','0.1234567890123456789','99\n','99\r','99\t'];for(const invalid of invalids)assert.throws(()=>exactLabourScore(invalid,'0'));
const tenth=x=>String(Math.floor(x/10))+'.'+String(x%10);let discrepancies=0,under=0,over=0;
for(let a=0;a<=1000;a++)for(let b=0;b<=1000;b++){const exact=exactLabourScore(tenth(a),tenth(b));assert.equal(exact,Math.max(0,Math.min(100,Math.floor((71+5*(a-b))/2))));const old=legacyLabourScore(tenth(a),tenth(b));if(old!==exact){discrepancies++;if(old<exact)under++;else over++;assert.equal(Math.abs(old-exact),1)}}
assert.deepEqual({discrepancies,under,over},{discrepancies:7634,under:7634,over:0});
const signals=Object.fromEntries(Object.keys(WEIGHT_UNITS).map(k=>[k,46]));signals.creditRisk=null;signals.labour=7;
const c=compareLabour(signals,{current:'0.0',prior:'1.1'});assert.equal(c.delta,1);assert.equal(c.units,87);
assert.throws(()=>compareLabour(signals,{current:'0.0',prior:'1.2'}));assert.throws(()=>compareLabour({...signals,labour:null},{current:'0',prior:'0'}));assert.throws(()=>compareLabour(signals,null));assert.throws(()=>aggregate({...signals,labour:1.5}));assert.throws(()=>aggregate({...signals,labour:101}));assert.throws(()=>aggregate({...signals,extra:0}));
let maskCount=0,thresholdCount=0,boundaryMasks=0;for(let mask=0;mask<1024;mask++){const sig=Object.fromEntries(Object.keys(WEIGHT_UNITS).map((k,i)=>[k,mask&(1<<i)?50:null]));const v=aggregate(sig);maskCount++;assert.equal(v.score,v.units<70?null:50);if(v.units===70)boundaryMasks++;if(v.score!==null)thresholdCount++;if(sig.labour===null)assert.equal(compareLabour(sig,null).candidateComposite,v.score);else{sig.labour=7;const c=compareLabour(sig,{current:'0.0',prior:'1.1'});assert.equal(c.units,v.units);assert.ok(c.candidateComposite===null||c.candidateComposite===c.legacyComposite||c.candidateComposite===c.legacyComposite+1);}}
let residues=0,upwardCrossing=0;for(let n=0;n<87;n++){const a=Math.floor((2*n+87)/174),b=Math.floor((2*(n+8)+87)/174);if(a!==b){upwardCrossing++;assert.ok(n>=36&&n<=43)}residues++;}assert.equal(upwardCrossing,8);
console.log(JSON.stringify({status:'PASS_RESEARCH_ONLY',pointPairs:1002001,discrepancies,under,over,maskCount,thresholdCount,boundaryMasks,residueChecks:residues,upwardCrossing,invalidInputsRejected:invalids.length},null,2));
// A realizable weighted threshold crossing, not just a residue count.
const crossing=Object.fromEntries(Object.keys(WEIGHT_UNITS).map(k=>[k,46]));
Object.assign(crossing,{money:50,monetaryStance:69,labour:7,creditRisk:null});
const cmp=compareLabour(crossing,{current:'0.0',prior:'1.1'});
assert.equal(cmp.legacyComposite,46);assert.equal(cmp.candidateComposite,47);
for(const [production,old,next] of [[69,44,45],[86,54,55],[91,57,58]]){
 const paired=l=>Math.floor((2*(12*production+8*l)+20)/40);
 assert.equal(paired(cmp.legacyLabour),old);
 assert.equal(paired(cmp.candidateLabour),next);
}
console.log('PASS synthetic headline crossing and three paired-regime threshold crossings');
