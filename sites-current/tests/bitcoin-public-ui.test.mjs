import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {convertBitcoinUnits} from '../components/bitcoin-units.tsx';
import {BitcoinPage, Overview, SignalsPage} from '../components/pages.tsx';
import {SignalChart} from '../components/chart.tsx';
import {BY_KEY,SERIES} from '../lib/economics/registry.ts';
import {publicSeries} from '../lib/public-series.ts';
import {link} from '../lib/routes.ts';

const {edition}=JSON.parse(readFileSync('evidence/source-sample.json','utf8'));
const props={edition,events:[],lastCheck:edition.checkedAt,quote:null,now:Date.parse(edition.committedAt)};
const render=(component,options)=>renderToStaticMarkup(createElement(component,{...props,...options}));
const restricted=SERIES.filter(d=>!publicSeries(d.key));

test('BTC and sats convert exactly across decimal separators and satoshi boundaries',()=>{
 for (const locale of ['es','en']) {
  for (const [btc,sats] of [['1','100000000'],['0.00000001','1'],['0','0'],['0.00000029','29'],['0.001','100000'],['20999999.99999999','2099999999999999']]) {
   assert.equal(convertBitcoinUnits(btc,'btc',locale),sats);
   assert.equal(convertBitcoinUnits(btc.replace('.',','),'btc',locale),sats);
   assert.equal(convertBitcoinUnits(sats,'sats',locale),locale==='es'?btc.replace('.',','):btc);
  }
  assert.equal(convertBitcoinUnits('001.0100','btc',locale),'101000000');
  assert.equal(convertBitcoinUnits('','sats',locale),'');
  assert.equal(convertBitcoinUnits('','btc',locale),'');
  assert.equal(convertBitcoinUnits(',5','btc',locale),'50000000');
  for(const bad of ['0.000000001','1e8','-1','1,000.00','1 000','NaN','+2','Infinity','0x10']){
   assert.equal(convertBitcoinUnits(bad,'btc',locale),null);
   assert.equal(convertBitcoinUnits(bad,'sats',locale),null);
  }
  assert.equal(convertBitcoinUnits('1.5','sats',locale),null);
 }
});

test('public Bitcoin view works without a quote or edition, never renders private prices or a stale quote placeholder',()=>{
 for(const locale of ['es','en'])for(const data of [edition,null]){
  const h=render(BitcoinPage,{locale,edition:data,quote:{price:98765432,provider:'not-public-provider',observedAt:edition.checkedAt}});
  assert.doesNotMatch(h,/not-public-provider|COTIZACIÓN GUARDADA|SAVED VENUE QUOTE|Datos anteriores|Previously verified data|api\/signals\/bitcoin/);
  assert.match(h,/inputMode="decimal"/i);
  assert.match(h,/inputMode="numeric"/i);
  assert.match(h,/value="100000000"/);
  assert.match(h,/aria-live="polite"/);
  assert.ok(h.includes(BY_KEY.bitcoin.sourceUrl));
  assert.ok(h.includes('https://mempool.space/'));
  assert.ok(h.includes(link(locale,'learn','bitcoin')));
  if(data)for(const key of ['m2','gold','dollar'])assert.ok(h.includes(link(locale,'signals',BY_KEY[key].slug)));
 }
});

test('restricted signal details offer original sources instead of charts or failing downloads',()=>{
 for(const locale of ['es','en'])for(const d of restricted){
  const h=render(SignalsPage,{locale,tail:d.slug});
  assert.ok(h.includes(d.sourceUrl));
  assert.match(h,/No publicada en la beta|Not published in the beta/);
  assert.doesNotMatch(h,/chart-card|api\/signals\/|<select|signal-detail-value/);
  if(d.key==='bitcoin')assert.ok(h.includes(link(locale,'bitcoin')));
 }
});

test('chart only offers compatible public comparisons and CSV for available permitted series',()=>{
 const points=[{date:'2026-01-01',value:1},{date:'2026-01-02',value:2}];
 for(const d of SERIES){
  const h=render(SignalChart,{locale:'en',definition:d,points});
  for(const other of SERIES){
   const offered=publicSeries(d.key)&&publicSeries(other.key)&&d.frequency===other.frequency&&d.key!==other.key;
   assert.equal(h.includes('<option value="'+other.slug+'">'),offered,d.key+' / '+other.key);
  }
  assert.equal(h.includes('format=csv'),publicSeries(d.key)&&d.download);
 }
 const blank=render(SignalChart,{locale:'es',definition:BY_KEY.m2,points:[]});
 assert.doesNotMatch(blank,/format=csv|<select/);
});

test('home features three usable public series, replacing missing or stale preferred signals',()=>{
 const altered=structuredClone(edition);
 altered.observations.m2.value=null;
 altered.observations.gold.freshnessStatus='STALE';
 for(const locale of ['es','en']){
  const h=render(Overview,{locale,edition:altered}).split('id="key-signals"')[1].split('</section>')[0];
  assert.equal(h.match(/class="signal-card"/g)?.length,3);
  for(const key of ['yieldCurve','dollar','treasury10y'])assert.ok(h.includes(link(locale,'signals',BY_KEY[key].slug)));
  for(const d of restricted)assert.ok(!h.includes(link(locale,'signals',d.slug)));
 }
});
