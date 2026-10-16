import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),nextRequire=createRequire(require.resolve('next/package.json')),sharp=nextRequire('sharp');
const root=process.cwd(),out='public/prelaunch',sources='assets/prelaunch';
await mkdir(out,{recursive:true});await mkdir(sources,{recursive:true});
const records=[],digest=b=>createHash('sha256').update(b).digest('hex');
async function record(file,details={}){
 const bytes=await readFile(file);let meta={};try{const m=await sharp(bytes).metadata();meta={width:m.width,height:m.height,format:m.format,space:m.space};}catch{}
 const item={path:file,bytes:bytes.length,sha256:digest(bytes),...meta,...details};records.push(item);return item;
}
async function output(file,buffer,details){await writeFile(file,buffer);return record(file,details);}
const originalFamilies=['summit','radar','bitcoin-world'];
for(const name of originalFamilies){
 await record('assets/masters/'+name+'-v1.png',{role:'original-master',method:'Existing original image_gen artwork; see assets/image-prompts.json and docs/BRAND_ASSETS.md',ownership:'Project-supplied original; no assertion of exclusive copyright or trademark clearance'});
 for(const theme of ['dark','light']){
  const input='public/images/'+name+'-'+theme+'-v2-1440.jpg';
  for(const width of [480,960,1440]){
   for(const ext of ['jpg','avif'])await record('public/images/'+name+'-'+theme+'-v2-'+width+'.'+ext,{role:'existing-responsive-export',family:name,theme});
   const data=await sharp(input).resize({width,withoutEnlargement:true}).toColourspace('srgb').webp({quality:80,effort:5}).toBuffer();
   const item=await output(out+'/'+name+'-'+theme+'-'+width+'.webp',data,{role:'optional-webp-export',family:name,theme,source:input,widthRequested:width,activeOnSite:false,activationGate:'Verify image/webp delivery on the actual hosted path before selecting WebP in live markup'});
   if(item.width!==width||item.bytes>({480:45000,960:120000,1440:220000})[width])throw new Error('WebP dimensions/budget: '+item.path);
  }
 }
}
const svgIcon=await readFile('public/favicon-v4.svg','utf8');
await output(out+'/favicon.svg',Buffer.from(svgIcon),{role:'favicon-source',source:'public/favicon-v4.svg',method:'Preserved original vector identity'});
for(const [name,size] of [['favicon-16.png',16],['favicon-32.png',32],['apple-touch-icon.png',180],['icon-192.png',192],['icon-512.png',512]]){
 await output(out+'/'+name,await sharp(Buffer.from(svgIcon)).resize(size,size).png({compressionLevel:9}).toBuffer(),{role:'favicon-export',source:'public/favicon-v4.svg'});
}
const icoFrames=await Promise.all([16,32,48].map(size=>sharp(Buffer.from(svgIcon)).resize(size,size).png().toBuffer()));
const icoHeader=Buffer.alloc(6+16*icoFrames.length);icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(icoFrames.length,4);let offset=icoHeader.length;
for(const [i,frame] of icoFrames.entries()){const size=[16,32,48][i],at=6+i*16;icoHeader[at]=size;icoHeader[at+1]=size;icoHeader.writeUInt16LE(1,at+4);icoHeader.writeUInt16LE(32,at+6);icoHeader.writeUInt32LE(frame.length,at+8);icoHeader.writeUInt32LE(offset,at+12);offset+=frame.length;}
await output(out+'/favicon.ico',Buffer.concat([icoHeader,...icoFrames]),{role:'favicon-export',source:'public/favicon-v4.svg',sizes:[16,32,48]});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
for(const locale of ['es','en'])for(const theme of ['dark','light']){
 const dark=theme==='dark',ink=dark?'#f8f7f3':'#16212b',paper=dark?'#101820':'#f4f1e9',muted=dark?'#c2cbd0':'#415363',accent=dark?'#f7a451':'#a64200';
 const wordmark=(await readFile('public/logo-'+theme+'-v4.svg','utf8')).replace(/<svg[^>]*>/,'<svg x="62" y="54" width="400" height="78" viewBox="0 0 332 64">');
 const lines=locale==='es'?['Comprende el ciclo.','Cuestiona el relato.']:['Understand the cycle.','Question the narrative.'];
 const footer=locale==='es'?'FECHAS · FUENTES · METODOLOGÍA':'DATES · SOURCES · METHODOLOGY';
 const overlay='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><title>BrangeCycle — '+esc(lines.join(' '))+'</title><defs><linearGradient id="veil"><stop stop-color="'+paper+'"/><stop offset=".54" stop-color="'+paper+'" stop-opacity=".97"/><stop offset="1" stop-color="'+paper+'" stop-opacity=".18"/></linearGradient></defs><rect width="1200" height="630" fill="url(#veil)"/>'+wordmark+'<path d="M64 175h92" stroke="'+accent+'" stroke-width="4"/><g font-family="DejaVu Sans,Arial,sans-serif" font-size="52" font-weight="700" letter-spacing="-1.6" fill="'+ink+'"><text x="64" y="279">'+esc(lines[0])+'</text><text x="64" y="349" fill="'+accent+'">'+esc(lines[1])+'</text></g><text x="66" y="548" font-family="DejaVu Sans,Arial,sans-serif" font-size="17" font-weight="600" letter-spacing="2.2" fill="'+muted+'">'+esc(footer)+'</text><path d="M64 576h1072" stroke="'+ink+'" stroke-opacity=".22"/></svg>';
 const source=sources+'/og-'+locale+'-'+theme+'.svg';await output(source,Buffer.from(overlay),{role:'original-social-layout-source',locale,theme,method:'Original vector typography/layout using the preserved BrangeCycle wordmark; existing landscape composited separately'});
 const input='public/images/summit-'+theme+'-v2-1440.jpg',background=await sharp(input).resize(1200,630,{fit:'cover',position:'centre'}).toColourspace('srgb').toBuffer();
 const png=await sharp(background).composite([{input:Buffer.from(overlay)}]).png({compressionLevel:9,palette:true,colours:256,dither:.35}).toBuffer();
 const item=await output(out+'/og-'+locale+'-'+theme+'.png',png,{role:'social-preview',locale,theme,source:input,layout:source,containsEconomicObservations:false});
 if(item.width!==1200||item.height!==630||item.bytes>450000)throw new Error('Social dimensions/budget: '+item.path);
}
const oldSocial=await Promise.all(['es','en'].map(async locale=>({path:'public/og-'+locale+'-v4.png',bytes:(await stat('public/og-'+locale+'-v4.png')).size})));
const manifest={version:1,status:'PRIVATE_PRELAUNCH_ASSETS',encoder:{sharp:sharp.versions.sharp,libvips:sharp.versions.vips},generation:{newRasterArtwork:false,collection:'Existing original BrangeCycle mountain/orbit/planet and architectural artwork preserved',originalSources:'assets/masters, assets/image-prompts.json, scripts/build-*-art.mjs',newWork:'Responsive WebP exports, original social layout sources, coordinated social variants and favicon exports'},rights:{basis:'Existing project assets and vector identity; original generation provenance retained',exclusiveOwnershipClaimed:false,datasetLicensesChanged:false,commercialBrandClearance:'PENDING_HUMAN_REVIEW'},delivery:{colour:'Converted to sRGB; extraneous EXIF is not retained',liveFallback:'Existing AVIF/JPEG retained until actual hosted WebP MIME is verified',upscaling:false,sourceMastersInPublic:false},budgets:{webpBytes:{480:45000,960:120000,1440:220000},socialPngBytes:450000,heroActiveThemeBytes:220000,fieldCoreWebVitals:'NOT_MEASURED'},baselineSocial:oldSocial,records};
await writeFile(sources+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log('PRELAUNCH_ASSETS '+JSON.stringify({records:records.length,newPublicBytes:records.filter(x=>x.path.startsWith(out+'/')).reduce((n,r)=>n+r.bytes,0),newRasterArtwork:false,encoder:manifest.encoder}));
