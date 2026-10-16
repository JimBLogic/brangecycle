import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {registerHooks} from 'node:module';
import {LocalD1} from './d1-adapter.mjs';import {Store} from '../db/store.ts';import {canonical,sha256} from '../lib/economics/integrity.ts';
registerHooks({resolve(specifier,context,next){if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export const env=globalThis.__chartTestEnv;',shortCircuit:true};return next(specifier,context);}});
const db=new LocalD1();globalThis.__chartTestEnv={DB:db};const {GET}=await import('../app/api/signals/[slug]/route.ts');
const {edition}=JSON.parse(fs.readFileSync('evidence/source-sample.json'));
const insert=e=>db.db.prepare('INSERT INTO editions VALUES (?,?,?,?,?)').run(e.id,e.contentHash,e.committedAt,e.status,JSON.stringify(e));
insert(edition);
const newer=structuredClone(edition);newer.series.gold.at(-1).value+=100;newer.observations.gold.value+=100;newer.committedAt=new Date().toISOString();
const economic={schemaVersion:newer.schemaVersion,modelVersion:newer.modelVersion,sourcePolicyVersion:newer.sourcePolicyVersion,series:newer.series,values:Object.fromEntries(Object.entries(newer.observations).map(([k,o])=>[k,{value:o.value,date:o.observationDate,provider:o.providerId}])),model:newer.model};newer.contentHash=await sha256(canonical(economic));newer.id=`bc-${newer.contentHash.slice(0,24)}`;insert(newer);
const req=(query,slug='gold')=>GET(new Request('https://example.test/api/signals/'+slug+query),{params:Promise.resolve({slug})});
test('pinned chart JSON and CSV retain old snapshot while latest advances',async()=>{
 const current=await (await req('?limit=5000')).json(),old=await (await req(`?limit=5000&snapshot=${edition.id}`)).json();assert.equal(current.snapshotId,newer.id);assert.equal(old.snapshotId,edition.id);assert.equal(current.points.at(-1).value,old.points.at(-1).value+100);const csv=await (await req(`?format=csv&limit=5000&snapshot=${edition.id}`)).text();assert.ok(csv.includes(`${old.points.at(-1).date},${old.points.at(-1).value},`));
});
test('snapshot input rejects malformed IDs and preserves redistribution restrictions',async()=>{assert.equal((await req('?snapshot=invalid')).status,400);assert.equal((await req(`?snapshot=${edition.id}&format=csv`,'vix')).status,403);assert.equal((await req('?snapshot=bc-000000000000000000000000')).status,404);});

test('CSV identifies the exact edition, source, provider and identity transformation',async()=>{
 const response=await req('?format=csv&limit=5000&snapshot='+edition.id),csv=await response.text();
 assert.equal(response.headers.get('X-BrangeCycle-Edition'),edition.id);assert.ok(csv.includes('edition_id'));assert.ok(csv.includes('provider_id'));assert.ok(csv.includes(edition.observations.gold.providerId));assert.ok(csv.includes(edition.id));assert.ok(csv.includes(',identity,'));
});
test('invalid calendar dates, reversed ranges and duplicate selectors are rejected',async()=>{
 for(const query of ['?from=2026-02-30','?from=2026-05-01&to=2026-01-01','?limit=1&limit=2','?snapshot='+edition.id+'&snapshot='+newer.id])assert.equal((await req(query)).status,400,query);
});
test('historical edition reads reject payload tampering instead of serving unverified evidence',async()=>{const payload=structuredClone(edition);payload.series.gold[0].value+=1;db.db.prepare('UPDATE editions SET payload_json=? WHERE id=?').run(JSON.stringify(payload),edition.id);assert.equal(await new Store(db).edition(edition.id),null);assert.equal((await req(`?snapshot=${edition.id}`)).status,404);});
