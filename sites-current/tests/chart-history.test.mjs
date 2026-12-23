import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {archiveFor,fetchHistory,prependHistory} from '../lib/chart-history.ts';
import {SERIES,BY_KEY} from '../lib/economics/registry.ts';

test('verified archive files extend only eligible chart series and reject damaged responses',async t=>{
  let count=0;
  t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync('public'+path)));
  for (const definition of SERIES) {
    const points=await fetchHistory(definition,new AbortController().signal);
    count+=points.length;
    assert.ok(points.every((p,i)=>p.date<'2015-01-01' && (!i||p.date>points[i-1].date) && Number.isFinite(p.value)));
  }
  assert.equal(count,43913);
  assert.equal(globalThis.fetch.mock.calls.length,9);
  assert.equal(archiveFor({...BY_KEY.fedFunds,unit:'USD'}),null);
  globalThis.fetch.mock.mockImplementation(async()=>new Response('[]'));
  await assert.rejects(fetchHistory(BY_KEY.cpi,new AbortController().signal),/checksum/);
});

test('native observations win for shared months and an empty native series stays empty',()=>{
  const past=[{date:'2014-11-01',value:1},{date:'2014-12-01',value:2}];
  const native=[{date:'2014-12-31',value:3}];
  assert.deepEqual(prependHistory(past,native,'monthly'),[past[0],native[0]]);
  assert.deepEqual(prependHistory(past,[],'monthly'),[]);
  assert.equal(native.length,1);
});
