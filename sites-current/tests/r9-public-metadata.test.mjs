import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SERIES,BY_KEY} from '../lib/economics/registry.ts';
import {publicHistoricalEdition,publicEdition} from '../lib/public-release.ts';
import {referenceCalculation} from '../vendor/abcm/model.ts';
import {SOURCE_POLICY_VERSION} from '../lib/macro-core/lib/snapshot-policy.mjs';
import {LocalD1} from './d1-adapter.mjs';

// Exact pre-change v89 golden witnesses: source 8a420bfeeeb683556039d6805128df62b8d87584.
// Compare full serialized responses after restoring only explicitly authorized
// old metadata strings, not merely a rounded composite or selected numbers.
const raw=JSON.parse(readFileSync('evidence/source-sample.json')).edition;
const nativeRaw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json'));
const oldUnit='index · 2017 = 100',newUnit='index points';
const version='brange-public-metadata-v2';
const header='X-Brange-Metadata-Version';
const sha=x=>createHash('sha256').update(x).digest('hex');
const digest=x=>sha(JSON.stringify(x));
const clone=x=>JSON.parse(JSON.stringify(x));
const oldPublicDigest='760b6d4ac5b39138ff9a496ad500c94170531dbd88ceb91045985183e4b0671b';
const oldCurrentDigest='8fe2ce5ea5ca4745ab7b18a371d467e5981a72a2cc55df7afff1268aefd9ac01';
const normalizeIssuedUnit=e=>{const old=clone(e);assert.equal(old.observations.industrialProduction.unit,newUnit);old.observations.industrialProduction.unit=oldUnit;return old;};
const env=globalThis.__brangeTestEnv={};
const req=(path,tag)=>new Request('https://fixture.invalid'+path,tag===undefined?{}:{headers:{'if-none-match':tag}});
const {GET:signalGET}=await import('../app/api/signals/[slug]/route.ts');
const {GET:snapshotGET}=await import('../app/api/snapshots/[id]/route.ts');
const {GET:currentGET}=await import('../app/api/data/route.ts');
const {GET:manifestGET}=await import('../app/api/macro/data-manifest/route.ts');
function noNetwork(t){const fetch=t.mock.method(globalThis,'fetch',async()=>assert.fail('provider/network forbidden'));t.after(()=>assert.equal(fetch.mock.callCount(),0));}
function dbFor(t,{archiveMemo=false}={}){const db=new LocalD1();const writes=[];const prepare=db.prepare.bind(db);db.prepare=(sql)=>{const stmt=prepare(sql),run=stmt.run.bind(stmt);stmt.run=async()=>{writes.push(sql);return run();};return stmt;};env.DB=db;t.after(()=>{try{if(archiveMemo){assert.equal(writes.length,2,'only the existing archive memo writes in the cold fixture');assert.match(writes[0],/^CREATE TABLE IF NOT EXISTS shared_source_editions/);assert.match(writes[1],/^INSERT INTO shared_source_editions.*ON CONFLICT\(id\) DO NOTHING$/);}else assert.equal(writes.length,0,'pinned GETs never mutate D1');}finally{db.close();delete env.DB;}});return db;}
function pinned(t){noNetwork(t);const db=dbFor(t);db.db.prepare('INSERT INTO editions VALUES (?,?,?,?,?)').run(raw.id,raw.contentHash,raw.committedAt,raw.status,JSON.stringify(raw));return db;}
const assertHeader=r=>assert.equal(r.headers.get(header),version);
const assertEtag=(r,body)=>assert.equal(r.headers.get('etag'),'"'+sha(body)+'"');

// Immutable original source/data are checked as bytes, not a reconstruction.
test('v89 upstream registry, fixture and historical study bytes remain exact',()=>{
 for(const [file,expected] of Object.entries({
  'lib/economics/registry.ts':'ebe2aeddd8e99b3f349ad3d4c2391c44264a38ace917a9e45fd4a21c86b8136c',
  'lib/historical-lab-report.json':'2d80be470ec8c689b894785f5729009b56fd485ab45400cdfe323c8a0db89650',
  'lib/archive-manifest.json':'cc8eb98cd2428138a434b0d2d4be3e016e35561d4aadcd897f9a423d2f81120b',
  'evidence/source-sample.json':'be17655d73ce5198d9194e5c28b021a68209f33c90d085882e0f8d1c722dfee2',
 }))assert.equal(sha(readFileSync(file)),expected,file);
 assert.equal(digest(SERIES),'5a41daf7f50714ab8803943a5ad560f2abe73ecaf9fde2e21f0d4c93b600cc5b');
 assert.equal(BY_KEY.industrialProduction.unit,oldUnit);
});

