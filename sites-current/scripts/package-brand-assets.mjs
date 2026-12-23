import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {zipSync} from 'fflate';
const paths=['assets/image-prompts.json','assets/manifest.json','assets/brand-identity-v3.json','docs/BRAND_ASSETS.md','assets/social-card-es-v3.svg','assets/social-card-en-v3.svg',...['logo-dark-v3.svg','logo-light-v3.svg','logo-mono-v3.svg','monogram-v3.svg','favicon-v3.svg','og-es-v3.png','og-en-v3.png','apple-touch-icon-v3.png'].map(n=>'public/'+n)];
for(const dir of ['public/images','assets/masters','assets/downloads'])for(const name of (await readdir(dir)).sort())paths.push(dir+'/'+name);
const entries={};for(const path of paths)entries[path]=new Uint8Array(await readFile(path));
await mkdir('exports',{recursive:true});const bytes=zipSync(entries,{level:6});await writeFile('exports/BrangeCycle-brand-assets-v3.zip',bytes);
console.log(JSON.stringify({files:paths.length,bytes:bytes.length,path:'exports/BrangeCycle-brand-assets-v3.zip'}));
