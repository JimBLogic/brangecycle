import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Privacy page describes public Sites hosting and bounded cookie evidence in ES and EN',()=>{
 const source=readFileSync(new URL('../components/pages.tsx',import.meta.url),'utf8');
 const block=source.split('\n').find(line=>line.includes("{page==='privacy'&&"));
 assert.ok(block);
 for(const phrase of [
  'Sites aloja esta beta pública','Sites hosts this public beta',
  'mide el tráfico automáticamente','automatically measures traffic',
  'visitantes únicos y páginas vistas','unique visitors and page views',
  '__cf_bm','30 de diciembre de 2026','30 December 2026',
  'protección contra bots','bot protection',
  '30 minutos de inactividad','30 minutes of inactivity',
  'no es un inventario completo de cookies','not a complete cookie inventory',
  'ni implica una exención general de consentimiento','or a general consent exemption',
  'no desactiva la analítica del alojamiento','does not disable hosting analytics',
  'managing-a-site#review-site-analytics','cloudflare-cookies/#__cf_bm-cookie-for-cloudflare-bot-products',
  'help.openai.com/articles/20001340',
 ]) assert.ok(block.includes(phrase),phrase);
 assert.doesNotMatch(block,/Sites manages private access|before public launch/);
});
