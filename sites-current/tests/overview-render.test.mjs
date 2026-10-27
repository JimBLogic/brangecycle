import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {Overview} from '../components/pages.tsx';
const {edition}=JSON.parse(fs.readFileSync('evidence/source-sample.json'));
const props={edition,quote:null,lastCheck:edition.checkedAt,tail:'',page:'home',now:Date.now()};
const html=(locale,events=[],e=edition)=>renderToStaticMarkup(React.createElement(Overview,{...props,locale,events,edition:e}));
test('ES/EN overview keeps dated model status and readable text outside decorative art',()=>{
 for(const l of ['es','en']){const body=html(l);assert.ok(body.includes(l==='es'?'Última edición guardada':'Last stored edition'));assert.ok(body.includes('Provisional'));assert.ok(body.includes('/images/scene-horizon-v3-360.avif'));assert.ok(body.includes('alt=""'));assert.ok(body.includes('width="1536" height="1024"'));assert.ok(body.includes(l==='es'?'Bitcoin y ciclos macroeconómicos desde una perspectiva austríaca.':'Bitcoin &amp; macro cycles through an Austrian lens.'));}
});
test('overview with no edition explains unavailable data instead of a numeric score',()=>{
 const body=html('en',[],null);assert.ok(body.includes('No validated economic edition yet'));assert.ok(body.includes('Score withheld'));assert.ok(!body.includes('52<span>'));assert.ok(body.includes('—'));
});
test('older edition events cannot become current overview headlines',()=>{
 const event={id:'fixture-old',kind:'MATERIAL_MOVE',seriesId:'m2',importance:85,before:771.111,after:992.222,date:'2026-10-01',snapshotId:'bc-000000000000000000000000',previousSnapshotId:null,sourceUrl:null};
 const body=html('en',[event]);assert.ok(body.includes('No verified material changes between editions'));assert.ok(!body.includes('992.222'));
});
test('methodology and provider events stay out of economic headline cards',()=>{
 const events=['MODEL_POLICY_CHANGE','SOURCE_FAILOVER'].map(kind=>({id:kind,kind,seriesId:null,importance:90,before:'TEST_OLD',after:'TEST_NEW_POLICY',date:'2026-10-14',snapshotId:edition.id,previousSnapshotId:null,sourceUrl:null}));
 const body=html('en',events);assert.ok(!body.includes('TEST_NEW_POLICY'));assert.ok(body.includes('No verified material changes between editions'));
});
