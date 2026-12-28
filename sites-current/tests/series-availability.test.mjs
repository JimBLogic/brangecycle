import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {SeriesAvailability,RestrictedSeriesNotice} from '../components/series-availability.tsx';
const privatePoint={date:'2026-12-09',value:987654321.19};
const catalog={latest:{m2:{date:'2026-10-01',value:23532.8},federalDebt:{date:'2026-04-01',value:39462398},gold:{date:'2026-11-01',value:3821},bitcoin:privatePoint,sp500:privatePoint,vix:privatePoint,creditSpread:privatePoint},freshness:[{key:'federalDebt',status:'stale',error:null}]};
test('catalog has all twenty rows, dates for permitted data, and no market values even if supplied',()=>{
 for(const locale of ['es','en']){
  const html=renderToStaticMarkup(createElement(SeriesAvailability,{locale,macro:catalog}));
  assert.equal((html.match(/data-series=/g)??[]).length,20);
  assert.match(html,/data-series="federalDebt" data-series-state="stale"/);
  assert.match(html,/data-series="gold" data-series-state="available"/);
  assert.match(html,/2026-11/);
  assert.match(html,/data-series="unemployment" data-series-state="missing"/);
  for(const key of ['bitcoin','sp500','vix','creditSpread'])assert.match(html,new RegExp('data-series="'+key+'" data-series-state="restricted"'));
  assert.doesNotMatch(html,/987[.,]?654[.,]?321|2026-12-09|<button\b/);
  assert.match(html,/blockchain\.com\/explorer\/charts\/market-price/);
 }
});
test('BTC notice distinguishes quote from historical observations',()=>{
 const html=renderToStaticMarkup(createElement(RestrictedSeriesNotice,{locale:'es',sourceUrl:'https://example.com',bitcoin:true}));
 assert.match(html,/cotización y el histórico diario/);
});

test('status summary separates visible observations, stale, retained, missing and restricted',()=>{
 const mixed={latest:{...catalog.latest,oil:{date:'2026-12-22',value:80}},freshness:[...catalog.freshness,{key:'oil',status:'last-known-good',error:'SOURCE_UNAVAILABLE'}]};
 for(const locale of ['es','en']){
  const html=renderToStaticMarkup(createElement(SeriesAvailability,{locale,macro:mixed}));
  const counts=Object.fromEntries([...html.matchAll(/data-catalog-category="([^"]+)"><dt>[^<]+<\/dt><dd>(\d+)<\/dd>/g)].map(m=>[m[1],Number(m[2])]));
  assert.deepEqual(counts,{available:2,stale:1,retained:1,missing:12,restricted:4});
  assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),20);
  assert.match(html,locale==='es'?/no el peso del índice/:/not index weight/);
  assert.ok(html.includes(locale==='es'?'/es/ciclo':'/en/cycle'));
  assert.doesNotMatch(html,/987[.,]?654[.,]?321|SOURCE_UNAVAILABLE/);
 }
});

test('a saved last-known-good observation is retained, even if freshness is within frequency',()=>{
 const edition={observations:{m2:{value:123,observationDate:'2026-11-01',freshnessStatus:'CURRENT',fallbackRole:'LAST_KNOWN_GOOD'}}};
 const html=renderToStaticMarkup(createElement(SeriesAvailability,{locale:'en',edition}));
 assert.match(html,/data-series="m2" data-series-state="retained"/);
});
