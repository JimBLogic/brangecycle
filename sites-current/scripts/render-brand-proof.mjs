import {writeFile,readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),folder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+folder+'/node_modules/sharp');
const strip=svg=>svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
const dark=strip(await readFile('public/logo-dark-v3.svg','utf8')),light=strip(await readFile('public/logo-light-v3.svg','utf8'));
const proof=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="210" viewBox="0 0 800 210"><rect width="400" height="210" fill="#0E0F11"/><rect x="400" width="400" height="210" fill="#F8F7F3"/><g font-family="Arial,Helvetica,sans-serif" font-size="13" letter-spacing="1.2"><text x="34" y="45" fill="#AEBBC8">SVG · FONDO OSCURO</text><text x="434" y="45" fill="#52616E">SVG · FONDO CLARO</text></g><svg x="34" y="83" width="332" height="64" viewBox="0 0 332 64">${dark}</svg><svg x="434" y="83" width="332" height="64" viewBox="0 0 332 64">${light}</svg></svg>`;
await sharp(Buffer.from(proof)).png().toFile('evidence/logo-preview-v3.png');
function luminance(hex){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb.reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const css=await readFile('styles/brangecycle.css','utf8');
const blocks={dark:css.match(/:root\{([^}]*)\}/)[1],light:css.match(/:root\[data-theme=light\]\{([^}]*)\}/)[1]};
const checks=[];
for(const [theme,body]of Object.entries(blocks)){const variables=Object.fromEntries([...body.matchAll(/--([\w-]+):(#\w+)/g)].map(m=>[m[1],m[2]]));for(const foreground of ['text','muted','link','orange','positive','warning'])for(const background of ['bg','surface','card']){const ratio=contrast(variables[foreground],variables[background]);checks.push({theme,foreground,background,ratio,minimum:4.5,status:ratio>=4.5?'PASS':'FAIL'});}const ratio=contrast(variables['on-orange'],variables.orange);checks.push({theme,foreground:'on-orange',background:'orange',ratio,minimum:4.5,status:ratio>=4.5?'PASS':'FAIL'});}
for(const [foreground,background]of [['#F8F7F3','#0E0F11'],['#F7931A','#0E0F11']]){const ratio=contrast(foreground,background);checks.push({theme:'coin',foreground,background,ratio,minimum:3,status:ratio>=3?'PASS':'FAIL'});}
const report={timestamp:new Date().toISOString(),scope:'SVG rendering and source color-token calculations, not browser or WCAG certification',checks,pass:checks.filter(c=>c.status==='PASS').length,fail:checks.filter(c=>c.status==='FAIL').length};
await writeFile('evidence/brand-contrast-v3.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({contrastPass:report.pass,contrastFail:report.fail,preview:'evidence/logo-preview-v3.png'}));process.exit(report.fail?1:0);