test('public definitions change only the five explicitly reviewed descriptions/metadata fields',async()=>{
 assert.ok(existsSync(new URL('../lib/public-metadata.ts',import.meta.url)),'versioned public metadata projection exists');
 const {publicSeriesDefinition,publicObservationMetadata}=await import('../lib/public-metadata.ts');
 const exceptions={industrialProduction:['unit','description'],debtToGdp:['producer','description'],oil:['description'],manufacturingSurvey:['description'],realGdpGrowth:['description']};
 for(const d of SERIES){const out=publicSeriesDefinition(d),expected=clone(d);assert.deepEqual(Object.keys(out),Object.keys(d),d.key);
  for(const field of exceptions[d.key]??[]){assert.notDeepEqual(out[field],d[field],d.key+'/'+field);expected[field]=out[field];}
  assert.deepEqual(out,expected,d.key);}
 const ip=publicSeriesDefinition(BY_KEY.industrialProduction);assert.equal(ip.unit,newUnit);
 for(const locale of ['en','es']){assert.match(ip.description[locale],/2022\s*=\s*100/);assert.match(ip.description[locale],/2017\s*=\s*100/);assert.match(ip.description[locale],/24 (?:November|de noviembre)/i);}
 assert.equal(BY_KEY.industrialProduction.unit,oldUnit);
 // A later check or a known historic label does not prove a specific vintage.
 for(const legacyUnit of [oldUnit,'index · 2022 = 100','index points']){const stored={...clone(raw.observations.industrialProduction),unit:legacyUnit,checkedAt:'2026-12-29T05:00:00Z',extra:{sample:{tag:'synthetic'}}};const before=digest(stored),projected=publicObservationMetadata('industrialProduction',stored);assert.deepEqual(projected,{...stored,unit:newUnit});assert.equal(digest(stored),before);projected.extra.sample.tag='changed';assert.equal(stored.extra.sample.tag,'synthetic');}
 assert.equal(publicObservationMetadata('industrialProduction',undefined),undefined);assert.equal(publicObservationMetadata('industrialProduction',null),null);assert.deepEqual(publicObservationMetadata('m2',raw.observations.m2),raw.observations.m2);
});

test('stored vintage metadata and all other issued public edition bytes are preserved; only INDPRO presentation unit changes',()=>{
 const sourceBefore=digest(raw);const out=publicHistoricalEdition(raw),at=Date.parse(raw.checkedAt);
 assert.equal(digest(normalizeIssuedUnit(out)),oldPublicDigest);
 const live=publicEdition(raw,raw.committedAt,at);assert.equal(live.observations.industrialProduction.unit,newUnit);
 assert.deepEqual(live.series, out.series);assert.equal(digest(raw),sourceBefore);
 assert.equal(raw.observations.industrialProduction.unit,oldUnit);assert.ok(Object.isFrozen(out.observations.industrialProduction));
 assert.equal(out.observations.industrialProduction.observationDate,raw.observations.industrialProduction.observationDate);
 assert.equal(out.observations.industrialProduction.vintageId,raw.observations.industrialProduction.vintageId);
 const altered=structuredClone(raw);for(const key of ['creditSpread','sp500','vix','bitcoin']){altered.series[key]=[{date:'2020-02-02',value:987654321.125}];altered.observations[key].value=987654321.125;}
 const restricted=publicHistoricalEdition(altered);assert.ok(!JSON.stringify(restricted).includes('987654321.125'));
 for(const key of ['creditSpread','sp500','vix','bitcoin']){assert.equal(restricted.observations[key],undefined);assert.equal(restricted.series[key],undefined);}
});

