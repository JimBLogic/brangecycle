import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PrivacyContent} from '../components/privacy-content.tsx';
const manifest=JSON.parse(fs.readFileSync('assets/prelaunch/manifest.json','utf8'));
test('preserved artwork and new exports match recorded file bytes and checksums',()=>{
 assert.equal(manifest.generation.newRasterArtwork,false);assert.equal(manifest.records.length,new Set(manifest.records.map(r=>r.path)).size);
 for(const r of manifest.records){const bytes=fs.readFileSync(r.path);assert.equal(bytes.length,r.bytes,r.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256,r.path);assert.ok(r.width>0&&r.height>0||r.format===undefined||r.role==='favicon-export',r.path);}
});
test('responsive WebP derivatives retain all three original collections and both themes',()=>{
 const outputs=manifest.records.filter(r=>r.role==='optional-webp-export');assert.equal(outputs.length,18);
 for(const name of ['summit','radar','bitcoin-world'])for(const theme of ['dark','light'])for(const width of [480,960,1440]){const r=outputs.find(r=>r.family===name&&r.theme===theme&&r.widthRequested===width);assert.ok(r);assert.equal(r.width,width);assert.equal(r.activeOnSite,false);assert.ok(r.bytes<=manifest.budgets.webpBytes[width]);}
});
test('all social previews are actual bilingual 1200 by 630 images without economic data',()=>{
 const cards=manifest.records.filter(r=>r.role==='social-preview');assert.equal(cards.length,4);
 for(const locale of ['es','en'])for(const theme of ['dark','light']){const r=cards.find(r=>r.locale===locale&&r.theme===theme);assert.ok(r);assert.equal(r.width,1200);assert.equal(r.height,630);assert.equal(r.containsEconomicObservations,false);assert.ok(r.bytes<=manifest.budgets.socialPngBytes);const svg=fs.readFileSync(r.layout,'utf8');assert.ok(svg.includes('BrangeCycle'));assert.ok(svg.includes(locale==='es'?'Comprende el ciclo.':'Understand the cycle.'));}
});
test('favicon family contains valid ICO frames and actual PNG dimensions',()=>{
 const ico=fs.readFileSync('public/prelaunch/favicon.ico');assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);
 for(const [name,size] of [['apple-touch-icon.png',180],['icon-192.png',192],['icon-512.png',512]]){const r=manifest.records.find(r=>r.path==='public/prelaunch/'+name);assert.equal(r.width,size);assert.equal(r.height,size);}
});
test('privacy content explains baseline API requests and keeps unverified legal details explicit',()=>{
 for(const locale of ['es','en']){const html=renderToStaticMarkup(React.createElement(PrivacyContent,{locale}));assert.ok(html.includes(locale==='es'?'ID de esa edición se envía':'edition ID to the changes API'));assert.ok(html.includes(locale==='es'?'faltan los datos legales':'legal/contact details'));assert.ok(html.includes('role="status"'));assert.ok(html.includes(locale==='es'?'Restablecer apariencia':'Reset appearance'));}
});
