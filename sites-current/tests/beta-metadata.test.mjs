import test from 'node:test';
import assert from 'node:assert/strict';
import { betaMetadata } from '../lib/beta-metadata.ts';
import robots from '../app/robots.ts';

// Fixed policy expectation, deliberately not imported from the implementation.
const origin = 'https://brangecycle.jimblogic.chatgpt.site';
const fixtures = [
  [[], [], '/es/', '/en/'],
  [['monitor-macro'], ['macro-monitor'], '/es/monitor-macro', '/en/macro-monitor'],
  [['laboratorio-historico'], ['historical-lab'], '/es/laboratorio-historico', '/en/historical-lab'],
  [['senales','yield-curve'], ['signals','yield-curve'], '/es/senales/yield-curve', '/en/signals/yield-curve'],
  [['aprender','macro-bitcoin'], ['learn','macro-bitcoin'], '/es/aprender/macro-bitcoin', '/en/learn/macro-bitcoin'],
  [['estado-datos'], ['data-status'], '/es/estado-datos', '/en/data-status'],
];
for (const [esPath,enPath,esUrl,enUrl] of fixtures) {
  test('beta metadata preserves paired canonical URLs: '+enUrl, () => {
    const es=betaMetadata({locale:'es',path:esPath});
    const en=betaMetadata({locale:'en',path:enPath});
    const expected={es:origin+esUrl,en:origin+enUrl,'x-default':origin+esUrl};
    for (const [locale,metadata,canonical] of [['es',es,expected.es],['en',en,expected.en]]) {
      assert.equal(metadata.alternates.canonical,canonical);
      assert.deepEqual(metadata.alternates.languages,expected);
      assert.equal(metadata.openGraph.url,canonical);
      assert.equal(metadata.openGraph.locale,locale==='es'?'es_ES':'en_GB');
      assert.equal(metadata.openGraph.alternateLocale,locale==='es'?'en_GB':'es_ES');
      assert.deepEqual(metadata.robots,{index:false,follow:false});
    }
    assert.match(es.description,/Beta pública de investigación educativa/);
    assert.match(en.description,/Public beta of educational research/);
    assert.match(es.openGraph.description,/beta pública/);
    assert.match(en.openGraph.description,/public beta/);
  });
}
test('unknown paths or locale do not emit canonical or hreflang metadata',()=>{
  for (const params of [
    {locale:'ca',path:[]},{locale:'es',path:['macro-monitor']},
    {locale:'en',path:['signals','not-a-series']},{locale:'en',path:['cycle','extra']},
    {locale:'es',path:['aprender','missing-track']},
  ]) {
    const metadata=betaMetadata(params);
    assert.equal(metadata.robots.index,false);
    assert.equal(metadata.alternates,undefined);
    assert.equal(metadata.openGraph,undefined);
  }
});
test('existing beta crawlers policy remains deny-all',()=>{
  assert.deepEqual(robots(),{rules:{userAgent:'*',disallow:'/'}});
});
