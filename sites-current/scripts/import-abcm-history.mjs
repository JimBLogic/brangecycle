// node --import ./tests/loader.mjs scripts/import-abcm-history.mjs archive.json native.json
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {BY_KEY, MODEL_VERSION} from '../lib/economics/registry.ts';
import {publicSeries} from '../lib/public-series.ts';
import {validPoints,period} from '../lib/economics/integrity.ts';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = readFileSync(process.argv[2]);
const archive = JSON.parse(bytes);
const native = JSON.parse(readFileSync(process.argv[3]));
assert.equal(archive.schemaVersion,'1.5.0');
assert.equal(archive.engineVersion,MODEL_VERSION);
assert.equal(archive.provenance.mode,'historical-persisted');
assert.equal(archive.provenance.persistence,'ready');
assert.ok(archive.archive === true && archive.currentReading === false);
assert.ok(Date.parse(archive.requestedAt) <= Date.parse(native.requestedAt));
const manifest = {source:'ABCM', edition:archive.requestedAt, sha256:digest(bytes), series:{}};
const files = new Map();
for (const [key,points] of Object.entries(archive.series)) {
  const definition = BY_KEY[key];
  if (!publicSeries(key) || !definition?.download || !points.some(p=>p.date<'2015-01-01')) continue;
  const {frequency,id,unit,slug} = definition;
  const health = archive.health.indicators.find(row=>row.indicator===key);
  assert.equal(health.metric,id);
  if (health.unit) assert.equal(health.unit,unit);
  const label = p=>period(p.date,frequency).periodStart;
  for (const data of [archive,native]) {
    const rows=data.series[key];
    assert.equal(data.freshness.find(row=>row.key===key).id,id);
    assert.ok(rows.length>0 && rows.length<=30000);
    assert.deepEqual(validPoints(rows,key,Date.parse(data.requestedAt)),rows);
    assert.equal(new Set(rows.map(label)).size,rows.length);
    assert.deepEqual(rows.at(-1),data.latest[key]);
  }
  const known = new Map(native.series[key].map(p=>[label(p),p.value]));
  const overlap = points.filter(p=>known.has(label(p)));
  assert.ok(overlap.length>=12);
  for (const p of overlap) assert.equal(p.value,known.get(label(p)),key+' '+p.date);
  const history=points.filter(p=>p.date<'2015-01-01' && !known.has(label(p)));
  if (!history.length) continue;
  const json=JSON.stringify(history);
  const file=slug+'-'+digest(json).slice(0,16)+'.json';
  files.set(file,json);
  manifest.series[key]={id,unit,frequency,file,count:history.length,first:history[0].date,last:history.at(-1).date};
}
assert.ok(files.size);
mkdirSync('public/history',{recursive:true});
for (const [file,json] of files) writeFileSync('public/history/'+file,json);
writeFileSync('lib/archive-manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log(files.size,Object.values(manifest.series).reduce((sum,s)=>sum+s.count,0));
