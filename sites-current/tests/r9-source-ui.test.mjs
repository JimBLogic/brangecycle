import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import Monitor from '../lib/macro-core/app/monitor.tsx';
import {publicMacro,publicHistoricalEdition} from '../lib/public-release.ts';
import {CyclePage,TrustPage} from '../components/pages.tsx';
import {readingEvidence} from '../lib/reading-evidence.ts';
import {BY_KEY} from '../lib/economics/registry.ts';
import {unitText} from '../lib/routes.ts';

const raw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json'));
const sample=JSON.parse(readFileSync('evidence/source-sample.json')).edition;
const locales=['en','es'];
const qurl='https://fred.stlouisfed.org/series/GFDEBTN';
const turl='https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/';
const eiaurl='https://www.eia.gov/dnav/pet/pet_pri_spt_s1_d.htm';
const renderMonitor=(locale,input)=>render(h(Monitor,{locale,initialData:input}));
const strip=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const block=(html,css)=>html.match(new RegExp('<article class="six-force-card force-'+css+'[^"]*"[^>]*>[\\s\\S]*?<\\/article>'))?.[0]??'';
function projection(d){
 const old=Date.now;
 try{Date.now=()=>Date.parse(raw.requestedAt);return publicMacro(d);}
 finally{Date.now=old;}
}
const withDebt=(day)=>{
 const x=structuredClone(raw);
 x.series.treasuryDebt=[{date:day.replace('2026','2025'),value:30000},{date:day,value:33000}];
 x.freshness.find(r=>r.key==='oil').source='eia';
 return projection(x);
};
test('six-force debt links reflect the actual computed branch, not merely retained daily debt, and EIA is not FRED',()=>{
 for(const locale of locales){
  const fresh=withDebt('2026-10-25'),stale=withDebt('2026-10-01');
  assert.equal(fresh.derived.sixForce.forces.debt.sourceKey,'treasuryDebt');
  assert.equal(stale.derived.sixForce.forces.debt.sourceKey,'federalDebt');
  for(const [d,url,marker,other] of [[fresh,turl,/U\.S\. Treasury · Fiscal Data/,qurl],[stale,qurl,/FRED · GFDEBTN/,turl]]){
   const html=renderMonitor(locale,d),debt=block(html,'debt'),oil=block(html,'oil');
   assert.ok(debt);assert.ok(debt.includes(url));assert.match(debt,marker);assert.ok(!debt.includes(other));
   assert.ok(oil.includes(eiaurl));assert.match(oil,/EIA · WTI/);
   assert.doesNotMatch(oil,/FRED · EIA|href="https:\/\/fred\.stlouisfed\.org\/series\/DCOILWTICO"/);
   const btc=block(html,'bitcoin');assert.ok(btc);assert.doesNotMatch(btc,/<time|six-force-value/);
  }
  // Even when the model uses quarterly debt, the separate latest-value tape correctly labels retained daily debt.
  const text=strip(renderMonitor(locale,stale));
  assert.match(text,locale==='es'?/observación diaria conservada/:/retained daily observation/);
 }
});

test('public monitor points to the current BrangeCycle project and preserves explicitly archived ABCM lineage',()=>{
 for(const locale of locales){
  const html=renderMonitor(locale,withDebt('2026-10-01'));
  assert.ok(html.includes('https://github.com/JimBLogic/brangecycle'));
  assert.ok(html.includes('https://github.com/JimBLogic/AustrianBusinessCycleMonitor'));
  assert.match(html,locale==='es'?/MARCO OPERATIVO DE BRANGECYCLE · ORIGEN ABCM/:/BRANGECYCLE OPERATIONAL FRAMEWORK · ABCM ORIGIN/);
  assert.match(html,locale==='es'?/ABCM · archivo histórico/:/ABCM · historical archive/);
  assert.doesNotMatch(html,/ABCM OPERATIONAL FRAMEWORK|MARCO OPERATIVO DE ABCM|Maintained history|Historial mantenido|ABCM Aprende/);
 }
});

test('fiscal table uses verified daily operand and neutral vintage base without changing stored registry',()=>{
 const e=publicHistoricalEdition(sample),row=readingEvidence(e).find(r=>r.key==='fiscalImpulse');
 assert.equal(row.windowStatus,'verified');
 assert.deepEqual(row.sources,['treasuryDebt']);
 const props={edition:e,quote:null,events:[],lastCheck:e.checkedAt,tail:'',now:Date.parse(e.checkedAt)};
 assert.equal(BY_KEY.industrialProduction.unit,'index · 2017 = 100');
 for(const locale of locales){
  const html=render(h(CyclePage,{...props,locale,page:'cycle'}));
  const fiscal=html.match(/<tr><th scope="row">(?:Fiscal impulse|Impulso fiscal)<div class="input-links">[\s\S]*?<\/tr>/)?.[0];
  assert.ok(fiscal);assert.ok(fiscal.includes(turl));
  assert.doesNotMatch(fiscal,/\/signals\/federal-debt|\/senales\/federal-debt/);
  const withheld=render(h(CyclePage,{...props,edition:null,locale,page:'cycle'}));
  const candidate=withheld.match(/<tr><th scope="row">(?:Fiscal impulse|Impulso fiscal)<div class="input-links">[\s\S]*?<\/tr>/)?.[0];
  assert.match(candidate,locale==='es'?/Fuentes posibles/:/Possible sources/);
  assert.ok(candidate.includes(turl));
  assert.equal(unitText(locale,BY_KEY.industrialProduction.unit),locale==='es'?'puntos de índice':'index points');
  const sources=render(h(TrustPage,{...props,locale,page:'sources'}));
  assert.match(sources,locale==='es'?/Excluida por política pública/:/Excluded by public policy/);
  assert.doesNotMatch(sources,/2017 = 100/);
  assert.ok(sources.includes(turl));
 }
});

test('unsupported provider/series pairs route to the data contract, never invented FRED or unrelated annual World Bank feeds',()=>{
 for(const locale of locales){
  for(const [key,provider,force] of [['oil','dbnomics','oil'],['oil','unrecognized','oil'],['federalDebt','worldbank','debt']]){
   const d=withDebt('2026-10-01');d.freshness.find(f=>f.key===key).source=provider;
   const body=block(renderMonitor(locale,d),force);
   assert.ok(body.includes('href="/api/macro/data-manifest"'));
   assert.doesNotMatch(body,/href="https:\/\/(?:fred\.stlouisfed\.org|data\.worldbank\.org|www\.eia\.gov)/);
  }
 }
});

test('FRED label and delivery link require canonical series id even in direct non-native rendered objects',()=>{
 for(const locale of locales)for(const source of ['api','csv']){
  const d=withDebt('2026-10-01'),oil=d.freshness.find(f=>f.key==='oil');
  oil.source=source;
  for(const id of ['DCOILWTICO','NOT_THE_SERIES',undefined,'']){
   oil.id=id;
   for(const nativeMarker of [d.editionVariant,undefined]){
    const body=block(renderMonitor(locale,{...d,editionVariant:nativeMarker}),'oil');
    assert.ok(body);
    if(id==='DCOILWTICO'){
     assert.ok(body.includes('href="https://fred.stlouisfed.org/series/DCOILWTICO"'));
     assert.match(body,source==='api'?/FRED REST · WTI/:/FRED · WTI/);
    }else{
     assert.ok(body.includes('href="/api/macro/data-manifest"'));
     assert.doesNotMatch(body,/href="https:\/\/fred\.stlouisfed\.org|FRED(?: REST)? · WTI/);
    }
   }
  }
 }
});