test('actual pinned snapshot JSON has explicit metadata version and exact unchanged edition, with conditional cache intact',async t=>{
 const db=pinned(t);const path='/api/snapshots/'+raw.id,args={params:Promise.resolve({id:raw.id})};
 const before=db.db.prepare('SELECT * FROM editions').all();const r=await snapshotGET(req(path),args);assert.equal(r.status,200);assertHeader(r);
 const body=await r.text(),json=JSON.parse(body);assertEtag(r,body);assert.deepEqual(Object.keys(json),['historical','currentReading','calculatedAsOf','edition']);
 assert.equal(json.historical,true);assert.equal(json.currentReading,false);assert.equal(json.calculatedAsOf,raw.checkedAt);assert.equal(digest(normalizeIssuedUnit(json.edition)),oldPublicDigest);
 const oldBody={...json,edition:normalizeIssuedUnit(json.edition)};const oldTag='"'+sha(JSON.stringify(oldBody))+'"';assert.notEqual(r.headers.get('etag'),oldTag);assert.equal((await snapshotGET(req(path,oldTag),args)).status,200);
 const conditional=await snapshotGET(req(path,r.headers.get('etag')),args);assert.equal(conditional.status,304);assertHeader(conditional);assert.equal(await conditional.text(),'');
 assert.deepEqual(db.db.prepare('SELECT * FROM editions').all(),before);
});

test('actual pinned INDPRO JSON and CSV keep identical points, dates, source link and headers; only issued unit/description changes',async t=>{
 const db=pinned(t);const path='/api/signals/industrial-production?snapshot='+raw.id+'&limit=5000';const args={params:Promise.resolve({slug:'industrial-production'})};
 const before=db.db.prepare('SELECT * FROM editions').all();const r=await signalGET(req(path),args);assert.equal(r.status,200);assertHeader(r);const body=await r.text();assertEtag(r,body);
 const json=JSON.parse(body);assert.deepEqual(Object.keys(json),['schemaVersion','snapshotId','definition','observation','total','offset','limit','points']);
 const expectedDefinition=clone(BY_KEY.industrialProduction);assert.equal(json.definition.unit,newUnit);expectedDefinition.unit=newUnit;expectedDefinition.description=json.definition.description;assert.deepEqual(json.definition,expectedDefinition);
 const expectedObservation=clone(raw.observations.industrialProduction);expectedObservation.unit=newUnit;assert.deepEqual(json.observation,expectedObservation);
 assert.equal(json.schemaVersion,raw.schemaVersion);assert.equal(json.snapshotId,raw.id);assert.equal(json.total,raw.series.industrialProduction.length);assert.equal(json.offset,0);assert.equal(json.limit,5000);assert.deepEqual(json.points,raw.series.industrialProduction);
 const oldJSON={...json,definition:BY_KEY.industrialProduction,observation:raw.observations.industrialProduction};const oldTag='"'+sha(JSON.stringify(oldJSON))+'"';assert.notEqual(r.headers.get('etag'),oldTag);
 const oldConditional=await signalGET(req(path,oldTag),args);assert.equal(oldConditional.status,200);assertHeader(oldConditional);
 const newConditional=await signalGET(req(path,r.headers.get('etag')),args);assert.equal(newConditional.status,304);assertHeader(newConditional);
 const csv=await signalGET(req(path+'&format=csv'),args);assert.equal(csv.status,200);assertHeader(csv);
 assert.equal(csv.headers.get('cache-control'),'private, max-age=60');assert.equal(await csv.text(),'observation_date,value,unit,source_url\n'+json.points.map(p=>`${p.date},${p.value},"${newUnit}",${BY_KEY.industrialProduction.sourceUrl}`).join('\n'));
 for(const slug of ['credit-spread','sp500','vix','bitcoin'])for(const format of ['json','csv'])assert.equal((await signalGET(req('/api/signals/'+slug+'?format='+format),{params:Promise.resolve({slug})})).status,404);
 assert.deepEqual(db.db.prepare('SELECT * FROM editions').all(),before);
});

