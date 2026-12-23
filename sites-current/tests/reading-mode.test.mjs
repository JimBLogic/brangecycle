import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {DepthPanel, parseReadingMode, ReadingModeProvider, ReadingModeControl} from '../components/reading-mode.tsx';
import {Term} from '../components/contextual-reading.tsx';
import {ReadingLibrary, librarySearchKey} from '../components/reading-library.tsx';
import {libraryItems} from '../content/library.ts';

test('a first visit renders Simple selected, with a localized alternative', () => {
  for (const [locale, group, label] of [['es','Nivel de lectura','Avanzado'],['en','Reading depth','Advanced']]) {
    const html = renderToStaticMarkup(h(ReadingModeProvider, null, h(ReadingModeControl, {locale})));
    assert.ok(html.includes('aria-label="'+group+'"'));
    assert.match(html, /aria-pressed="true">Simple<\/button>/);
    assert.ok(html.includes('aria-pressed="false">'+label+'</button>'));
  }
  for (const value of [undefined, null, 'invalid', 'AdvanceD', 1]) assert.equal(parseReadingMode(value), 'simple');
  assert.equal(parseReadingMode('advanced'), 'advanced');
});

test('a depth panel keeps technical content and a descriptive native disclosure in Simple', () => {
  const panel = renderToStaticMarkup(h(DepthPanel, {id:'sample-details',title:'Correlaciones',summary:'Compara series'}, h('p',null,'Pearson sobre datos alineados')));
  const openingTag = panel.match(/^<details[^>]*>/)?.[0];
  assert.ok(openingTag);
  assert.match(openingTag, /id="sample-details"/);
  assert.doesNotMatch(openingTag,/\sopen(?:[\s=>])/);
  assert.match(panel,/<summary>.*Correlaciones.*Compara series.*<\/summary>/);
  assert.match(panel, /Pearson sobre datos alineados/);
});

test('correlation explanations are localized and retain limits, sources and native close', () => {
  const es = renderToStaticMarkup(h(Term,{locale:'es',topic:'correlation'}));
  const en = renderToStaticMarkup(h(Term,{locale:'en',topic:'correlation'}));
  assert.match(es, /aria-haspopup="dialog"/);
  assert.match(es, /<dialog[^>]*aria-labelledby=/);
  assert.match(es, /method="dialog"/);
  assert.match(es, /no demuestra que una cause el movimiento de la otra/);
  assert.match(es, /href="\/es\/monitor-macro#correlaciones"/);
  assert.match(en, /does not prove that one causes the other/);
  assert.match(en, /href="\/en\/macro-monitor#correlaciones"/);
});

test('the accessible library retains all entries behind the disclosure and search ignores accents', () => {
  const html = renderToStaticMarkup(h(ReadingLibrary,{locale:'es'}));
  for (const item of libraryItems) assert.ok(html.includes('href="'+item.url.replaceAll('&','&amp;')+'"'),item.title);
  assert.match(html, /type="search"/);
  assert.match(html, /<select.*?>/);
  assert.match(html, /role="status"/);
  assert.equal(librarySearchKey('ECONOMÍA Austríaca'), 'economia austriaca');
  assert.equal(librarySearchKey('LINDÉN'),'linden');
});
