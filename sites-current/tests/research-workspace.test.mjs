import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {ResearchNavigation,RESEARCH_GROUPS} from '../components/research-navigation.tsx';import {translatedAnchor} from '../components/locale-link.tsx';import {Overview} from '../components/pages.tsx';import {ROUTES,link} from '../lib/routes.ts';
const {edition}=JSON.parse(fs.readFileSync('evidence/source-sample.json'));
test('task navigation reaches every existing route once, in ES and EN',()=>{const pages=RESEARCH_GROUPS.flatMap(g=>[...g.pages]);assert.deepEqual([...pages].sort(),Object.keys(ROUTES).sort());for(const locale of ['es','en']){const h=renderToStaticMarkup(React.createElement(ResearchNavigation,{locale,active:'status',mobile:true}));for(const k of pages)assert.ok(h.includes(`href="${link(locale,k)}"`));assert.equal((h.match(/aria-current="page"/g)||[]).length,1);}});
test('desktop groups use native disclosures and preserve direct explorer access',()=>{const h=renderToStaticMarkup(React.createElement(ResearchNavigation,{locale:'en',active:'cycle'}));assert.ok(h.includes('name="research-navigation"'));assert.ok(h.includes('data-active="true"'));assert.ok(h.includes('href="/en/signals"'));assert.ok(!h.includes('role="menu"'));});
test('overview has one model summary, stable section anchors and links to the full Radar',()=>{for(const locale of ['es','en']){const h=renderToStaticMarkup(React.createElement(Overview,{locale,edition,events:[],quote:null,lastCheck:edition.checkedAt,lastOutcome:'COMPLETED',tail:'',page:'home',now:Date.parse(edition.committedAt)}));assert.equal((h.match(/class="cycle-summary section"/g)||[]).length,1);for(const id of ['cycle-reading','changes','key-signals'])assert.ok(h.includes(`id="${id}"`));assert.ok(h.includes(`href="${link(locale,'radar')}"`));assert.ok(!h.includes('Restablecer mi Radar'));assert.ok(!h.includes('Guardar esta edición como referencia'));assert.ok(h.indexOf('id="changes"')<h.indexOf('id="cycle-reading"'));}});

test('mobile shows a short visible navigation and exposes each remaining destination through More',()=>{
 for(const locale of ['es','en']){
  const body=renderToStaticMarkup(React.createElement(ResearchNavigation,{locale,active:'bitcoin',mobile:true}));
  const primary=body.split('<details')[0],more=body.split('<details')[1];
  for(const key of ['home','macro','bitcoin','learn','radar','signals'])assert.ok(primary.includes(`href="${link(locale,key)}"`));
  assert.equal((primary.match(/<a /g)??[]).length,7);
  assert.ok(primary.includes('href="'+link(locale,'home')+'#daily-brief-title"'));
  assert.ok(primary.includes('href="'+link(locale,'bitcoin')+'" aria-current="page"'));
  assert.equal((primary.split('</div>')[0].match(/<a /g)??[]).length,5);
  assert.doesNotMatch(more,/data-active="true"/);
  for(const key of Object.keys(ROUTES))assert.equal(body.split(`href="${link(locale,key)}"`).length,2);
 }
});

test('locale switching keeps stable shared places but not mode-specific or unknown fragments',()=>{
 assert.equal(translatedAnchor('home','#index-reading-title'),'#index-reading-title');
 assert.equal(translatedAnchor('home','#changes'),'#changes');
 assert.equal(translatedAnchor('macro','#dashboard'),'#dashboard');
 assert.equal(translatedAnchor('home','#laboratorio'),'');
 assert.equal(translatedAnchor('signals','#dashboard'),'');
});
