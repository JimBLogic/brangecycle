import {writeFile,readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const ring='<circle cx="32" cy="32" r="26" fill="#0E0F11" stroke="#F7931A" stroke-width="10"/>';
const glyph='<g transform="translate(3.2 3.2) scale(.9) rotate(10 32 32)"><path fill-rule="evenodd" d="M20 18h14c8 0 12 3 12 8 0 3-2 5-5 6 4 1 6 4 6 7 0 6-5 9-13 9H20v-6h4V24h-4v-6Zm11 6v6h3c7 0 7-6 0-6h-3Zm0 12v6h4c7 0 7-6 0-6h-4Z" transform="translate(-1 -1)"/><path d="M28 12h4v6h-4zm7 0h4v6h-4zM28 47h4v6h-4zm7 0h4v6h-4z" transform="translate(-1 -1)"/></g>';
for(const [name,color,mono] of [['dark','#F8F7F3',false],['light','#18232D',false],['mono','#18232D',true]]){
 const mark=(mono?ring.replaceAll('#F7931A',color).replace('fill="#0E0F11"','fill="none"'):ring)+`<g fill="${mono?color:'#F8F7F3'}">${glyph}</g>`;
 const word=`<text x="64" y="46" font-family="Arial,Helvetica,sans-serif" font-size="51" font-weight="700" letter-spacing="-1.8" fill="${mono?color:name==='light'?'#AD4900':'#F7931A'}">range<tspan fill="${color}">Cycle</tspan></text>`;
 await writeFile(`public/logo-${name}-v4.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 332 64" role="img"><title>BrangeCycle</title>${mark}${word}</svg>`);
 if(name==='dark'){
  const icon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img"><title>BrangeCycle</title><circle cx="32" cy="32" r="31" fill="#0E0F11"/>${mark}</svg>`;
  await writeFile('public/monogram-v4.svg',icon);await writeFile('public/favicon-v4.svg',icon);
 }
}
const require=createRequire(import.meta.url),sharpFolder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+sharpFolder+'/node_modules/sharp');
// librsvg does not decode WebP inserts consistently; JPEG is used in this SVG template.
const mountain=(await sharp(await readFile('assets/downloads/summit-1440.webp')).jpeg({quality:90}).toBuffer()).toString('base64');
const whiteMark=ring+`<g fill="#F8F7F3">${glyph}</g>`;
for(const locale of ['es','en']){
 const copy=locale==='es'?['Comprende el ciclo.','Cuestiona el relato.','Bitcoin y ciclos macroeconómicos','desde una perspectiva austríaca.','JIMBLOGIC · INVESTIGACIÓN INDEPENDIENTE']:['Understand the cycle.','Question the narrative.','Bitcoin &amp; macro cycles','through an Austrian lens.','JIMBLOGIC · INDEPENDENT RESEARCH'];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img"><title>BrangeCycle</title><defs><linearGradient id="shade"><stop stop-color="#0E0F11"/><stop offset=".48" stop-color="#0E0F11" stop-opacity=".98"/><stop offset=".82" stop-color="#0E0F11" stop-opacity=".45"/><stop offset="1" stop-color="#0E0F11" stop-opacity=".1"/></linearGradient></defs><rect width="1200" height="630" fill="#0E0F11"/><image href="data:image/jpeg;base64,${mountain}" width="1200" height="630" preserveAspectRatio="xMidYMid slice"/><rect width="1200" height="630" fill="url(#shade)"/><g transform="translate(70 64)">${whiteMark}</g><text x="136" y="110" fill="#F7931A" font-family="Arial,Helvetica,sans-serif" font-size="51" font-weight="700" letter-spacing="-1.8">range<tspan fill="#F8F7F3">Cycle</tspan></text><g font-family="Arial,Helvetica,sans-serif"><text x="72" y="258" fill="#F8F7F3" font-size="48" font-weight="600">${copy[0]}</text><text x="72" y="323" fill="#F7931A" font-size="48" font-weight="600">${copy[1]}</text><text x="72" y="411" fill="#F8F7F3" font-size="25">${copy[2]}</text><text x="72" y="450" fill="#F8F7F3" font-size="25">${copy[3]}</text><text x="72" y="568" fill="#AEBBC8" font-size="16" letter-spacing="1.4">${copy[4]}</text></g></svg>`;
 await writeFile(`assets/social-card-${locale}-v4.svg`,svg);
 await sharp(Buffer.from(svg)).png({palette:true,quality:90,colours:256,dither:.5,effort:10}).toFile(`public/og-${locale}-v4.png`);
}
await sharp(await readFile('public/monogram-v4.svg')).resize(180,180).png().toFile('public/apple-touch-icon-v4.png');
const identity=[];
for(const name of ['logo-dark-v4.svg','logo-light-v4.svg','logo-mono-v4.svg','monogram-v4.svg','favicon-v4.svg','og-es-v4.png','og-en-v4.png','apple-touch-icon-v4.png']){const bytes=await readFile('public/'+name);identity.push({path:'public/'+name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
await writeFile('assets/brand-identity-v4.json',JSON.stringify({brand:'BrangeCycle',visibleWord:'rangeCycle',accessibleName:'BrangeCycle',symbol:'Circular orange coin with white Bitcoin B and dark center; supplies the initial B',lightWordAccent:'#AD4900',generation:'Original vector paths and live text; existing illustrations unchanged',assets:identity},null,2));
console.log('Saved vector logos, icons and two bilingual 1200×630 brand cards.');
