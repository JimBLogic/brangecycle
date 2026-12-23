import {createRequire} from 'node:module';
import {readdir,copyFile,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const folder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+folder+'/node_modules/sharp');
const sources={dark:'exec-37026576-6a12-4d81-9eee-c3e3d3349cd9.png',light:'exec-9c5b699d-eee5-41dc-82be-875d4409ec76.png'};
const records=[];
for(const [theme,file] of Object.entries(sources)){
 const master=`assets/masters/bitcoin-world-${theme}-v2.png`;
 try{await sharp(master).metadata()}catch{await copyFile('/workspace/scratch/d888641b6002/generated_images/'+file,master)}
 for(const width of [480,960,1440])for(const format of ['avif','jpg']){
 const path=`public/images/bitcoin-world-${theme}-v2-${width}.${format}`;
 const resized=sharp(master).resize({width,withoutEnlargement:true});
 await (format==='avif'?resized.avif({quality:60,effort:6}):resized.jpeg({quality:82,mozjpeg:true})).toFile(path);
 records.push({path,...await sharp(path).metadata()});
 }
}
await writeFile('evidence/bitcoin-theme-assets-v2.json',JSON.stringify(records,null,2));
console.log(records.map(({path,width,height,size})=>({path,width,height,size})));
