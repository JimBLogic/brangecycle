/**
 * Zero-network Sites handoff quality gate.
 * Checks the expected portability contract without touching Site, D1, accounts or Git.
 */
import fs from 'node:fs';
import path from 'node:path';

export function checkSitesHandoff(root=process.cwd()){
 const errors=[];
 let manifest;
 try{manifest=JSON.parse(fs.readFileSync(path.join(root,'handoff/sites-integration-manifest.json'),'utf8'));}
 catch{return {ok:false,errors:['MISSING_OR_INVALID_HANDOFF_MANIFEST']};}
 if(manifest.product!=='BrangeCycle'||manifest.nonNegotiable?.abcmReadOnly!==true||manifest.nonNegotiable?.privateSite!==true)errors.push('BROKEN_PROJECT_BOUNDARY');
 if(manifest.nonNegotiable?.doNotMergeMain!==true||manifest.nonNegotiable?.noPublicUnauthenticatedWrites!==true||manifest.nonNegotiable?.noNewPaidProviders!==true)errors.push('UNSAFE_HANDOFF_POLICY');
 const ids=new Set(),sourcePaths=new Set();
 for(const item of manifest.features??[]){
  if(!item.id||ids.has(item.id))errors.push('DUPLICATE_OR_MISSING_FEATURE_ID');
  ids.add(item.id);
  if(!Array.isArray(item.sources)||!item.sources.length)errors.push('NO_FEATURE_SOURCES:'+item.id);
  for(const relative of item.sources??[]){
   if(typeof relative!=='string'||relative.startsWith('/')||relative.includes('..')||relative.includes('\\')){errors.push('UNSAFE_FEATURE_PATH');continue;}
   if(!fs.existsSync(path.join(root,relative)))errors.push('MISSING_HANDOFF_FILE:'+relative);
   sourcePaths.add(relative);
  }
 }
 const required=['verification','data-status','bitcoin-math','bitcoin-ui','coingecko-mock','independence','rights'];
 for(const id of required)if(!ids.has(id))errors.push('MISSING_REQUIRED_FEATURE:'+id);
 function read(file){return fs.existsSync(path.join(root,file))?fs.readFileSync(path.join(root,file),'utf8'):'';}
 const lab=read('components/bitcoin-protocol-lab.tsx');
 const rates=read('lib/bitcoin/protocol-lab.ts');
 const quote=read('lib/bitcoin/reference-quotes.ts');
 const endpoint=read('app/api/bitcoin/protocol-lab/route.ts');
 const page=read('components/pages.tsx');
 if(!lab.includes("data-feature=\"bitcoin-protocol-lab\"")||!lab.includes("aria-live=\"polite\""))errors.push('LAB_UI_NOT_READY');
 if(!page.includes('<BitcoinProtocolLab locale={l}/>'))errors.push('LAB_NOT_WIRED_IN_GITHUB_PREVIEW');
 if(!rates.includes('function feeCost(')||!rates.includes('function subsidySats('))errors.push('MATH_ENGINE_NOT_PRESENT');
 if(!endpoint.includes('export async function POST()')||!endpoint.includes('405'))errors.push('WRITE_CAPABLE_OR_UNBOUNDED_LAB_API');
 if(!quote.includes('REQUIRES_RIGHTS_REVIEW')||!quote.includes('COINGECKO_COMMERCIAL_RIGHTS_UNVERIFIED'))errors.push('NO_COIN_GECKO_RIGHTS_GATE');
 if(/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/.test(lab)||/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/.test(quote)||/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/.test(endpoint))errors.push('UNAUTHORIZED_NETWORK_IN_PORTABLE_MODULE');
 if(/(?:\b(?:getStore|wrangler|sql|localStorage|sessionStorage)\s*\()/.test(lab)||/\b(?:getStore|wrangler|sql)\s*\(/.test(endpoint))errors.push('UNAUTHORIZED_PERSISTENCE_IN_CALCULATOR');
 if(!read('styles/brangecycle.css').includes('.bc-lab{'))errors.push('LAB_CSS_NOT_PRESENT');
 if(!read('docs/SITES_HANDOFF_PLAYBOOK.md'))errors.push('PLAYBOOK_MISSING');
 if(!read('docs/SITES_WORK_IMPLEMENTATION_PROMPT.md'))errors.push('WORK_PROMPT_MISSING');
 return {ok:errors.length===0,featureCount:ids.size,sourceFileCount:sourcePaths.size,errors};
}

if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname)){
 const result=checkSitesHandoff();
 console.log(JSON.stringify(result,null,2));
 if(!result.ok)process.exitCode=1;
}
