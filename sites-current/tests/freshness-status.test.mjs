import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {FreshnessStatus} from '../components/freshness-status.tsx';

const edition = '2026-12-09T04:02:00.000Z';
const checked = '2026-12-10T04:03:00.000Z';
const attempted = '2026-12-10T05:02:00.000Z';
const row = {lastCheckedAt:checked,lastAttemptAt:null,checkedToday:true,state:'checked'};
const render = (locale, check, editionAt=edition) => renderToStaticMarkup(createElement(FreshnessStatus,{locale,check,editionAt}));

test('public freshness keeps provider check and saved edition distinct in both languages',()=>{
 for(const [locale,first,second] of [['es','Última comprobación de fuentes','Edición guardada'],['en','Last source check','Saved edition']]){
  const html=render(locale,row);
  assert.match(html,new RegExp(first+'.*'+checked.replaceAll('.','\\.')+'.*'+second+'.*'+edition.replaceAll('.','\\.')));
  assert.doesNotMatch(html,/<button\b/);
 }
});

test('missing or incomplete evidence cannot look like a successful check of an older edition',()=>{
 const partial=render('es',{...row,state:'partial',lastAttemptAt:attempted});
 assert.match(partial,/Último intento incompleto/);
 assert.ok(partial.indexOf(checked)<partial.indexOf(attempted)&&partial.indexOf(attempted)<partial.indexOf(edition));
 const missing=render('en',{...row,state:'checked',lastCheckedAt:'bad',lastAttemptAt:null});
 assert.match(missing,/No verified check recorded yet/);
 assert.match(missing,/no verified time/);
 assert.ok(!missing.includes('datetime="bad"'));
 const late=render('es',{...row,state:'overdue',checkedToday:false});
 assert.match(late,/sin verificación en 24 h/);
});

test('ES/EN main and Monitor wire the automatic status with no controls or writes for checking providers',()=>{
 const route=readFileSync('app/[locale]/[[...path]]/page.tsx','utf8');
 const monitor=readFileSync('lib/macro-core/app/monitor.tsx','utf8');
 assert.match(route,/readPublicFreshness\(now\)/);
 assert.match(route,/now=current\.now/);
 assert.match(route,/freshnessStatus=\{check&&<FreshnessStatus/);
 assert.match(route,/afterHero=\{<><BetaEntryNotice.*<FreshnessStatus/);
 assert.doesNotMatch(monitor,/Check saved edition|Consultar edición guardada|Cuándo actualizar|When to refresh|load\(true/);
 assert.doesNotMatch(monitor,/method:\s*["']POST/);
 assert.match(monitor,/if \(needsReadback\) void load\(controller.signal\)/);
 assert.match(monitor,/Guardar referencia local/);
});

test('today’s 05:00 window is distinct from a recent previous-window check',()=>{
 for(const locale of ['es','en']){
  const html=render(locale,{...row,checkedToday:false});
  assert.match(html,/data-window="not-verified"/);
  assert.match(html,locale==='es'?/aún sin cierre verificado/:/no verified completion yet/);
  assert.match(render(locale,row),/data-window="verified"/);
  assert.match(render(locale,{...row,lastCheckedAt:'bad'}),/data-window="not-verified"/);
 }
});

test('latest query and previous durable verification show distinct dates after an incomplete attempt',()=>{
 const html=render('en',{lastCheckedAt:attempted,lastVerifiedAt:checked,lastAttemptAt:attempted,checkedToday:true,state:'partial'});
 assert.match(html,/Last verification with stored edition/);
 assert.ok(html.includes(checked)&&html.includes(attempted));
});
