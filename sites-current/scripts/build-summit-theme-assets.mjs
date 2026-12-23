import {createRequire} from 'node:module';
import {readdir,copyFile,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const folder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+folder+'/node_modules/sharp');
const sources={dark:'exec-fe50a211-d3c8-4404-b573-ccb17ce783bb.png',light:'exec-07827f24-2a4f-45a4-ab0f-90caf9fcc785.png'};
const records=[];
for(const [theme,file] of Object.entries(sources)){
 const master=`assets/masters/summit-${theme}-v2.png`;
 try{await sharp(master).metadata()}catch{await copyFile('/workspace/scratch/d888641b6002/generated_images/'+file,master)}
 for(const width of [480,960,1440])for(const format of ['avif','jpg']){
 const path=`public/images/summit-${theme}-v2-${width}.${format}`;
 const resized=sharp(master).resize({width,withoutEnlargement:true});
 await (format==='avif'?resized.avif({quality:60,effort:6}):resized.jpeg({quality:82,mozjpeg:true})).toFile(path);
 records.push({path,...await sharp(path).metadata()});
 }
}
await writeFile('evidence/summit-theme-assets-v2.json',JSON.stringify(records,null,2));
console.log(records.map(({path,width,height,size})=>({path,width,height,size})));
