import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {HomeCoveragePanel} from '../components/home-hero.tsx';
import {FreshnessStatus} from '../components/freshness-status.tsx';
import {SeriesAvailability} from '../components/series-availability.tsx';
import {StatusStrip} from '../components/status.tsx';
import {Overview,CycleSummary,TrustPage} from '../components/pages.tsx';
import {ResearchDesk} from '../components/research-desk.tsx';
import {PublicDataGuide} from '../components/feature-help.tsx';
import {link} from '../lib/routes.ts';
import {homeCoverage} from '../lib/home-coverage.ts';
import {publicHistoricalEdition,publicMacro} from '../lib/public-release.ts';
import Monitor from '../lib/macro-core/app/monitor.tsx';
import {ResearchPairLab} from '../components/research-pair-lab.tsx';

// A frozen historical source fixture, not a reading for today's edition.
const raw=JSON.parse(readFileSync('evidence/source-sample.json','utf8')).edition;
const maxEdition=()=>publicHistoricalEdition({...raw,series:{...raw.series,
  debtToGdp:[...raw.series.debtToGdp,{date:'2026-04-01',value:125}]}});
const partialEdition=()=>publicHistoricalEdition(structuredClone(raw));
const locales=['es','en'];
const visible=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const coverageHtml=(locale,coverage)=>render(h(HomeCoveragePanel,{locale,coverage}));
function freezeDeep(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    Object.values(value).forEach(freezeDeep);
    Object.freeze(value);
  }
  return value;
}
function counts(html){
  return Object.fromEntries([...html.matchAll(/data-catalog-category="([^"]+)"><dt>[^<]+<\/dt><dd>(\d+)<\/dd>/g)].map(m=>[m[1],Number(m[2])]));
}

for(const locale of locales){
  test(`${locale}: actual homepage hero repeats the verified public score and explains the policy cap`,()=>{
    const edition=maxEdition();
    const props={locale,edition,quote:null,events:[],lastCheck:edition.checkedAt,page:'home',tail:'',now:Date.parse(edition.checkedAt)};
    const html=render(h(Overview,props));
    const hero=html.match(/<section\b[^>]*aria-labelledby="home-brand-heading"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(hero);
    assert.match(visible(hero),/54\s*\/\s*100/);
    assert.match(visible(hero),locale==='es'?/87\s*% del peso original/:/87\s*% of original weight/);
    assert.match(visible(hero),locale==='es'?/Máximo público:\s*87\s*%/:/Public maximum:\s*87\s*%/);
    assert.match(visible(hero),locale==='es'?/No es una probabilidad de recesión/:/Not a probability of recession/);
    assert.match(hero,/href="#home-coverage-title"/);
    const absent=render(h(Overview,{...props,edition:null,historical:edition}));
    const absentHero=absent.match(/<section\b[^>]*aria-labelledby="home-brand-heading"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(absentHero);
    assert.match(visible(absentHero),locale==='es'?/Sin puntuación actual verificable/:/No verifiable current score/);
    assert.doesNotMatch(visible(absentHero),/54\s*\/\s*100/,'Archived score must not become the current hero score');
  });

  test(`${locale}: advanced observations table refuses private values, dates and provider metadata injected into an otherwise projected edition`,()=>{
    const clean=maxEdition();
    const privateObservation={value:987654321.19,observationDate:'2041-01-17',sourceUrl:'https://example.invalid/private-source',providerId:'private-source-sentinel',freshnessStatus:'CURRENT',validationStatus:'VALID'};
    const adversarial={...clean,observations:{...clean.observations,bitcoin:privateObservation,creditSpread:privateObservation}};
    const html=render(h(ResearchDesk,{locale,edition:freezeDeep(adversarial)}));
    // Scope: only the explicit observation board. The caller must still provide
    // a permission-filtered edition; this is not a replacement for server filtering.
    const board=html.match(/<section[^>]*id="observaciones"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(board);
    const restricted=board.match(/<tr[^>]*data-observation-visibility="restricted"[^>]*>[\s\S]*?<\/tr>/g);
    assert.equal(restricted.length,2);
    for(const row of restricted){
      assert.match(row,/<td>—<\/td><td>—<\/td>/);
      assert.match(visible(row),locale==='es'?/No publicada en la beta/:/Not published in the beta/);
      assert.doesNotMatch(row,/987[.,]?654[.,]?321|2041-01-17|private-source/);
    }
    assert.equal((board.match(/data-observation-visibility="public"/g)??[]).length,6);
    assert.match(board,/https:\/\//,'Original source remains accessible');
  });

  test(`${locale}: cycle and method explain no verifiable score, source-check freshness and distinct clocks`,()=>{
    const summary=render(h(CycleSummary,{locale,edition:null}));
    assert.match(visible(summary),locale==='es'?/Sin puntuación actual verificable/:/No verifiable current score/);
    assert.doesNotMatch(summary,/<div class="score-number">—<span>\/ 100/);
    assert.ok(summary.includes(`href="${link(locale,'method')}"`));
    const method=render(h(TrustPage,{locale,edition:null,quote:null,events:[],lastCheck:null,tail:'',page:'method',now:Date.parse(raw.checkedAt)}));
    assert.match(visible(method),locale==='es'?/última comprobación válida de las fuentes.*36 horas/:/last valid source check.*36 hours/);
    assert.match(visible(method),locale==='es'?/Una edición antigua no se retiene solo por su fecha de guardado/:/An older edition is not withheld simply because of its saved date/);
    const guide=render(h(PublicDataGuide,{locale}));
    assert.match(guide,/id="how-it-works"/);
    assert.match(guide,/id="glossary"/);
    assert.ok(guide.includes(`href="${link(locale,'sources')}"`));
  });
  test(`${locale}: restricted input cannot manufacture a correlation even if synthetic series are passed directly`,()=>{
    const series=freezeDeep({bitcoin:Array.from({length:38},(_,i)=>({month:2020*12+i,value:100+i*i})),
      m2:Array.from({length:38},(_,i)=>({month:2020*12+i,value:200+i*i+i}))});
    const box=render(h(ResearchPairLab,{locale,series}));
    assert.match(visible(box),locale==='es'?/no publicada en la beta/:/not published in the beta/);
    assert.match(visible(box),locale==='es'?/No se calcula: una de las series no se publica en la beta/:/Not computed: one of the series is not published in the beta/);
    assert.match(visible(box),/n = 0\s*\/\s*36/);
    assert.doesNotMatch(box,/class="lab-scatter"/);
  });

  test(`${locale}: public macro monitor distinguishes a model hold from actual below-threshold weight and source count`,t=>{
    const macroRaw=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json','utf8'));
    t.mock.method(Date,'now',()=>Date.parse(macroRaw.requestedAt));
    const held=freezeDeep(publicMacro({...macroRaw,provenance:{...macroRaw.provenance,modelStatus:'withheld'}}));
    assert.equal(held.provenance.availableWeight,0);
    assert.equal(held.derived.scores.composite,null);
    const heldHtml=render(h(Monitor,{locale,initialData:held}));
    const heldCopy=visible(heldHtml);
    assert.match(heldCopy,locale==='es'?/Cobertura utilizable no verificable/i:/Usable coverage not verifiable/i);
    assert.doesNotMatch(heldCopy,/(?:^|\s)0%\s*&lt;\s*70%|(?:^|\s)0%\s*<\s*70%/);
    assert.doesNotMatch(heldCopy,/(?:^|\s)0\/10 (?:señales puntuadas|scored signals)/i);
    assert.match(heldCopy,locale==='es'?/SERIES MACRO PÚBLICAS AL DÍA/:/CURRENT PUBLIC MACRO SERIES/);
    assert.match(heldCopy,locale==='es'?/El recuento de series públicas no equivale al peso del índice\./:/The public series count is not index weight\./);
    const below=freezeDeep(publicMacro({...macroRaw,series:{...macroRaw.series,yieldCurve:[],treasury10y:[],treasury2y:[]}}));
    assert.equal(below.provenance.availableWeight,.62);
    assert.equal(below.derived.scores.composite,null);
    const belowCopy=visible(render(h(Monitor,{locale,initialData:below})));
    assert.match(belowCopy,/62\s*%/);
    assert.match(belowCopy,/62\s*%\s*(?:&lt;|<)\s*70\s*%/);
    assert.doesNotMatch(belowCopy,locale==='es'?/Cobertura utilizable no verificable/i:/Usable coverage not verifiable/i);
  });

  test(`${locale}: public maximum is original model weight, not percentage of series, observations or confidence`,()=>{
    const edition=freezeDeep(maxEdition());
    const initial=JSON.stringify(edition);
    const coverage=homeCoverage(edition,locale);
    // The historical fixture is independently covered in home-coverage.test.mjs.
    assert.equal(coverage.score,54);
    assert.equal(coverage.weightPercent,87);
    assert.equal(coverage.readyCount,9);
    assert.equal(coverage.totalCount,10);
    const html=coverageHtml(locale,coverage);
    const copy=visible(html);
    assert.match(html,/data-home-score="54"/);
    assert.match(html,/data-home-weight="87"/);
    assert.match(html,/data-home-public-max="87"/);
    assert.match(copy,locale==='es'?/Máxima cobertura pública/:/Maximum public coverage/);
    assert.match(copy,locale==='es'?/9 de 10 señales/:/9 of 10 signals/);
    assert.match(copy,locale==='es'?/No mide la confianza estadística/:/does not measure statistical confidence/i);
    assert.match(html,/<li\b[^>]*data-missing-signal="creditRisk"[^>]*data-missing-reason="policy"/);
    assert.doesNotMatch(copy,locale==='es'?/90\s*%\s+del peso/:/90\s*%\s+of (?:the )?weight/);
    assert.equal(JSON.stringify(edition),initial,'Rendering cannot alter the historical edition');
  });

  test(`${locale}: below the public maximum separates policy omission from missing public inputs`,()=>{
    const edition=freezeDeep(partialEdition());
    const coverage=homeCoverage(edition,locale);
    assert.equal(coverage.weightPercent,78);
    assert.equal(coverage.score,52);
    const html=coverageHtml(locale,coverage);
    assert.match(html,/data-home-weight="78"/);
    assert.match(html,/data-home-public-max="87"/);
    assert.match(visible(html),locale==='es'?/Cobertura parcial/:/Partial coverage/);
    assert.match(html,/<li\b[^>]*data-missing-signal="creditRisk"[^>]*data-missing-reason="policy"/);
    assert.match(html,/<li\b[^>]*data-missing-signal="debtBurden"[^>]*data-missing-reason="input"/);
  });

  test(`${locale}: unavailable, threshold-withheld and a numeric zero are distinct render states`,()=>{
    const unavailable=coverageHtml(locale,null);
    assert.match(unavailable,/data-home-coverage="unavailable"/);
    assert.match(unavailable,/data-home-public-max="87"/);
    assert.doesNotMatch(unavailable,/data-home-score=|data-home-weight=/);
    assert.match(visible(unavailable),locale==='es'?/Sin puntuación actual verificable/:/No verifiable current score/);
    const below=publicHistoricalEdition({...raw,series:{...raw.series,yieldCurve:[],treasury10y:[],treasury2y:[]}});
    const withheld=coverageHtml(locale,homeCoverage(below,locale));
    assert.match(withheld,/data-home-coverage="withheld"/);
    assert.match(withheld,/data-home-weight="68"/);
    assert.doesNotMatch(withheld,/data-home-score=|(?:^|>)0\s*<span>\/100/);
    // Presentation contract only: a valid numeric zero must not be hidden as null.
    const zero=coverageHtml(locale,{...homeCoverage(maxEdition(),locale),score:0});
    assert.match(zero,/data-home-score="0"/);
    assert.match(zero,/0<span>\/100<\/span>/);
    assert.doesNotMatch(zero,/NaN|undefined|Infinity/);
  });

  test(`${locale}: withheld eligibility zero is not represented as a measured coverage percentage`,()=>{
    const unavailable={...partialEdition(),status:'WITHHELD',inputsCoverage:{...partialEdition().inputsCoverage,usableWeight:0}};
    const html=render(h(StatusStrip,{locale,edition:freezeDeep(unavailable)}));
    assert.match(visible(html),locale==='es'?/Cobertura utilizable no verificable/:/Usable coverage not verifiable/);
    assert.doesNotMatch(visible(html),/(?:^|\s)0\s*%/);
    const below={...unavailable,inputsCoverage:{...unavailable.inputsCoverage,usableWeight:.68}};
    const visibleWeight=render(h(StatusStrip,{locale,edition:freezeDeep(below)}));
    assert.match(visible(visibleWeight),/68\s*%/);
  });

  test(`${locale}: three clocks distinguish observation period, source check and stored edition`,()=>{
    const checked='2026-12-30T04:02:00.000Z';
    const stored='2026-12-27T04:03:00.000Z';
    const check=freezeDeep({lastCheckedAt:checked,lastVerifiedAt:checked,lastAttemptAt:null,checkedToday:true,state:'checked'});
    for(const compact of [false,true]){
      const html=render(h(FreshnessStatus,{locale,check,editionAt:stored,compact}));
      const copy=visible(html);
      assert.match(copy,locale==='es'?/Periodo observado/:/Observation period/);
      assert.match(copy,locale==='es'?/Comprobación de fuentes/:/Source check/);
      assert.match(copy,locale==='es'?/Edición guardada/:/Saved edition/);
      assert.match(copy,locale==='es'?/Una comprobación puede confirmar los mismos datos sin crear una edición nueva\./:/A check can confirm the same data without creating a new edition\./);
      assert.match(copy,locale==='es'?/El cierre diario no verifica por sí solo la edición exacta que ves; el estado del índice se muestra por separado\./:/A daily closure does not by itself verify the exact edition you see; the score status is shown separately\./);
      assert.ok(html.includes(`dateTime="${checked}"`));
      assert.ok(html.includes(`dateTime="${stored}"`));
      assert.match(html,/data-window="verified"/);
      assert.doesNotMatch(html,/<button\b/);
    }
    const invalid=render(h(FreshnessStatus,{locale,check:{...check,lastCheckedAt:'invalid',lastVerifiedAt:null},editionAt:stored}));
    assert.match(invalid,/data-freshness-state="unverified"/);
    assert.match(invalid,/data-window="not-verified"/);
    assert.doesNotMatch(invalid,/dateTime="invalid"/);
    // A later incomplete attempt must not erase an earlier valid window or
    // make the later source query look like the durable verification.
    const later='2026-12-30T06:02:00.000Z';
    const partial=render(h(FreshnessStatus,{locale,check:{...check,lastCheckedAt:later,lastAttemptAt:later,state:'partial'},editionAt:stored}));
    assert.match(partial,/data-freshness-state="partial"/);
    assert.match(partial,/data-window="verified"/);
    assert.match(visible(partial),locale==='es'?/Último intento incompleto/:/Latest attempt incomplete/);
    for(const stamp of [later,checked,stored])assert.ok(partial.includes(`dateTime="${stamp}"`),stamp);
  });

  test(`${locale}: visible zero and monthly period are distinct from missing, retained, stale and restricted observations`,()=>{
    const privatePoint={date:'2026-12-09',value:987654321.19};
    const catalog=freezeDeep({latest:{
      yieldCurve:{date:'2026-12-30',value:0},gold:{date:'2026-11-01',value:3821},
      federalDebt:{date:'2026-04-01',value:39462398},oil:{date:'2026-12-22',value:80},
      bitcoin:privatePoint,sp500:privatePoint,vix:privatePoint,creditSpread:privatePoint,
    },freshness:[{key:'federalDebt',status:'stale',error:'SOURCE_UNAVAILABLE'},
      {key:'oil',status:'last-known-good',error:'SOURCE_UNAVAILABLE'}]});
    const initial=JSON.stringify(catalog);
    const html=render(h(SeriesAvailability,{locale,macro:catalog}));
    assert.deepEqual(counts(html),{available:2,stale:1,retained:1,missing:12,restricted:4});
    assert.equal((html.match(/data-series=/g)??[]).length,20);
    assert.match(html,/data-series="yieldCurve" data-series-state="available"/);
    const zeroRow=html.match(/<li[^>]*data-series="yieldCurve"[^>]*>[\s\S]*?<\/li>/)?.[0];
    assert.ok(zeroRow);
    assert.match(zeroRow,/<strong>0(?:[.,]0+)?<\/strong>/);
    assert.match(html,/data-series="gold" data-series-state="available"[\s\S]*?2026-11/);
    assert.match(html,/data-series="federalDebt" data-series-state="stale"/);
    assert.match(html,/data-series="oil" data-series-state="retained"/);
    assert.match(html,/data-series="unemployment" data-series-state="missing"/);
    for(const key of ['bitcoin','sp500','vix','creditSpread'])assert.match(html,new RegExp(`data-series="${key}" data-series-state="restricted"`));
    assert.match(html,/data-series-legend/);
    assert.match(visible(html),locale==='es'?/Dato válido conservado/:/Retained valid observation/);
    assert.match(visible(html),locale==='es'?/Dato fuera de plazo/:/Stale observation/);
    assert.match(visible(html),locale==='es'?/no el peso del índice/:/not index weight/);
    assert.doesNotMatch(html,/987[.,]?654[.,]?321|2026-12-09|SOURCE_UNAVAILABLE/);
    assert.equal(JSON.stringify(catalog),initial,'Rendering cannot mutate catalog data');
  });
}
