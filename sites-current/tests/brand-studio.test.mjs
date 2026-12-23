import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const artworks=['emblem','macro-banner','bitcoin-banner','bitcoin-thumb','library-thumb'];
const themes=['dark','light'];
const directory=new URL('../public/brand-studio/',import.meta.url);
const MAX_ASSET_BYTES=32*1024;
const MAX_SET_BYTES=160*1024;

function asset(name,theme){
 const filename=`${name}-${theme}.svg`;
 const source=readFileSync(new URL(filename,directory),'utf8');
 return {filename,source};
}
function viewBox({filename,source}){
 const root=source.match(/<svg\b[^>]*>/i)?.[0];
 assert.ok(root, `${filename}: SVG root`);
 const bounds=root.match(/\bviewBox\s*=\s*(["'])(.*?)\1/i)?.[2];
 assert.ok(bounds, `${filename}: scalable viewBox`);
 const values=bounds.trim().split(/[ ,]+/).map(Number);
 assert.ok(values.length===4&&values.every(Number.isFinite)&&values[2]>0&&values[3]>0,`${filename}: finite, non-empty viewBox`);
 return values;
}

for(const name of artworks){
 test(`${name}: paired SVGs use the same canvas and themes are not duplicates`,()=>{
  const themed=themes.map(theme=>asset(name,theme));
  assert.deepEqual(viewBox(themed[0]),viewBox(themed[1]));
  assert.notEqual(themed[0].source,themed[1].source);
 });
}

test('Brand Studio variants are small, self-contained, static and non-interactive',()=>{
 let bytes=0;
 const known=new Map();
 for(const name of artworks)for(const theme of themes){
  const {filename,source}=asset(name,theme);
  const size=Buffer.byteLength(source,'utf8');
  assert.ok(size<=MAX_ASSET_BYTES,`${filename}: ${size} bytes exceeds ${MAX_ASSET_BYTES}`);
  bytes+=size;
  const digest=createHash('sha256').update(source).digest('hex');
  assert.ok(!known.has(digest),`${filename} duplicates ${known.get(digest)}`);
  known.set(digest,filename);
  assert.match(source,/<\/svg\s*>\s*$/i,`${filename}: closing SVG root`);
  assert.doesNotMatch(source,/<\?(?!xml\s)|<!\s*(?:DOCTYPE|ENTITY)\b/i,`${filename}: no processing directives or external entities`);
  assert.doesNotMatch(source,/<\/?(?:[\w-]+:)?(?:script|foreignObject|iframe|a|animate(?:Color|Motion|Transform)?|set|discard)\b/i,`${filename}: no scripts, embedded HTML, links or autonomous motion`);
  assert.doesNotMatch(source,/\s(?:on[a-z]+|tabindex|focusable)\s*=/i,`${filename}: no DOM handlers or focus changes in image markup`);
  assert.doesNotMatch(source,/@import\b/i,`${filename}: no imported stylesheet`);
  for(const [,value] of source.matchAll(/\b(?:href|src)\s*=\s*["']([^"']*)["']/gi)){
   assert.match(value,/^#[\w.-]+$/,`${filename}: only same-document links allowed`);
  }
  for(const [,value] of source.matchAll(/\burl\s*\(\s*([^)]*?)\s*\)/gi)){
   assert.match(value.replace(/^(["'])(.*?)\1$/,'$2'),/^#[\w.-]+$/,`${filename}: only local paint or filters allowed`);
  }
 }
 assert.ok(bytes<=MAX_SET_BYTES,`combined SVG size ${bytes} exceeds ${MAX_SET_BYTES}`);
});

test('studio art does not give decorative theme variants a separate accessible name',async()=>{
 const {StudioArt}=await import('../components/brand-studio.tsx');
 const {createElement}=await import('react');
 const {renderToStaticMarkup}=await import('react-dom/server');
 const html=renderToStaticMarkup(createElement(StudioArt,{name:'macro-banner'}));
 assert.match(html,/<span[^>]*aria-hidden="true"/);
 assert.doesNotMatch(html,/<img|rel="preload"/);
 for(const theme of themes)assert.ok(html.includes(`--studio-${theme}:url(/brand-studio/macro-banner-${theme}.svg)`));
});
