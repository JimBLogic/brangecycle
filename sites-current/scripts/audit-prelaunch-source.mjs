// Source inventory only. Never contacts Sites, providers or production D1.
import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const files=[];
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=path.posix.join(dir,e.name);if(e.isDirectory())await walk(p);else if(/\.(ts|tsx|css)$/.test(p))files.push(p);}}
for(const dir of ['app','components','lib','build','styles'])await walk(dir);
const definitions={
 localStorage:/\blocalStorage\b/g,sessionStorage:/\bsessionStorage\b/g,cookie:/document\.cookie|set-cookie|\bcookies\s*\(/gi,
 network:/\bfetch\s*\(/g,externalFont:/@import\s+(?:url\()?['"]?https?:|fonts\.google|fonts\.gstatic/gi,
 tracking:/google-analytics|googletagmanager|connect\.facebook|hotjar|clarity\.ms|fingerprintjs/gi,
 embed:/<iframe\b|<embed\b/gi
};
const hits=Object.fromEntries(Object.keys(definitions).map(k=>[k,[]]));
for(const file of files){const text=await readFile(file,'utf8');for(const [kind,pattern] of Object.entries(definitions)){pattern.lastIndex=0;for(const match of text.matchAll(pattern))hits[kind].push({file,line:text.slice(0,match.index).split('\n').length,scope:file.startsWith('build/')?'build-or-local-development':'application'});}}
const report={target:'GitHub source candidate only; NOT hosted cookies/logs',source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),filesReviewed:files.length,hits,
 storage:[
 {key:'brangecycle:theme',type:'localStorage',purpose:'User-requested appearance preference',written:'On explicit user choice',retention:'Until reset/browser deletion',sentToApplicationApi:false,control:'Privacy: Reset appearance'},
 {key:'brangecycle:radar',type:'localStorage',purpose:'User-requested selected signals and edition baseline',written:'On explicit Radar use',retention:'Until clear/browser deletion',sentToApplicationApi:'Baseline edition ID only in /api/changes?since; selected-series list remains local',control:'Privacy: Clear local Radar; Radar export'},
 {key:'__sites_local_auth',type:'HttpOnly SameSite=Lax cookie',purpose:'Local development sign-in simulator',scope:'build/sites-vite-plugin.ts only; not evidence of production cookies'}
 ],
 assessment:{newConsentBanner:false,reason:'No optional analytics/marketing technology introduced. Requested preference storage requires a purpose-specific legal assessment, not a blanket consent claim.',hostedCookies:'UNVERIFIED',serverIpLogsRetentionProcessorsTransfers:'UNVERIFIED',operatorContact:'REQUIRES_HUMAN_INPUT',legalComplianceCertified:false},
 noNetworkRequestsByAudit:true};
await mkdir('prelaunch-results',{recursive:true});
await writeFile('prelaunch-results/storage-source-inventory.json',JSON.stringify(report,null,2)+'\n');
console.log('SOURCE_INVENTORY '+JSON.stringify({files:files.length,hits:Object.fromEntries(Object.entries(hits).map(([k,v])=>[k,v.length])),hostedEvidence:false}));
if(hits.tracking.length||hits.externalFont.length||hits.embed.length)throw new Error('Review newly detected optional tracking/font/embed before privacy acceptance');
