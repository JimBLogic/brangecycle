import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareSeries,canSelectComparedFallback} from '../lib/macro-core/lib/series-quality.mjs';
const now=Date.parse('2026-12-28T05:00:00Z');
const rows=(days,offset=0)=>days.map(d=>({date:`2026-12-${String(d).padStart(2,'0')}`, value:100+d+offset}));
const reference=rows([20,21,22,23,24,25]);
const check=candidate=>compareSeries(reference,candidate,0.011,now);
for (const [label,candidate,status] of [
 ['matched',rows([20,21,22,23,24,26]),'matched'],
 ['uncompared',rows([26,27]),'uncompared'],
 ['insufficient',rows([20,21,22,23,26]),'insufficient'],
 ['divergent',rows([20,21,22,23,24,26],0.02),'divergent'],
 ['stale',rows([1,2,3,4,5]),'stale'],
 ['missing',[],'unavailable'],
]) test(`equivalent fallback: ${label} only promotes proven matches`,()=>{
 const evidence=check(candidate);
 assert.equal(evidence.status,status);
 assert.equal(canSelectComparedFallback(evidence,true,'api','2026-12-25','cboe'),status==='matched');
 assert.equal(canSelectComparedFallback(evidence,false,'cboe','2026-12-25','cboe'),status==='matched');
});
test('stale comparison despite fresh candidate is not usable',()=>{
 const old=rows([1,2,3,4,5]);
 const evidence=compareSeries(old,[...old,...rows([26,27])],0.011,now);
 assert.equal(evidence.status,'stale-comparison');
 assert.equal(canSelectComparedFallback(evidence,true,'cboe','2026-12-05','cboe'),false);
});
test('fresh primary is not displaced unless same backup continuity is proven',()=>{
 const evidence=check(rows([20,21,22,23,24,26]));
 assert.equal(canSelectComparedFallback(evidence,false,'api','2026-12-25','cboe'),false);
 assert.equal(canSelectComparedFallback(evidence,false,'cboe','2026-12-27','cboe'),false);
 assert.equal(canSelectComparedFallback(evidence,false,'cboe',undefined,'cboe'),false);
 assert.equal(canSelectComparedFallback(evidence,false,'cboe','2026-12-26','cboe'),true);
});
test('bootstrap with no comparison does not imply parity',()=>{
 const evidence=compareSeries([],reference,0.011,now);
 assert.equal(evidence.status,'uncompared');
 assert.equal(canSelectComparedFallback(evidence,true,undefined,undefined,'cboe'),false);
});
