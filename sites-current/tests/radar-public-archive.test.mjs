import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Store} from '../db/store.ts';
import {LocalD1} from './d1-adapter.mjs';
import {canonical,editionHashInput,sha256} from '../lib/economics/integrity.ts';
import {readRadarComparison} from '../lib/radar-comparison.ts';
import {Radar,validateRadar} from '../components/local-radar.tsx';
import {ChangeArchive} from '../components/change-archive.tsx';
import {publicEvents} from '../lib/public-release.ts';
import {SERIES} from '../lib/economics/registry.ts';
import {publicSeries} from '../lib/public-series.ts';

const db=new LocalD1();
globalThis.__brangeTestEnv={DB:db};
test.after(()=>{db.close();delete globalThis.__brangeTestEnv;});
const {GET:archive}=await import('../app/api/changes/route.ts');
const {GET:compare}=await import('../app/api/compare/route.ts');
const changes=query=>archive(new Request('https://example.test/api/changes?'+query));
const events=()=>new Store(db).listEvents(51,0,null,null,{publicOnly:true}).then(publicEvents);
function insert(id,seriesId='m2',payloadSeriesId=seriesId){
 const kind=seriesId?'NEW_OBSERVATION':'MODEL_REGIME_CHANGE';
 const event={id,seriesId:payloadSeriesId,kind,date:'2026-10-01',snapshotId:'fixture-only',previousSnapshotId:null,importance:60,before:1,after:2};
 db.db.prepare('INSERT INTO change_events VALUES (?,?,?,?,?)').run(id,'fixture-only',seriesId,kind,JSON.stringify(event));
}

test('public archive filters before pagination, including an exact final page and a hidden lookahead row',async()=>{
 for(let i=0;i<50;i++)insert('e'+i);
 for(const key of [null,'bitcoin','creditSpread','vix','sp500'])insert('hidden'+key,key);
 insert('inconsistent','m2','bitcoin');
 const initial=await events();
 const first=await (await changes('limit=50')).json();
 assert.equal(first.archive,'editorial');
 assert.equal(first.events.length,50);
 assert.equal(first.hasMore,false);
 assert.deepEqual(initial,first.events);
 const exact=render(h(ChangeArchive,{locale:'es',initialEvents:initial}));
 assert.match(exact,/<button disabled="">Página siguiente/);
 insert('visible','gold');
 const full=await events();
 const page=await (await changes('limit=50')).json();
 const next=await (await changes('limit=50&offset=50')).json();
 assert.equal(page.hasMore,true);
 assert.equal(next.hasMore,false);
 assert.equal(page.events.length,50);
 assert.deepEqual(next.events.map(e=>e.id),['e0']);
 assert.deepEqual([...page.events,...next.events],full);
 const visible=render(h(ChangeArchive,{locale:'es',initialEvents:full}));
 assert.match(visible,/<button>Página siguiente/);
 assert.equal(visible.match(/<article>/g)?.length,50);
 assert.equal((await (await changes('series=gold')).json()).events.length,1);
 assert.equal((await changes('series=bitcoin')).status,404);
});

test('Radar and archive hide restricted series and migrate old selections on load',()=>{
 const ids=['bitcoin','m2','creditSpread','gold','sp500','vix'];
 assert.deepEqual(validateRadar({version:1,baseline:null,seenAt:null,ids}).ids,['m2','gold']);
 for(const locale of ['es','en']){
  const html=render(h(ChangeArchive,{locale,initialEvents:[]}))+render(h(Radar,{locale,edition:null}));
  for(const key of SERIES.filter(s=>!publicSeries(s.key))){
   assert.ok(!html.includes('value="'+key.key+'"'));
   assert.ok(!html.includes(key.name[locale].replaceAll('&','&amp;')));
  }
  assert.match(html,/Mi Radar|My Radar/);
  assert.match(html,/archivo editorial anterior|legacy editorial archive/i);
 }
});

test('Radar compares two native editions without editorial IDs and with truthful paged totals',async t=>{
 const {edition}=JSON.parse(readFileSync('evidence/source-sample.json','utf8'));
 const other=structuredClone(edition);
 assert.ok(other.series.m2.length>51);
 for(const point of other.series.m2.slice(0,51))point.value+=1;
 other.committedAt=new Date(Date.parse(edition.committedAt)+3600000).toISOString();
 other.checkedAt=other.committedAt;
 other.contentHash=await sha256(canonical(editionHashInput(other)));
 other.id='bc-'+other.contentHash.slice(0,24);
 db.db.exec('CREATE TABLE IF NOT EXISTS shared_source_editions(id TEXT PRIMARY KEY, source_at TEXT NOT NULL, payload_json TEXT NOT NULL)');
 for(const e of [edition,other]){
  const provenance={mode:'BRANGE_NATIVE',origin:'/api/macro/data',sourceEditionAt:e.committedAt};
  db.db.prepare('INSERT INTO shared_source_editions VALUES (?,?,?)').run(e.id,e.committedAt,JSON.stringify({edition:e,provenance}));
 }
 assert.equal(db.db.prepare('SELECT COUNT(*) AS n FROM editions').get().n,0);
 const urls=[];
 t.mock.method(globalThis,'fetch',async url=>{
  const parsed=new URL(url,'https://example.test');
  urls.push(parsed);
  return compare(new Request(parsed));
 });
 const call=(offset,after=other.id)=>readRadarComparison(edition.id,after,offset,new AbortController().signal);
 const first=await call(0),last=await call(50);
 assert.equal(first.total,51);
 assert.equal(first.events.length,50);
 assert.equal(first.hasMore,true);
 assert.equal(last.events.length,1);
 assert.equal(last.hasMore,false);
 assert.equal(new Set([...first.events,...last.events].map(e=>e.id)).size,51);
 assert.ok(first.events.every(e=>e.kind==='OFFICIAL_REVISION'&&e.seriesId==='m2'));
 assert.ok(urls.every(u=>u.pathname==='/api/compare'&&String([...u.searchParams.keys()])==='before,after,offset'));
 await assert.rejects(call(0,'bc-000000000000000000000000'),/EDITION_NOT_FOUND/);
});
