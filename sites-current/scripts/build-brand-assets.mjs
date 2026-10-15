import {readdir,readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const sharpFolder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
if(!sharpFolder)throw new Error('Pinned sharp 0.35.5 is required for asset encoding');
const sharp=require('../node_modules/.pnpm/'+sharpFolder+'/node_modules/sharp');
await mkdir('public/images',{recursive:true});
await mkdir('assets/masters',{recursive:true});
await mkdir('assets/downloads',{recursive:true});
const sources={summit:'/workspace/scratch/27bb1a5b2793/generated_images/exec-51a9f4cd-c72a-4bd5-835b-849d4dd72b07.png',radar:'/workspace/scratch/27bb1a5b2793/generated_images/exec-b8cd8e8a-bbf5-41c4-8c39-75f9520b5ba1.png','bitcoin-world':'/workspace/scratch/27bb1a5b2793/generated_images/exec-14cf649c-9994-4278-a219-93ad39bac96e.png'};
const assets=[];
for(const [name,original] of Object.entries(sources)){
 const master=`assets/masters/${name}-v1.png`;
 try{await readFile(master);}catch{await copyFile(original,master);}
 const input=await readFile(master),meta=await sharp(input).metadata();
 const variants=[],downloadVariants=[];
 for(const width of [480,960,1440])for(const format of ['avif','jpeg','webp']){
  const image=sharp(input).resize({width,withoutEnlargement:true});
  const bytes=await (format==='avif'?image.avif({quality:48,effort:6}):format==='jpeg'?image.jpeg({quality:72,mozjpeg:true}):image.webp({quality:78,effort:6})).toBuffer();
  const path=format==='webp'?`assets/downloads/${name}-${width}.webp`:`public/images/${name}-${width}.${format==='jpeg'?'jpg':format}`;await writeFile(path,bytes);
  const m=await sharp(bytes).metadata();(format==='webp'?downloadVariants:variants).push({path,width:m.width,height:m.height,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 assets.push({name,master,width:meta.width,height:meta.height,generatedWith:'built-in image_gen',decorative:true,containsFinancialData:false,variants,downloadVariants});
}
await writeFile('assets/manifest.json',JSON.stringify({version:1,createdAt:new Date().toISOString(),optimization:'Encoding and proportional resizing only; original artwork preserved.',assets},null,2));
console.log(JSON.stringify(assets.map(a=>({name:a.name,variants:a.variants.map(v=>({path:v.path,bytes:v.bytes}))}))));
