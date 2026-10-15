import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {BitcoinProtocolLab} from '../components/bitcoin-protocol-lab.tsx';
import {BitcoinPage} from '../components/pages.tsx';
import {
 parseCoinGeckoBitcoinReference,monthlyCallsAtFixedInterval,assertCoinGeckoSponsorRights,
 COINGECKO_SOURCE_POLICY
} from '../lib/bitcoin/reference-quotes.ts';

const t='2026-10-15T08:00:00.000Z',epoch=Math.floor(Date.parse(t)/1000);
const sample=()=>({bitcoin:{usd:68935.25,eur:59122.5,last_updated_at:epoch-61,
 usd_market_cap:1.36e12,usd_24h_vol:2.2e10,usd_24h_change:-1.05}});

test('ES/EN standalone Bitcoin lab is interactive-looking SSR without upstream data or misleading live labels',()=>{
 for(const locale of ['es','en']){
  const html=renderToStaticMarkup(React.createElement(BitcoinProtocolLab,{locale}));
  assert.match(html,/data-feature="bitcoin-protocol-lab"/);
  assert.match(html,locale==='es'?/CÁLCULO LOCAL · SIN API/:/LOCAL MATH · NO API/);
  assert.match(html,locale==='es'?/Altura de bloque/:/Block height/);
  assert.match(html,/3[,.]125 BTC/);
  assert.match(html,locale==='es'?/353 sats/:/353 sats/);
  assert.match(html,/aria-live="polite"/);
  assert.match(html,/aria-pressed="true"/);
  assert.doesNotMatch(html,/CoinGecko|Kraken|Coinbase|wallet|fetch\(/);
 }
});

test('BitcoinPage includes fee and issuance tool without removing baseline quote or macro evidence',()=>{
 const props={locale:'en',quote:null,edition:null,events:[],lastCheck:null,tail:'',page:'bitcoin',now:Date.parse(t)};
 const html=renderToStaticMarkup(React.createElement(BitcoinPage,props));
 assert.match(html,/data-feature="bitcoin-protocol-lab"/);
 assert.match(html,/Bitcoin in the macro cycle/);
 assert.match(html,/SAVED VENUE QUOTE/);
 assert.match(html,/Verifiable money in an uncertain macro environment/);
});

test('CoinGecko Demo BTC-only sample validated independently of network access',()=>{
 const parsed=parseCoinGeckoBitcoinReference(sample(),t);
 assert.equal(parsed.kind,'AGGREGATED_INDICATIVE_REFERENCE');
 assert.equal(parsed.source,'coingecko-demo');
 assert.equal(parsed.usd,68935.25);
 assert.equal(parsed.eur,59122.5);
 assert.equal(parsed.ageSeconds,61);
 assert.equal(parsed.freshness,'RECENT');
 assert.equal(parsed.attribution,'Powered by CoinGecko');
 assert.equal(parsed.change24hPercent,-1.05);
 assert.equal(parsed.marketCapUsd,1.36e12);
});

test('CoinGecko old but valid observations are distinguishable from absent/error',()=>{
 for(const [seconds,expected] of [[181,'OLD'],[601,'STALE']]){
  const document=sample();document.bitcoin.last_updated_at=epoch-seconds;
  assert.equal(parseCoinGeckoBitcoinReference(document,t).freshness,expected);
 }
 const d=sample();delete d.bitcoin.usd_market_cap;delete d.bitcoin.usd_24h_vol;delete d.bitcoin.usd_24h_change;
 const parsed=parseCoinGeckoBitcoinReference(d,t);
 assert.equal(parsed.marketCapUsd,null);assert.equal(parsed.volume24hUsd,null);assert.equal(parsed.change24hPercent,null);
});

test('CoinGecko rejects malformed quotes, broken timestamps and non-BTC records',()=>{
 const invalid=[
  null,[],{}, {ethereum:{usd:1,eur:1,last_updated_at:epoch}},
  {bitcoin:{usd:0,eur:1,last_updated_at:epoch}},
  {bitcoin:{usd:'99',eur:1,last_updated_at:epoch}},
  {bitcoin:{usd:99,eur:NaN,last_updated_at:epoch}},
  {bitcoin:{usd:99,eur:1,last_updated_at:epoch+90}},
  {bitcoin:{usd:99,eur:1,last_updated_at:epoch-366*86400}},
  {bitcoin:{usd:99,eur:1,last_updated_at:epoch+0.2}}
 ];
 for(const doc of invalid)assert.throws(()=>parseCoinGeckoBitcoinReference(doc,t),/INVALID|MISSING|FUTURE|IMPLAUSIBLE/);
 assert.throws(()=>parseCoinGeckoBitcoinReference(sample(),'invalid'),/INVALID_COLLECTION/);
});

test('CoinGecko rate planning keeps 10-minute polling below Demo cap but never represents quota as enforced',()=>{
 assert.equal(monthlyCallsAtFixedInterval(600),4320);
 assert.equal(monthlyCallsAtFixedInterval(300),8640);
 assert.ok(monthlyCallsAtFixedInterval(60)>COINGECKO_SOURCE_POLICY.monthlyTrialCreditCeiling);
 assert.throws(()=>monthlyCallsAtFixedInterval(0),RangeError);
 assert.equal(COINGECKO_SOURCE_POLICY.publicDisplayApproval,'NOT_GRANTED_BY_THIS_CODE');
});

test('Commercial/sponsor display, archival and redistribution are fail closed without separate rights',()=>{
 const notLicensed={writtenPermission:false,publicDisplay:false,archiving:false,rawRedistribution:false};
 for(const mode of ['DISPLAY','ARCHIVE','REDISTRIBUTE'])assert.throws(()=>assertCoinGeckoSponsorRights(notLicensed,mode),/RIGHTS_UNVERIFIED/);
 assert.throws(()=>assertCoinGeckoSponsorRights({...notLicensed,writtenPermission:true},'DISPLAY'),/DISPLAY_NOT_APPROVED/);
 assert.throws(()=>assertCoinGeckoSponsorRights({...notLicensed,writtenPermission:true,publicDisplay:true},'ARCHIVE'),/ARCHIVAL_NOT_APPROVED/);
 assert.throws(()=>assertCoinGeckoSponsorRights({...notLicensed,writtenPermission:true,publicDisplay:true,archiving:true},'REDISTRIBUTE'),/REDISTRIBUTION_NOT_APPROVED/);
});
