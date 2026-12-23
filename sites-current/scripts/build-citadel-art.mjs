import {createRequire} from 'node:module';
import {readdir,copyFile,mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const folder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+folder+'/node_modules/sharp');
const sources={'citadel-dark':'','citadel-light':'','citadel-classic-dark':'','citadel-classic-light':''};
await mkdir('assets/masters',{recursive:true});
for(const [name,file] of Object.entries(sources)){
 const master=`assets/masters/${name}-v2.png`;
 try{await sharp(master).metadata()}catch{await copyFile('/workspace/scratch/d888641b6002/generated_images/'+file,master)}
 for(const width of [480,960,1440])for(const format of ['avif','jpg']){
  const resize=sharp(master).resize(width);
  await (format==='avif'?resize.avif({quality:55,effort:4}):resize.jpeg({quality:80,mozjpeg:true})).toFile(`public/images/${name}-v2-${width}.${format}`);
 }
}
console.log('Citadel assets encoded at 480, 960 and 1440 px.');
