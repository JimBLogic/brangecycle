import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MacroBridge} from '../components/macro-bridge.tsx';
import {ScopeGuide} from '../components/scope-guide.tsx';
import {ReadingModeProvider} from '../components/reading-mode.tsx';
import {publicHistoricalEdition} from '../lib/public-release.ts';
const {edition}=JSON.parse(readFileSync('evidence/source-sample.json'));
const render=props=>renderToStaticMarkup(h(ReadingModeProvider,null,h(MacroBridge,{locale:'es',historical:null,...props})));
test('empty macro view offers the original, status and an already-open simulator, not a dead updater or empty chart',()=>{
 const html=render({edition:null,mode:'empty'});
 assert.match(html,/Sin edición disponible en BrangeCycle/);
 assert.match(html,/href="https:\/\/austrian-business-cycle-monitor\.jimblogic\.chatgpt\.site\//);
 assert.match(html,/id="simulador-indice" open=""/);
 assert.match(html,/Sin puntuación actual verificable/);
 assert.doesNotMatch(html,/Actualiza[rn][^<]*dato|id="dashboard"/);
});
test('archive stays historical even if its original edition was complete; charts and correlation remain usable',()=>{
 const historical=publicHistoricalEdition(edition);
 assert.ok(historical);
 const html=render({edition:historical,historical,mode:'archive'});
 assert.match(html,/Archivo histórico · no es una edición actual/);
 assert.match(html,/Puntuación histórica, no actual/);
 assert.doesNotMatch(html,/Mayor desviación ponderada/);
 assert.match(html,/Serie del gráfico/);
 assert.match(html,/Laboratorio de correlaciones/);
 assert.match(html,new RegExp(edition.committedAt));
});
test('shared raw fallback identifies ABCM but cannot certify a native Brange score',()=>{
 const html=render({edition,mode:'shared'});
 assert.match(html,/Edición compartida por ABCM/);
 assert.doesNotMatch(html,/Mayor desviación ponderada/);
 assert.match(html,/Sin puntuación actual verificable/);
 assert.doesNotMatch(html,/Archivo histórico · no es una edición actual/);
});
test('scope works in both languages and has a direct route back, plus a non-data illustration caption',()=>{
 for(const [locale,route] of [['es','monitor-macro'],['en','macro-monitor']]){
  const html=renderToStaticMarkup(h(ScopeGuide,{locale}));
  assert.match(html,new RegExp('href="/'+locale+'/'+route+'"'));
  assert.match(html,/Licencias y atribución|Licensing and attribution/);
  assert.match(html,/No representa una serie real|Not a real data series/);
  assert.match(html,/atlas-day.*atlas-night/);
 }
});
test('native macro viewer reads saved data and does not ask browsers to trigger a refresh job',()=>{
 const monitor=readFileSync('lib/macro-core/app/monitor.tsx','utf8');
 assert.match(monitor,/fetch\("\/api\/macro\/data",\s*\{[^}]*method: "GET"/);
 assert.doesNotMatch(monitor,/scheduleDailyRefresh\(|method: "POST"/);
});
