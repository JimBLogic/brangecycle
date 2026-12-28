import assert from 'node:assert/strict';

// Synthetic test only: no retained provider values or historical input corpus.
// A decimal tenth is represented as an integer, not a binary float.
const clamp=n=>Math.max(0,Math.min(100,n));
function legacyScore(currentTenths,priorTenths) {
 return clamp(Math.round(35+(currentTenths/10-priorTenths/10)*25));
}
function exactTenthsScore(currentTenths,priorTenths) {
 for(const v of [currentTenths,priorTenths])assert.ok(Number.isInteger(v)&&v>=0&&v<=1000);
 // 35 + (current-prior)/10 * 25 = (70 + 5*(current-prior))/2.
 return clamp(Math.floor((70+5*(currentTenths-priorTenths)+1)/2));
}
function audit(maxTenths) {
 let n=0,different=0,under=0,over=0,maxAbsolute=0,example=null;
 for(let a=0;a<=maxTenths;a++)for(let b=0;b<=maxTenths;b++) {
  const x=legacyScore(a,b),y=exactTenthsScore(a,b),d=x-y;n++;
  if(d){different++;if(d<0)under++;else over++;maxAbsolute=Math.max(maxAbsolute,Math.abs(d));
   if(!example)example={syntheticCurrentTenths:a,syntheticPriorTenths:b,legacy:x,exact:y};
  }
 }
 assert.equal(different,under+over);assert.ok(maxAbsolute<=1);
 return {rangeTenths:[0,maxTenths],combinations:n,different,under,over,maxAbsolute,example};
}
function residueStudy(denominator,weight=8) {
 const rounded=n=>Math.floor((2*n+denominator)/(2*denominator));
 // Study modular arithmetic only, not a distribution of historical scores.
 let upward=0,downward=0;
 for(let r=0;r<denominator;r++) {
  if(rounded(r+weight)!==rounded(r))upward++;
  if(rounded(r-weight)!==rounded(r))downward++;
 }
 return {denominator,weight,upwardCrossingResidues:upward,downwardCrossingResidues:downward,residueClasses:denominator,maxUnroundedPointChange:weight/denominator};
}
assert.equal(legacyScore(0,11),7);assert.equal(exactTenthsScore(0,11),8);
const beforeNumerator=4045,afterNumerator=4053;
assert.deepEqual([Math.floor((2*beforeNumerator+87)/(2*87)),Math.floor((2*afterNumerator+87)/(2*87))],[46,47]);
const result={compositeBoundaryExample:{coveragePct:87,legacyNumerator:beforeNumerator,exactNumerator:afterNumerator,legacyComposite:46,exactComposite:47},scope:'synthetic mathematical reasoning only; no live data/model change or probability inference',cases:[audit(100),audit(250),audit(1000)],aggregateResidues:[70,71,72,81,87,100].map(d=>residueStudy(d))};
console.log(JSON.stringify(result,null,2));
