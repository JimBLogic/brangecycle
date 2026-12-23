import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {LocalD1} from './d1-adapter.mjs';
import {publicHistoricalEdition,publicEdition,publicMacro,PUBLIC_MODEL} from '../lib/public-release.ts';
import {annualBitcoinFlow,bitcoinHeight} from '../lib/bitcoin-issuance.ts';
import {validDate} from '../lib/macro-core/lib/series-quality.mjs';
import {benchmark,scoreAt,availableAt} from '../scripts/validate-index.mjs';
import {PredictiveValidation} from '../components/predictive-validation.tsx';

const {edition}=JSON.parse(readFileSync('evidence/source-sample.json'));
const time=Date.parse(edition.checkedAt);
test('archived API payload and comparison stay fixed after 5 and 30 days while live coverage expires',async t=>{
  const db=new LocalD1();
  t.after(()=>{db.close();delete globalThis.__brangeTestEnv;});
  globalThis.__brangeTestEnv={DB:db};
  db.db.prepare('INSERT INTO editions VALUES (?,?,?,?,?)').run(edition.id,edition.contentHash,edition.committedAt,edition.status,JSON.stringify(edition));
  const {GET}=await import('../app/api/snapshots/[id]/route.ts');
  const {GET:compare}=await import('../app/api/compare/route.ts');
  let now=time;t.mock.method(Date,'now',()=>now);
  const frozen=publicHistoricalEdition(edition);
  assert.equal(frozen.model.scores.composite,52);
  assert.equal(frozen.inputsCoverage.usableWeight,.78);
  for(const days of [0,5,30]){
    now=time+days*86400000;
    const r=await GET(new Request('https://example.test/api/snapshots/'+edition.id),{params:Promise.resolve({id:edition.id})});
    assert.equal(r.status,200);
    const data=await r.json();
    assert.equal(data.calculatedAsOf,edition.checkedAt);
    assert.deepEqual(data.edition,JSON.parse(JSON.stringify(frozen)));
    const diff=await (await compare(new Request('https://example.test/api/compare?before='+edition.id+'&after='+edition.id))).json();
    assert.deepEqual(diff.beforeCoverage,frozen.inputsCoverage);
    assert.equal(diff.total,0);
    if(days)assert.equal(publicEdition(edition).model.scores.composite,null);
  }
  assert.equal(publicHistoricalEdition({...edition,checkedAt:'invalid'}),null);
  assert.equal(publicHistoricalEdition({...edition,checkedAt:'2010-01-01'}),null);
  assert.equal(publicHistoricalEdition({...edition,status:'WITHHELD'}).model.scores.composite,null);
});
test('native adaptation of a stored payload retains identity across cold starts',async t=>{
  const {adaptABCM}=await import('../lib/shared-source.ts');
  const d=JSON.parse(readFileSync('tests/fixtures/abcm-shared-1.5.json'));
  let now=Date.parse(d.requestedAt);t.mock.method(Date,'now',()=>now);
  const a=await adaptABCM(d,null,now,true);
  now+=30*86400000;
  const b=await adaptABCM(d,null,now,true);
  assert.equal(a.edition.id,b.edition.id);
  assert.deepEqual(publicHistoricalEdition(a.edition),publicHistoricalEdition(b.edition));
});
test('public monitor derives all nine changes from allowed inputs, not stored labels',t=>{
  t.mock.method(Date,'now',()=>time);
  const d={series:edition.series,provenance:{modelStatus:'provisional'},freshness:[{key:'m2',status:'live'},{key:'bitcoin',status:'live'}],derived:{changes:{m2Growth:123456,bitcoin:40}}};
  const out=publicMacro(d);
  assert.equal(out.provenance.fredAvailable,1);
  assert.equal(out.provenance.fredTotal,1);
  assert.equal(Object.keys(out.derived.changes).length,9);
  assert.ok(Object.values(out.derived.changes).every(Number.isFinite));
  assert.equal(out.derived.changes.m2Growth.toFixed(2),'5.66');
  assert.equal(out.derived.changes.bitcoin,undefined);
  assert.equal(publicMacro({...d,series:{...d.series,m2:[]}}).derived.changes.m2Growth,null);
  assert.equal(validDate('2026-10-14',time),false);
});
test('nominal bitcoin issuance respects halving boundaries and no height never invents a rate',()=>{
  assert.equal(annualBitcoinFlow(839999),6.25*144*365);
  assert.equal(annualBitcoinFlow(840000),3.125*144*365);
  assert.equal(annualBitcoinFlow(1050000),1.5625*144*365);
  assert.equal(annualBitcoinFlow(33*210000),null);
  for(const v of ['','1e6','-1','1.2',null,' '])assert.equal(annualBitcoinFlow(bitcoinHeight(v)),null);
});
test('reconstructed index holdout is reproducible and hides future inputs',()=>{
  const results=JSON.parse(readFileSync('lib/predictive-results.json'));
  assert.deepEqual(benchmark(edition),results.index);
  assert.equal(results.index.policy,PUBLIC_MODEL);
  assert.deepEqual(results.index.test,results.slope.test);
  assert.deepEqual(results.index.omittedOrigins,results.slope.omittedOrigins);
  assert.deepEqual(results.index.baseline,results.slope.baseline);
  const input=availableAt(edition.series,'2023-01');
  assert.equal(input.creditSpread.length,0);
  assert.ok(input.m2.at(-1).date<='2022-11-01');
  assert.ok(input.treasuryDebt.at(-1).date<='2022-12-25');
  const mutated=structuredClone(edition.series);
  for(const series of Object.values(mutated))for(const p of series)if(p.date>='2023-01-01')p.value=123456;
  assert.equal(scoreAt(mutated,'2023-01'),scoreAt(edition.series,'2023-01'));
  for(const locale of ['es','en']){
    const html=renderToStaticMarkup(h(PredictiveValidation,{locale}));
    assert.match(html,/0[.,]355/);assert.match(html,/0[.,]278/);
    assert.match(html,/no mejoró|did not beat/);
  }
});

test('monthly cutoffs use economic periods and respect explicit later releases',async()=>{
  const jan={date:'2024-01-31',value:1};
  const feb={date:'2024-02-29',value:2};
  const atMarch=m2=>availableAt({m2},'2024-03').m2;
  assert.deepEqual(atMarch([jan,feb]),[{date:'2024-01-01',value:1}]);
  assert.deepEqual(atMarch([{...jan,releasedAt:'2024-03-02'}]),[]);
  assert.deepEqual(atMarch([jan,{...jan,date:'2024-01-01'}]),atMarch([jan]));
  assert.throws(()=>atMarch([jan,{date:'2024-01-01',value:3}]),/Conflicting/);
  const {annualBase}=await import('../lib/economics/annual-base.ts');
  assert.equal(annualBase([jan,{date:'2025-01-01',value:2}]),jan);
  assert.equal(annualBase([feb,{date:'2025-02-28',value:3}]),feb);
  const start={date:'2024-01-01',value:4};
  assert.equal(annualBase([start,jan,{date:'2025-01-01',value:2}]),start);
  assert.equal(annualBase([start,jan,{date:'2025-01-15',value:2}]),null);
  assert.equal(jan.date,'2024-01-31');
});
