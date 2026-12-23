import test from 'node:test';
import assert from 'node:assert/strict';
import fixture from './fixtures/abcm-shared-1.5.json';
import {validateABCM,adaptABCM,readShared,sharedSnapshot,ABCM_URL} from '../lib/shared-source.ts';
import {canonical,sha256,editionHashInput} from '../lib/economics/integrity.ts';
const copy=()=>structuredClone(fixture);
const now=Date.parse('2026-10-27T09:00:00Z');
function store(rows=new Map(),local=null){
 const db={prepare(sql){let args=[];return {bind(...v){args=v;return this},async run(){if(sql.startsWith('INSERT')){const [id,source_at,payload_json]=args;const old=rows.get(id);if(!old||source_at>=old.source_at)rows.set(id,{source_at,payload_json});}return {}},async all(){return {results:[...rows.values()].sort((a,b)=>b.source_at.localeCompare(a.source_at))}},async first(){return rows.get(args[0])??null}}}};
 return {db,async readState(){return {edition:local,checks:[],run:null}},async quote(){return null}};
}
test('ABCM contract validates all twenty metric identities, dates, units and data values',()=>{
 assert.equal(Object.keys(validateABCM(copy(),now).series).length,20);
 for(const change of [d=>d.schemaVersion='2',d=>d.engineVersion='other',d=>d.requestedAt='2027-01-01T00:00:00.000Z',d=>delete d.series.cpi,d=>d.series.m2[0].value=Infinity,d=>d.latest.m2.value=0,d=>d.freshness[0].id='OTHER',d=>d.health.indicators.find(h=>h.indicator==='federalDebt').unit='USD billions',d=>d.series.m2.reverse(),d=>d.provenance.mode='demo']){const d=copy();change(d);assert.throws(()=>validateABCM(d,now));}
});
test('adapter recomputes local model and hash, retains newer local observations and original verification dates',async()=>{
 const first=await adaptABCM(copy(),null,now);const d=copy();d.requestedAt='2026-10-25T18:46:21.477Z';
 // A deliberately older payload cannot replace the latest BTC observation.
 d.series.bitcoin=d.series.bitcoin.filter(p=>p.date<'2026-10-26');d.latest.bitcoin=d.series.bitcoin.at(-1);
 for(const f of d.freshness)f.last_success=d.requestedAt;
 const next=await adaptABCM(d,first.edition,now);
 assert.equal(next.edition.observations.bitcoin.observationDate,'2026-10-26');assert.ok(next.provenance.retainedLocalKeys.includes('bitcoin'));
 assert.equal(next.edition.observations.bitcoin.checkedAt,fixture.requestedAt);
 assert.equal(next.edition.contentHash,await sha256(canonical(editionHashInput(next.edition))));
 assert.deepEqual(next.edition.events,[]);assert.equal(next.edition.modelVersion,fixture.engineVersion);
});
test('shared reads use only GET, coalesce reads, persist valid data, reject rollback and recover after cold-start outage',async()=>{
 const original=globalThis.fetch;const rows=new Map();let calls=0;
 try{
  globalThis.fetch=async(url,options)=>{calls++;assert.equal(url,ABCM_URL);assert.equal(options.method,'GET');assert.equal(options.redirect,'manual');assert.equal(options.headers.Authorization,undefined);return Response.json(copy())};
  const s=store(rows);const [a,b]=await Promise.all([readShared(s),readShared(s)]);assert.equal(calls,1);assert.equal(a.edition.id,b.edition.id);assert.equal(a.provenance.mode,'ABCM_SHARED');assert.equal(rows.size,1);
  assert.equal((await sharedSnapshot(s,a.edition.id)).contentHash,a.edition.contentHash);
  globalThis.fetch=async()=>{throw new Error('offline')};
  const cold=await readShared(store(rows));assert.equal(cold.provenance.mode,'LAST_VALID_SHARED');assert.equal(cold.edition.id,a.edition.id);assert.equal(cold.provenance.sourceEditionAt,fixture.requestedAt);assert.equal(rows.size,1);
  globalThis.fetch=async()=>{const d=copy();d.requestedAt='2026-10-26T18:40:21.477Z';for(const f of d.freshness)f.last_success=d.requestedAt;return Response.json(d)};
  const regressed=await readShared(store(rows));assert.equal(regressed.provenance.reason,'SOURCE_EDITION_REGRESSION');assert.equal(regressed.edition.id,a.edition.id);
  globalThis.fetch=async()=>new Response(null,{status:302,headers:{Location:'https://other.example'}});
  const redirected=await readShared(store(rows));assert.equal(redirected.provenance.reason,'SOURCE_HTTP_302');assert.equal(rows.size,1);
  globalThis.fetch=async()=>Response.json({demo:true});
  const invalid=await readShared(store(rows));assert.equal(invalid.provenance.reason,'INCOMPATIBLE_SOURCE');assert.equal(rows.size,1);
 }finally{globalThis.fetch=original}
});
test('unavailable ABCM retains local edition and never claims a new upstream check',async()=>{
 const original=globalThis.fetch;try{globalThis.fetch=async()=>{throw Error('offline')};const local=(await adaptABCM(copy(),null,now)).edition;const v=await readShared(store(new Map(),local));assert.equal(v.provenance.mode,'LOCAL_FALLBACK');assert.equal(v.edition.id,local.id);assert.equal(v.lastCheck,null);assert.equal(v.provenance.retrievedAt,null)}finally{globalThis.fetch=original}
});

test('valid partial native editions do not require transitional ABCM coverage or inherit its missing rows',async()=>{
 const payload=copy();delete payload.series.cpi;delete payload.latest.cpi;
 assert.throws(()=>validateABCM(payload,now,false),/INCOMPLETE_SOURCE/);
 const adapted=await adaptABCM(payload,null,now,true);
 assert.equal(adapted.edition.observations.cpi.value,null);
 assert.deepEqual(adapted.edition.series.cpi,[]);
 assert.ok(adapted.edition.series.m2.length>0);
});

test('retained native daily BTC does not claim successful observation or become live spot',async()=>{
 const payload=copy();
 payload.provenance.bitcoinHistory='Blockchain.com Charts · last-known-good';
 const {edition,quote}=await adaptABCM(payload,null,now,true);
 const btc=edition.observations.bitcoin;
 assert.equal(btc.fallbackRole,'LAST_KNOWN_GOOD');
 assert.equal(btc.freshnessStatus,'OLD');
 assert.equal(btc.lastSuccessfulCheckAt,null);
 assert.notEqual(btc.observationDate,quote?.observedAt);
});
