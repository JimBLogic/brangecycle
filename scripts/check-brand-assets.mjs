import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const manifest=JSON.parse(await readFile('assets/manifest.json','utf8'));
const checks=[];
for(const a of manifest.assets)for(const v of [...a.variants,...a.downloadVariants]){
 const bytes=await readFile(v.path);assert.equal(createHash('sha256').update(bytes).digest('hex'),v.sha256);
 assert.equal(v.bytes,bytes.length);assert.ok(v.width>=480&&v.width<=1440);assert.ok(Math.abs(v.width/v.height-a.width/a.height)<.01);
 const codec=v.path.endsWith('.avif')?'avif':v.path.endsWith('.jpg')?'jpeg':'webp';
 assert.ok(codec==='avif'?bytes.subarray(0,40).includes(Buffer.from('avif')):codec==='jpeg'?bytes[0]===255&&bytes[1]===216:bytes.subarray(8,12).toString()==='WEBP');
 const budget=codec==='jpeg'?(v.width===480?30000:v.width===960?80000:160000):(v.width===480?20000:v.width===960?60000:100000);assert.ok(v.bytes<=budget,`${v.path} exceeds ${budget} bytes`);
 checks.push({asset:v.path,bytes:v.bytes,budget,status:'PASS'});
}
for(const p of ['logo-dark-v3.svg','logo-light-v3.svg','logo-mono-v3.svg','monogram-v3.svg','favicon-v3.svg']){
 const svg=await readFile('public/'+p,'utf8');assert.ok(svg.includes('<title>BrangeCycle</title>'));assert.ok(!svg.includes('<script')&&!svg.includes('<image')&&!svg.includes('href="http'));
 checks.push({asset:'public/'+p,status:'PASS'});
}
for(const locale of ['es','en']){
 const p=`public/og-${locale}-v3.png`,bytes=await readFile(p);
 assert.equal(bytes.readUInt32BE(16),1200);assert.equal(bytes.readUInt32BE(20),630);
 assert.ok(bytes.length<600000);
 checks.push({asset:p,bytes:bytes.length,width:1200,height:630,status:'PASS'});
}
const apple=await readFile('public/apple-touch-icon-v3.png');assert.equal(apple.readUInt32BE(16),180);assert.equal(apple.readUInt32BE(20),180);checks.push({asset:'public/apple-touch-icon-v3.png',width:180,height:180,status:'PASS'});
await writeFile('evidence/brand-assets-v3.json',JSON.stringify({timestamp:new Date().toISOString(),scope:'File integrity, image type, proportions and encoded-byte budgets; not browser or visual accessibility certification',checks},null,2));
console.log(JSON.stringify({pass:checks.length,fail:0}));
