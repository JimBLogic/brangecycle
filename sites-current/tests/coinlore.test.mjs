import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {LocalD1} from './d1-adapter.mjs';
import {collectReference,storedReference} from '../lib/macro-core/app/data/coinlore.ts';
import {ReferencePrice} from '../components/bitcoin-reference.tsx';
import {essentialServerUrl} from '../lib/macro-core/lib/network-policy.ts';

const testEnv={};
const now=Date.parse('2026-12-14T04:05:00Z');
const sample={data:{bitcoin:{nameid:'bitcoin',symbol:'BTC',id:'90',prices:{USD:'55000.54',EUR:'51000.76'}}},meta:{synced_at:'2026-12-14T04:00:00Z'}};
const good=await collectReference(async()=>Response.json(sample),()=>now);
test('one server request, no credentials or user data, exact allowlisted result',async()=>{
 let calls=0;
 const quote=await collectReference(async(url,init,policy)=>{
   calls++;
   assert.equal(essentialServerUrl(url).hostname,'api.coinlore.net');
   assert.equal(new URL(url).searchParams.get('ids'),'bitcoin');
   assert.equal(new URL(url).searchParams.get('vs'),'usd,eur');
   assert.equal(policy.maxAttempts,1);
   assert.deepEqual(init.headers,{Accept:'application/json'});
   return Response.json(sample);
 },()=>now);
 assert.equal(calls,1);
 assert.deepEqual(quote,{provider:'CoinLore',usd:55000.54,eur:51000.76,syncedAt:'2026-12-14T04:00:00.000Z',checkedAt:'2026-12-14T04:05:00.000Z'});
});
test('unavailable, stale, future, malformed or misidentified references fail closed',async()=>{
 for(const change of [d=>d.meta.synced_at='2026-12-14T02:00:00Z',d=>d.meta.synced_at='2026-12-15T00:00:00Z',d=>d.data.bitcoin.id='80',d=>d.data.bitcoin.symbol='ETH',d=>delete d.data.bitcoin.prices.USD,d=>d.data.bitcoin.prices.EUR='NaN']){
  const data=structuredClone(sample);change(data);
  assert.equal(await collectReference(async()=>Response.json(data),()=>now),null);
 }
 assert.equal(await collectReference(async()=>new Response('',{status:429})),null);
 assert.equal(await collectReference(async()=>{throw Error('offline')}),null);
 assert.equal(storedReference({...good,provider:'other'},now),null);
 assert.equal(storedReference(good,now+36*3600000),null);
});
test('D1 reader displays attributed price only, no fallback to private market quotes or visitor fetch',async t=>{
 const db=new LocalD1();testEnv.DB=db;globalThis.__brangeTestEnv=testEnv;
 t.after(()=>{db.close();delete testEnv.DB;delete globalThis.__brangeTestEnv;});
 const {readBitcoinReference}=await import('../lib/bitcoin-reference.ts');
 const add=db.db.prepare("INSERT INTO macro_snapshots VALUES(hex(randomblob(8)),?,'daily','mixed-transition','{}',?,'{}',datetime('now'))");
 add.run(new Date(now).toISOString(),JSON.stringify({bitcoin:{price:98765432},coinlore:good}));
 add.run(new Date(now+10000).toISOString(),JSON.stringify({bitcoin:{price:98765432}}));
 add.run(new Date(now+11000).toISOString(),JSON.stringify({coinlore:{...good,usd:'bad'}}));
 const mock=t.mock.method(globalThis,'fetch',async()=>{throw Error('no visitor calls');});
 const quote=await readBitcoinReference(now+20000);
 assert.deepEqual(quote,good);
 for(const locale of ['es','en']){
  const html=renderToStaticMarkup(h(ReferencePrice,{locale,quote}));
  assert.match(html,/www.coinlore.com/);assert.match(html,/EUR/);assert.match(html,/USD/);assert.match(html,/Última comprobación de esta cotización|Last check of this quote/);
  assert.doesNotMatch(html,/98765432/);
 }
 assert.equal(await readBitcoinReference(now+37*3600000),null);
 assert.equal(mock.mock.callCount(),0);
});
test('development checks use only public API paths, one attempt each and no quote logging',async()=>{
 const {inspectCryptoEndpoints}=await import('../scripts/check-crypto-apis.mjs');
 let calls=0;
 const results=await inspectCryptoEndpoints(async(url,init)=>{
   calls++;
   assert.deepEqual(init.headers,{Accept:'application/json'});
   assert.equal(init.redirect,'error');
   const u=new URL(url);
   if(u.hostname==='api.coingecko.com')return Response.json({bitcoin:{usd:50000}});
   if(u.hostname==='pro-api.coinmarketcap.com'){
     assert.match(u.pathname,/^\/public-api\//);
     return Response.json({data:[{id:1,symbol:'BTC',quote:{USD:{price:50000}}}]});
   }
   assert.equal(u.hostname,'api.coinlore.net');
   return Response.json(sample);
 });
 assert.equal(calls,3);
 assert.deepEqual(results.map(x=>x.status),['PASS','PASS','PASS']);
 assert.doesNotMatch(JSON.stringify(results),/50000|55000/);
});
test('a fresh public BTC price persists even without a new macro snapshot',async t=>{
 const db=new LocalD1();testEnv.DB=db;globalThis.__brangeTestEnv=testEnv;
 t.after(()=>{db.close();delete testEnv.DB;delete globalThis.__brangeTestEnv;});
 const {readBitcoinReference,saveBitcoinReference}=await import('../lib/bitcoin-reference.ts');
 const {Store}=await import('../db/store.ts');
 const store=new Store(db);
 const privateQuote={price:98765432,checkedAt:new Date(now-60000).toISOString()};
 await store.persistQuote(privateQuote);
 assert.equal(await saveBitcoinReference(good,now),true);
 assert.equal(await saveBitcoinReference({...good,usd:25000},now),false);
 assert.equal(await saveBitcoinReference({...good,provider:'other'},now),false);
 assert.deepEqual(await readBitcoinReference(now),good);
 assert.deepEqual(await store.quote(),privateQuote);
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM macro_snapshots').get().n,0);
 const checkedAt=new Date(now+5*60000).toISOString();
 const next={...good,usd:56000,checkedAt,syncedAt:checkedAt};
 assert.equal(await saveBitcoinReference(next,now+5*60000),true);
 assert.equal(await saveBitcoinReference({...good,checkedAt},now+5*60000),false);
 assert.deepEqual(await readBitcoinReference(now+5*60000),next);
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM bitcoin_quotes').get().n,2);
 assert.equal(await readBitcoinReference(now+37*3600000),null);
});

test('independent verified quote survives a failed compatibility read and vice versa',async t=>{
 const db=new LocalD1();testEnv.DB=db;globalThis.__brangeTestEnv=testEnv;
 t.after(()=>{db.close();delete testEnv.DB;delete globalThis.__brangeTestEnv;});
 const {readBitcoinReference,saveBitcoinReference}=await import('../lib/bitcoin-reference.ts');
 await saveBitcoinReference(good,now);
 db.db.prepare("INSERT INTO macro_snapshots VALUES('legacy',?,'daily','mixed','{}',?,'{}',?)").run(new Date(now).toISOString(),JSON.stringify({coinlore:good}),new Date(now).toISOString());
 testEnv.DB={prepare(sql){if(sql.includes('macro_snapshots'))throw Error('legacy read failed');return db.prepare(sql);}};
 assert.deepEqual(await readBitcoinReference(now),good);
 testEnv.DB={prepare(sql){if(sql.includes('bitcoin_quotes'))throw Error('current read failed');return db.prepare(sql);}};
 assert.deepEqual(await readBitcoinReference(now),good);
});
test('public reference API exposes only attributed saved quote; legacy spot stays withheld',async t=>{
 const db=new LocalD1();testEnv.DB=db;globalThis.__brangeTestEnv=testEnv;
 t.after(()=>{db.close();delete testEnv.DB;delete globalThis.__brangeTestEnv;});
 const {readBitcoinReference,saveBitcoinReference}=await import('../lib/bitcoin-reference.ts');
 const {GET}=await import('../app/api/bitcoin-reference/route.ts');
 const {GET:legacy}=await import('../app/api/bitcoin/route.ts');
 t.mock.method(Date,'now',()=>now);
 const request=new Request('https://example.test/api/bitcoin-reference');
 assert.equal((await GET(request)).status,503);
 await saveBitcoinReference({...good,secret:'never publish'},now);
 const r=await GET(request),data=await r.json();
 assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
 assert.deepEqual(data,{schema:'brange-bitcoin-reference-v1',scope:'saved-public-reference-not-live',...good});
 assert.equal((await legacy()).status,503);
 assert.deepEqual(await readBitcoinReference(now),good);
});
