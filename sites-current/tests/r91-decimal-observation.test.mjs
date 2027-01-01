import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as native from '../lib/macro-core/lib/series-quality.mjs';
import * as vendor from '../vendor/abcm/series-quality.mjs';
import {parseFredDownload} from '../lib/macro-core/lib/fred-download.mjs';
import {readFredHistory} from '../lib/macro-core/app/data/fred-rest.ts';

const rejected = ['0x100','0b11','0o10','1e-999','-1e-999','1e999','NaN','Infinity','.', '', ' ', '1,234','12%', '1_000','1e','+','--1','1 2',true,false,null,undefined,{},[],NaN,Infinity,-Infinity];
const accepted = [['0',0],['-0',0],['0.000e-999',0],['+0',0],['3.8',3.8],['-0.125',-0.125],['.5',0.5],['1.',1],[' +2.5e3 ',2500],['1e-3',0.001],['5e-324',5e-324],[0,0],[12.25,12.25]];
for (const [label, module] of [['native',native],['vendored',vendor]]) {
  test(`${label} observation values reject non-decimal syntax and fabricated zero`,()=>{
    for (const value of rejected) assert.equal(module.finiteObservation(value),null,String(value));
    for (const [value,expected] of accepted) assert.equal(module.finiteObservation(value),expected,String(value));
  });
  test(`${label} CSV keeps literal zero and excludes malformed/missing values`,()=>{
    const values=['0x100','0b11','0o10','1e-999','-1e-999','.','0','3.8','1e-3'];
    const csv='observation_date,DGS10\n'+values.map((v,i)=>`2026-01-${String(i+1).padStart(2,'0')},${v}`).join('\n');
    assert.deepEqual(module.parseFredCsv(csv).DGS10,[{date:'2026-01-07',value:0},{date:'2026-01-08',value:3.8},{date:'2026-01-09',value:0.001}]);
  });
}
test('FRED REST collection selects only valid decimal observations',async()=>{
  const values=['0x100','0b11','0o10','1e-999','-1e-999','.','0','3.8','1e-3'];
  const result=await readFredHistory('DGS10','a'.repeat(32),async()=>Response.json({observations:values.map((value,i)=>({date:`2026-01-${String(i+1).padStart(2,'0')}`,value}))}),Date.parse('2026-01-10T12:00:00Z'));
  assert.deepEqual(result,{points:[{date:'2026-01-07',value:0},{date:'2026-01-08',value:3.8},{date:'2026-01-09',value:0.001}],error:null});
});

test('FRED download wrapper retains only valid decimal records',()=>{
  const values=['3.8','0','0x10','0b11','0o10','1e-999','-1e-999','NaN','Infinity','.', ' ', '-2.5e-2','+3.0', '0e-999','5e-324','1e309'];
  const observations=values.map((value,i)=>({date:'2026-01-'+String(i+1).padStart(2,'0'),value}));
  const expected=[0,1,11,12,13,14].map(i=>({date:observations[i].date,value:Number(values[i])}));
  const csv='DATE,DGS10\n'+observations.map(o=>o.date+','+o.value).join('\n');
  assert.deepEqual({...parseFredDownload(new TextEncoder().encode(csv))},{DGS10:expected});
});
test('FRED REST replay uses supplied cutoff for both validation and normalization',async()=>{
  const result=await readFredHistory('DGS10','a'.repeat(32),async()=>Response.json({observations:[{date:'2090-01-01',value:'3.8'},{date:'2090-01-03',value:'4'}]}),Date.parse('2090-01-02T00:00:00Z'));
  assert.deepEqual(result,{points:[{date:'2090-01-01',value:3.8}],error:null});
});
