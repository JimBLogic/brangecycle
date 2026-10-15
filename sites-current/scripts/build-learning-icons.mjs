import {createRequire} from 'node:module';
import {readdir,copyFile,mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const folder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+folder+'/node_modules/sharp');
const sources={
 'academy-icon-dark':'exec-e91e8056-3028-4159-b1a0-3a9231b70fd1.png',
 'academy-icon-light':'exec-17dd4ceb-c5ca-420e-b14d-35a0dc8b0c2f.png',
 'signals-icon-dark':'exec-e36c1649-8c8e-4d77-a4a3-d326973b41ea.png',
 'signals-icon-light':'exec-d8aaecb4-f06a-4660-82ee-4f9c7ae645e2.png',
 'verified-icon-dark':'exec-e2cc55ab-fbdd-488d-bb20-1a76e1eab700.png',
 'verified-icon-light':'exec-5db7e8a8-99b6-4e0b-b0aa-2490c8b80da7.png'
};
await mkdir('assets/masters',{recursive:true});
for(const [name,file] of Object.entries(sources)){
 const master=`assets/masters/${name}-v2.png`;
 try{await sharp(master).metadata()}catch{await copyFile('/workspace/scratch/d888641b6002/generated_images/'+file,master)}
 for(const width of [160,320,640])for(const format of ['avif','jpg']){
  const resize=sharp(master).resize(width);
  await (format==='avif'?resize.avif({quality:55,effort:4}):resize.jpeg({quality:80,mozjpeg:true})).toFile(`public/images/${name}-v2-${width}.${format}`);
 }
}
console.log('Six themed icons encoded at 160, 320 and 640 px.');
