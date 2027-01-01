import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {ProofNotice} from '../research/prospective-integrity/ProofNotice.tsx';
const states=['legacy-temporal','content-bound','derived-recovered','unverified','expired'];
const titles={en:['Historical time-linked receipt','Stored content matches receipt','Reconstructed reading','Proof not established','Check no longer current'],es:['Registro histórico vinculado por fecha','El contenido guardado coincide con el registro','Lectura reconstruida','Prueba no acreditada','Comprobación fuera de vigencia']};
for(const locale of ['en','es'])for(const [i,status] of states.entries())test(`${locale}/${status} isolates the claim in Simple and Advanced`,()=>{
 const props={locale,status,outcome:'unchanged'};
 const simple=render(h(ProofNotice,props)),advanced=render(h(ProofNotice,{...props,advanced:true}));
 assert.ok(simple.includes(titles[locale][i]));assert.ok(simple.includes(`data-proof-status="${status}"`));
 assert.match(simple,/<details><summary[^>]*min-height:44px/);assert.match(advanced,/<details open=""><summary/);
 assert.equal(simple.replace('<details>','<details open="">'),advanced);
 assert.match(simple,locale==='en'?/unchanged/:/sin cambios/);
 if(status==='content-bound'||status==='legacy-temporal')assert.match(simple,locale==='en'?/no new edition or new observations established/:/no se acredita una nueva edición ni observaciones nuevas/);
 else assert.match(simple,locale==='en'?/does not establish that result/:/no está acreditado/);
 if(status==='content-bound')assert.match(simple,locale==='en'?/not the authenticity of providers/:/no la autenticidad de las fuentes/);
 if(status==='derived-recovered')assert.match(simple,locale==='en'?/cannot inherit a content fingerprint/:/no hereda la huella de contenido/);
});
test('unknown runtime state and extra raw fields fail closed without leaking; outcome cannot elevate it',()=>{
 for(const status of ['__proto__','bad',null,42]){
  const html=render(h(ProofNotice,{locale:'en',status,outcome:'published',advanced:true,rawRow:'PRIVATE_ROW_SENTINEL',digest:'PRIVATE_DIGEST_SENTINEL',id:'PRIVATE_ID_SENTINEL'}));
  assert.match(html,/data-proof-status="unverified"/);assert.doesNotMatch(html,/PRIVATE_|data-proof-outcome="published"|Stored content matches receipt/);
 }
});
test('published is shown only in historical/content-bound status and cannot promise provider freshness',()=>{
 for(const status of states){const html=render(h(ProofNotice,{locale:'en',status,outcome:'published'}));assert.equal(html.includes('data-proof-outcome="published"'),status==='legacy-temporal'||status==='content-bound');if(html.includes('data-proof-outcome="published"'))assert.match(html,/does not establish new data from every source/);}
});
