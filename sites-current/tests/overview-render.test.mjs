import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {BetaEntryNotice} from '../components/beta-entry-notice.tsx';
import {link} from '../lib/routes.ts';
import {Overview} from '../components/pages.tsx';
import {DailyReadingPanel} from '../components/daily-reading.tsx';
import {dailyReading} from '../lib/daily-reading.ts';
const {edition}=JSON.parse(fs.readFileSync('evidence/source-sample.json'));
const props={edition,quote:null,lastCheck:edition.checkedAt,tail:'',page:'home',now:Date.now()};
const html=(locale,events=[],e=edition)=>renderToStaticMarkup(React.createElement(Overview,{...props,locale,events,edition:e}));
test('ES/EN overview keeps dated model status and readable text outside decorative art',()=>{
 for(const l of ['es','en']){const body=html(l);assert.ok(body.includes(l==='es'?'Última edición guardada':'Last stored edition'));assert.ok(body.includes('Provisional'));assert.ok(body.includes('/images/summit-dark-v2-480.avif'));assert.ok(body.includes('alt=""'));assert.ok(body.includes('width="960" height="480"'));assert.ok(body.includes(l==='es'?'Bitcoin y ciclos macroeconómicos desde una perspectiva austríaca.':'Bitcoin &amp; macro cycles through an Austrian lens.'));}
});
test('overview with no edition explains unavailable data instead of a numeric score',()=>{
 const body=html('en',[],null);assert.ok(body.includes('No validated economic edition yet'));assert.ok(body.includes('Score withheld'));assert.ok(!body.includes('52<span>'));assert.ok(body.includes('—'));
});
test('older edition events cannot become current overview headlines',()=>{
 const event={id:'fixture-old',kind:'MATERIAL_MOVE',seriesId:'m2',importance:85,before:771.111,after:992.222,date:'2026-10-01',snapshotId:'bc-000000000000000000000000',previousSnapshotId:null,sourceUrl:null};
 const body=html('en',[event]);assert.ok(body.includes('No verifiable native edition'));assert.ok(!body.includes('992.222'));
});
test('methodology and provider events stay out of economic headline cards',()=>{
 const events=['MODEL_POLICY_CHANGE','SOURCE_FAILOVER'].map(kind=>({id:kind,kind,seriesId:null,importance:90,before:'TEST_OLD',after:'TEST_NEW_POLICY',date:'2026-10-14',snapshotId:edition.id,previousSnapshotId:null,sourceUrl:null}));
 const body=html('en',events);assert.ok(!body.includes('TEST_NEW_POLICY'));assert.ok(body.includes('No verifiable native edition'));
});

test('advanced proof and simple show the same state, with no nonexistent evidence',()=>{
 for(const locale of ['es','en']){
  const reading=dailyReading(null,null);
  const simple=renderToStaticMarkup(React.createElement(DailyReadingPanel,{locale,reading}));
  const advanced=renderToStaticMarkup(React.createElement(DailyReadingPanel,{locale,reading,advanced:true}));
  assert.match(simple,/data-brief-state="missing"/);
  assert.match(advanced,/data-brief-state="missing"/);
  assert.ok(simple.includes(locale==='es'?'Ver evidencia':'See the evidence'));
  assert.ok(!simple.includes('daily-brief-proof'));
  assert.ok(advanced.includes(locale==='es'?'Aún no ejecutada':'Not run yet'));
  assert.ok(!advanced.includes('daily-brief-moves'));
 }
});
test('the mountain is the primary heading and precedes the beta dialogue and daily reading in both locales',()=>{
 for(const locale of ['es','en']){
  const body=renderToStaticMarkup(React.createElement(Overview,{...props,locale,events:[],afterHero:React.createElement(BetaEntryNotice,{locale}),belowReading:React.createElement('aside',{id:'secondary-help'})}));
  const order=['id="home-brand-heading"','id="beta-entry-title"','id="daily-brief-title"','id="secondary-help"'].map(marker=>body.indexOf(marker));
  assert.ok(order.every((pos,i)=>pos>=0&&(!i||pos>order[i-1])),order.join(','));
  assert.equal((body.match(/<h1(?:\s|>)/g)??[]).length,1);
 }
});

test('the homepage score action targets its focusable reading',()=>{
 for(const locale of ['es','en']){
  const body=html(locale);
  assert.match(body,/<a class="button primary" href="#home-coverage-title">/);
  assert.match(body,/<h2 id="home-coverage-title" tabindex="-1">/);
 }
});

test('entry notice renders closed, names financial limits and links to the full legal page',()=>{
 for(const locale of ['es','en']){
  const body=renderToStaticMarkup(React.createElement(BetaEntryNotice,{locale}));
  assert.match(body,/<dialog class="reading-dialog beta-entry-notice"/);
  assert.doesNotMatch(body,/<dialog[^>]+ open(?:[ =>])/);
  assert.ok(body.includes(locale==='es'?'No es asesoramiento financiero.':'Not financial advice.'));
  assert.ok(body.includes(`href="${link(locale,'legal')}"`));
  assert.match(body,/<form method="dialog"/);
 }
});

test('both reading modes show the current and comparison edition timestamps',()=>{
 const editionAt='2026-12-09T04:04:29.321Z', baselineAt='2026-12-08T04:02:38.135Z';
 for(const locale of ['es','en'])for(const advanced of [false,true]){
  const reading={...dailyReading(null,null),at:editionAt,baselineAt,state:'quiet'};
  const body=renderToStaticMarkup(React.createElement(DailyReadingPanel,{locale,reading,advanced}));
  for(const time of [editionAt,baselineAt])assert.ok(body.includes(`dateTime="${time}"`));
  assert.ok(body.includes(locale==='es'?'hora de Madrid':'Madrid time'));
 }
});
