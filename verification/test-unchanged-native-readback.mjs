import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {LocalD1} from '../sites-current/tests/d1-adapter.mjs';

// Run from sites-current with the Typescript test loader. All calls are local.
const db=new LocalD1(), now=Date.parse('2026-12-28T10:00:00.000Z');
const oldNow=Date.now,oldFetch=globalThis.fetch;
Date.now=()=>now;
let fetches=0;globalThis.fetch=()=>{fetches++;throw Error('offline test; no providers');};
globalThis.__brangeTestEnv={DB:db};
try{
 const {readPersistedEdition}=await import('../sites-current/lib/macro-core/app/api/data/route.ts');
 const {SOURCE_POLICY_VERSION}=await import('../sites-current/lib/macro-core/lib/snapshot-policy.mjs');
 const raw=JSON.parse(gunzipSync(readFileSync(fileURLToPath(new URL('./fixtures/public-macro-2026-12-28.json.gz',import.meta.url)))));
 const saved='2026-12-25T04:02:00.000Z',checked='2026-12-28T04:02:00.000Z';
 const series=Object.fromEntries(Object.entries(raw.series).map(([k,rows])=>[k,rows.filter(p=>Date.parse(p.date)<=Date.parse(saved))]));
 const freshness=raw.freshness.map(f=>({...f,last_success:saved,last_attempt:saved}));
 const metrics={series,freshness,bitcoin:{},latest:Object.fromEntries(Object.entries(series).map(([k,rows])=>[k,rows.at(-1)??null]))};
 const provenance={...raw.provenance,sourcePolicyVersion:SOURCE_POLICY_VERSION,mode:'daily-persisted',persistence:'ready'};
 db.db.prepare("INSERT INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)").run('offline-fixture',saved,'daily','mixed-transition',JSON.stringify(raw.derived.scores),JSON.stringify(metrics),JSON.stringify(provenance),saved);
 const request=new Request('https://example.test/api/macro/data');
 const before=await (await readPersistedEdition(request)).json();
 const beforeHealthy=before.health.indicators.filter(x=>Object.hasOwn(raw.series,x.indicator)&&x.status==='HEALTHY').length;
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES (?,?,?,?,?,?,?,?)').run('offline-unchanged','2026-12-28T04:01:00.000Z','2026-12-28T04:03:00.000Z','unchanged','daily',saved,checked,null);
 const after=await (await readPersistedEdition(request)).json();
 const afterHealthy=after.health.indicators.filter(x=>Object.hasOwn(raw.series,x.indicator)&&x.status==='HEALTHY').length;
 assert.equal(before.requestedAt,saved);assert.equal(after.requestedAt,saved);assert.equal(beforeHealthy,0);assert.equal(afterHealthy,16);
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM macro_snapshots').get().n,1);
 assert.equal(db.writes,0);assert.equal(fetches,0);
 console.log(JSON.stringify({status:'PASS_SYNTHETIC_UNCHANGED_NATIVE_READBACK',scope:'SQLite fixture from approved v78 stored public observations, simulated dates/attempt; no live closure',savedEdition:saved,verifiedCheck:checked,beforeHealthy,afterHealthy,unchangedEdition:before.requestedAt===after.requestedAt,snapshots:1,providerFetches:fetches,dbWrites:db.writes},null,2));
}finally{Date.now=oldNow;globalThis.fetch=oldFetch;db.close();delete globalThis.__brangeTestEnv;}
