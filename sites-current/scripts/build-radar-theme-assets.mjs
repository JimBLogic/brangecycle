import {createRequire} from 'node:module';
import {readdir,copyFile,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const folder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+folder+'/node_modules/sharp');
const sources={dark:'exec-1c06ae7d-8713-475b-9216-5d226bef81ad.png',light:'exec-f8a05002-31c7-458f-8288-61651fde8152.png'};
const records=[];
for(const [theme,file] of Object.entries(sources)){
 const master=`assets/masters/radar-${theme}-v2.png`;
 try{await sharp(master).metadata()}catch{await copyFile('/workspace/scratch/d888641b6002/generated_images/'+file,master)}
 for(const width of [480,960,1440])for(const format of ['avif','jpg']){
 const path=`public/images/radar-${theme}-v2-${width}.${format}`;
 const resized=sharp(master).resize({width,withoutEnlargement:true});
 await (format==='avif'?resized.avif({quality:60,effort:6}):resized.jpeg({quality:82,mozjpeg:true})).toFile(path);
 records.push({path,...await sharp(path).metadata()});
 }
}
await writeFile('evidence/radar-theme-assets-v2.json',JSON.stringify(records,null,2));
console.log(records.map(({path,width,height,size})=>({path,width,height,size})));
