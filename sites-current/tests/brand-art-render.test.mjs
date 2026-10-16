import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {BrandArt} from '../components/brand-art.tsx';
import {existsSync} from 'node:fs';
test('artwork retains both theme sources with one dark no-script fallback and stable dimensions',()=>{
 for(const name of ['summit','radar','bitcoin-world','exchange','citadel-tower']){
  const html=renderToStaticMarkup(React.createElement(BrandArt,{name,priority:true}));
  assert.equal((html.match(/<picture>/g)||[]).length,1);
  assert.equal((html.match(/alt=""/g)||[]).length,1);
  assert.equal((html.match(new RegExp(`width="960" height="${name==='radar'?640:480}"`,'g'))||[]).length,1);
  for(const theme of ['light','dark'])for(const width of [480,960,1440])for(const format of ['jpg','avif']){
   const path=`/images/${name}-${theme}-v2-${width}.${format}`;
   assert.ok(html.includes(path));assert.ok(existsSync('public'+path));
  }
 }
});

test('compact section emblems include both themes at all responsive sizes',()=>{
 for(const name of ['citadel-classic','academy-icon','signals-icon','verified-icon','changes-icon','radar-icon','method-icon','archive-icon','export-icon','alerts-icon']){
  const html=renderToStaticMarkup(React.createElement(BrandArt,{name}));
  for(const theme of ['dark','light'])for(const width of [160,320,640])for(const format of ['jpg','avif']){
   const path=`/images/${name}-${theme}-v2-${width}.${format}`;
   assert.ok(html.includes(path));assert.ok(existsSync('public'+path),path);
  }
 }
});
