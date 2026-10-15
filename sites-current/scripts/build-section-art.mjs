import {createRequire} from 'node:module';
import {readdir,copyFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const folder=(await readdir('node_modules/.pnpm')).find(x=>x.startsWith('sharp@0.35.5_'));
const sharp=require('../node_modules/.pnpm/'+folder+'/node_modules/sharp');
const sources={
 'citadel-tower-dark':'exec-15132a63-7cae-48ac-9334-cf43cbfa040f.png',
 'citadel-tower-light':'exec-5e2a100f-bda6-4c9e-9f69-46fb70ee264d.png',
 'exchange-dark':'exec-9a505a4d-f22c-4431-9454-03095a8dd956.png',
 'exchange-light':'exec-be9526fd-75cf-4cbb-bf36-1dd10042d56c.png',
 'changes-icon-dark':'exec-ae94435c-88fd-42a0-9e5d-2e56e5fcc36e.png',
 'changes-icon-light':'exec-32021c09-2e8b-4d66-b31a-c5d788dfca1a.png',
 'radar-icon-dark':'exec-69c4d6f2-6ee9-49f4-9f19-82a7b095cf2f.png',
 'radar-icon-light':'exec-28b566e6-1838-4de9-92d9-cb85a7ca25eb.png',
 'method-icon-dark':'exec-9fa68848-e9ba-4d85-a03a-30f6c3906e43.png',
 'method-icon-light':'exec-8968973d-5a0a-44f7-b87e-85cef155eb32.png',
 'archive-icon-dark':'exec-2d3ab047-d427-45c9-b1a0-03a29f2706bb.png',
 'archive-icon-light':'exec-d1070623-1ba9-45e2-bea3-96c343f3b960.png',
 'export-icon-dark':'exec-1f99bd76-8fd0-4896-9fa7-c76b1d48c013.png',
 'export-icon-light':'exec-b024612a-b981-4e9f-a877-dea7e041adca.png',
 'alerts-icon-dark':'exec-5e246a3b-e338-4957-b4c9-b6abb49454c9.png',
 'alerts-icon-light':'exec-e1fec175-f229-4d0f-a2b5-bf91918c02de.png'
};
for(const [name,file] of Object.entries(sources)){
 const master=`assets/masters/${name}-v2.png`;
 try{await sharp(master).metadata()}catch{await copyFile('/workspace/scratch/d888641b6002/generated_images/'+file,master)}
 for(const width of name.includes('-icon-')?[160,320,640]:[480,960,1440]){
  await sharp(master).resize(width).avif({quality:55,effort:4}).toFile(`public/images/${name}-v2-${width}.avif`);
  await sharp(master).resize(width).jpeg({quality:80,mozjpeg:true}).toFile(`public/images/${name}-v2-${width}.jpg`);
 }
}
console.log('Section artwork encoded.');
