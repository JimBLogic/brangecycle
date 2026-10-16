// Branch-scoped asset publication only. No Sites, Cloudflare or application credentials.
import {readFile,readdir,stat} from 'node:fs/promises';
import path from 'node:path';
const expectedRef='refs/heads/feature/prelaunch-design-seo-20261016';
if(process.env.GITHUB_REPOSITORY!=='JimBLogic/brangecycle'||process.env.GITHUB_REF!==expectedRef)throw new Error('Ref/repository not approved');
const token=process.env.GITHUB_TOKEN;if(!token)throw new Error('No ephemeral asset publisher token');
const base='https://api.github.com/repos/JimBLogic/brangecycle';
async function api(route,method='GET',body){const r=await fetch(base+route,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error(method+' '+route+' failed '+r.status);return r.json();}
async function files(directory){const result=[];for(const name of await readdir(directory)){const p=path.join(directory,name);if((await stat(p)).isDirectory())result.push(...await files(p));else result.push(p.replaceAll('\\','/'));}return result;}
const branch=expectedRef.slice('refs/heads/'.length),original=process.env.GITHUB_SHA;
const ref=await api('/git/ref/heads/'+branch);if(ref.object.sha!==original)throw new Error('Branch advanced; refuse asset publication');
const paths=[...await files('public/prelaunch'),...await files('assets/prelaunch')];
if(!paths.length||paths.length>80||paths.some(p=>!/^public\/prelaunch\/[a-z0-9.-]+\.(webp|png|svg|ico)$/.test(p)&&!/^assets\/prelaunch\/(og-[a-z-]+\.svg|manifest\.json)$/.test(p)))throw new Error('Asset publication path policy');
const tree=[];
for(const p of paths){const data=await readFile(p);if(data.length>1500000)throw new Error('Oversized asset: '+p);const blob=await api('/git/blobs','POST',{content:data.toString('base64'),encoding:'base64'});tree.push({path:'sites-current/'+p,mode:'100644',type:'blob',sha:blob.sha});}
const old=await api('/git/commits/'+original),created=await api('/git/trees','POST',{base_tree:old.tree.sha,tree});
const commit=await api('/git/commits','POST',{message:'build(assets): export preserved BrangeCycle art, social cards and favicons',tree:created.sha,parents:[original]});
const latest=await api('/git/ref/heads/'+branch);if(latest.object.sha!==original)throw new Error('Branch advanced during export; refuse ref update');
await api('/git/refs/heads/'+branch,'PATCH',{sha:commit.sha,force:false});
if(process.env.GITHUB_OUTPUT){const {appendFile}=await import('node:fs/promises');await appendFile(process.env.GITHUB_OUTPUT,'commit='+commit.sha+'\n');}
console.log('PRELAUNCH_EXPORTED_COMMIT '+commit.sha+' files='+tree.length);
