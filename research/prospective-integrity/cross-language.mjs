/** Repeatable synthetic cross-runtime contract: Python writer vs WebCrypto reader. */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {sealSnapshot} from './reader/lib/prospective-snapshot-proof.ts';
const base={id:'fixture',requested_at:'2027-01-02T04:05:00.000Z',refresh_mode:'daily',regime:'expansión',scores_json:'{"test":0}',metrics_json:'{}',provenance_json:'{}',created_at:'2027-01-02T04:05:01.000Z'};
const unicode=['ñ','🟠','e\u0301','é','漢字','العربية','ß','\u2028','\u2029','quote"slash\\','\b\f\n\r\t','\u0000'];
const fixtures=[];
for(let i=0;i<120;i++){
 const raw=JSON.stringify({indexed:i,unit:unicode[i%unicode.length],series:[i/7,-i/19,null,true,false],nested:{k:unicode[(i*7)%unicode.length]}});
 fixtures.push({...base,id:'row-'+i,metrics_json:i%2===0?raw:raw.replace(/^\{/,'{ ').replace(/\}$/,' }')});
}
for(const metrics_json of [String.raw`{"\ud800":1}`,String.raw`{"v":"\udc00"}`,String.raw`{"a":1,"\u0061":2}`,'{"n":1e309}','{"n":NaN}','{"n":Infinity}','{"x":}', '['.repeat(65)+'0'+']'.repeat(65),'\ud800','{"x":1,}'])fixtures.push({...base,metrics_json});
const python=String.raw`
import json,sys
from writer_prototype import seal
out=[]
for row in json.load(sys.stdin):
    try:out.append(seal(row))
    except (ValueError,TypeError,KeyError):out.append(None)
print(json.dumps(out))
`;
const py=spawnSync(process.env.PYTHON??'python3',['-B','-c',python],{cwd:resolve(import.meta.dirname,'writer'),input:JSON.stringify(fixtures),encoding:'utf8',timeout:15000});
assert.equal(py.status,0,py.stderr);
const expected=JSON.parse(py.stdout),actual=await Promise.all(fixtures.map(sealSnapshot));
assert.deepEqual(actual,expected);
assert.equal(actual.filter(x=>x!==null).length,120);
assert.equal(new Set(actual.filter(x=>x!==null)).size,120);
assert.equal(actual.filter(x=>x===null).length,10);
console.log(JSON.stringify({status:'PASS',validExactDigests:120,invalidAgreed:10,total:130,production:false}));