test('actual current native data JSON metadata-only correction preserves the entire pre-change payload and no-store/304',async t=>{
 noNetwork(t);const db=dbFor(t,{archiveMemo:true}),saved=nativeRaw.requestedAt,clock=Date.parse(saved),stamp=n=>new Date(clock+n).toISOString();
 t.mock.timers.enable({apis:['Date'],now:clock+3600000});
 const native=referenceCalculation(nativeRaw.series,nativeRaw.series.treasuryDebt??[],[],null,clock).model;
 const freshness=nativeRaw.freshness.filter(f=>nativeRaw.series[f.key]?.length).map(f=>({...f,observedAt:nativeRaw.series[f.key].at(-1).date}));
 const metrics={series:nativeRaw.series,latest:Object.fromEntries(Object.entries(nativeRaw.series).map(([k,p])=>[k,p.at(-1)])),freshness,bitcoin:{}};
 db.db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').run('snap-1',saved,'daily',native.regime,JSON.stringify(native.scores),JSON.stringify(metrics),JSON.stringify({...native,sourcePolicyVersion:SOURCE_POLICY_VERSION,persistence:'ready'}),saved);
 db.db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').run('proof-2',stamp(-60000),stamp(60000),'published','daily',saved,saved,null);
 const before=['macro_snapshots','macro_refresh_attempts','macro_refresh_control'].map(k=>db.db.prepare('SELECT * FROM '+k).all());
 const path='/api/data',r=await currentGET(req(path));assert.equal(r.status,200);assertHeader(r);assert.equal(r.headers.get('cache-control'),'no-store');const body=await r.text(),json=JSON.parse(body);assertEtag(r,body);
 assert.equal(digest(normalizeIssuedUnit(json)),oldCurrentDigest);assert.equal(json.model.scores.composite,52);assert.equal(json.inputsCoverage.usableWeight,.72);
 const oldTag='"'+sha(JSON.stringify(normalizeIssuedUnit(json)))+'"';assert.notEqual(r.headers.get('etag'),oldTag);assert.equal((await currentGET(req(path,oldTag))).status,200);
 const same=await currentGET(req(path,r.headers.get('etag')));assert.equal(same.status,304);assertHeader(same);assert.equal(await same.text(),'');
 const signalPath='/api/signals/industrial-production?limit=5000',args={params:Promise.resolve({slug:'industrial-production'})};
 const sr=await signalGET(req(signalPath),args);assert.equal(sr.status,200);assertHeader(sr);assert.equal(sr.headers.get('cache-control'),'no-store');const st=await sr.text();assertEtag(sr,st);const sj=JSON.parse(st);assert.equal(sj.observation.unit,newUnit);assert.equal(sj.definition.unit,newUnit);assert.deepEqual(sj.points,nativeRaw.series.industrialProduction);
 const sc=await signalGET(req(signalPath,sr.headers.get('etag')),args);assert.equal(sc.status,304);assertHeader(sc);const csv=await signalGET(req(signalPath+'&format=csv'),args);assert.equal(csv.status,200);assertHeader(csv);assert.equal(csv.headers.get('cache-control'),'no-store');
 assert.deepEqual(['macro_snapshots','macro_refresh_attempts','macro_refresh_control'].map(k=>db.db.prepare('SELECT * FROM '+k).all()),before);
});

function shape(x){return Array.isArray(x)?[...new Set(x.map(v=>JSON.stringify(shape(v))))].sort():x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,shape(x[k])])):typeof x;}
test('manifest keeps exact recursive key/type shape, score formulas, weights, registries, execution and migration contracts',async()=>{
 const r=await manifestGET();assert.equal(r.status,200);assertHeader(r);const m=await r.json();
 assert.equal(digest(shape(m)),'4a72f518b707afcf8ddefd5cadacd7f0ae51cd74cdf591dc28a0ae4aa8272b69');
 assert.equal(digest(m.sources),'67d226c5e49dad0860881c43fb76954bf87386226100cc6634d0e334c3139847');
 const oldScores=clone(m.methodology.scores);assert.match(oldScores.scale,/same reference month/);assert.match(oldScores.scale,/seven days before/);
 oldScores.scale='Each signal is rounded to an integer and clamped to 0–100. The composite is rounded after renormalizing the eligible weights. Higher means more modeled cycle pressure, not a probability.';
 for(const row of [oldScores.tenSignalModel.resourcesFx,oldScores.inflation]){assert.ok(row.inputs.includes('WTI nominal 90-day lookback momentum'));assert.ok(row.inputs.includes('broad dollar nominal 90-day lookback momentum'));row.inputs=row.inputs.map(x=>x.replace('nominal 90-day lookback','90D'));}
 assert.equal(digest(oldScores),'ae60c8e06c239230b483e4a0aeb209dc737c50455adf5757f5a0631f79e1a8a8');
 assert.match(m.migration.contract,/Historical upstream migration plan only/);const migration={...m.migration,contract:'Keep /api/data response schema stable and point the frontend base URL to the AWS endpoint.'};
 assert.equal(digest({inspiration:m.inspiration,migration,execution:m.execution}),'4b6d07fa6119413a713c15b489514f2472dd1acd1f3e525d7312d3e7793f22b2');
 assert.match(m.methodology.publicationRule,/87%/);assert.match(m.methodology.publicationRule,/13%/);assert.match(m.methodology.publicationRule,/70%/);
 assert.match(m.methodology.sixForceContext.oil,/nominal|on or before/i);assert.match(m.methodology.correlations,/last.+month/i);
});
