/** Offline comparison of two captured static asset manifests. No network calls. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const pathPattern = /^\/_next\/static\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+\.(?:js|css)$/;
const mimeFor = (path, mime) => path.endsWith('.js') ? ['application/javascript','text/javascript'].includes(mime) : mime==='text/css';
function validate(manifest) {
  assert.ok(manifest && manifest.schema==='brange-static-assets-v1' && Array.isArray(manifest.assets) && manifest.assets.length>0, 'Nonempty versioned asset manifest required');
  const result = new Map();
  for(const entry of manifest.assets){
    const {path,status,bytes,sha256,mime}=entry;
    assert.ok(typeof path==='string' && pathPattern.test(path) && !path.split('/').some(s=>s==='.'||s==='..') && !result.has(path), 'Invalid or duplicate asset path');
    assert.ok(Number.isInteger(status)&&status>=100&&status<=599,'Invalid HTTP status');
    if(status===200){assert.ok(Number.isSafeInteger(bytes)&&bytes>0 && /^[a-f0-9]{64}$/.test(sha256) && typeof mime==='string','Invalid 200 response evidence');}
    result.set(path,entry);
  }
  return result;
}
export function compareAssets(previous, next){
  const before=validate(previous),after=validate(next);
  const rows=[];
  for(const [path,old] of before){
    const current=after.get(path);
    let status='EXACT';
    if(old.status!==200||!mimeFor(path,old.mime)) status='BASELINE_NOT_VERIFIED';
    else if(!current) status='MISSING_CAPTURE';
    else if(current.status!==200) status='HTTP_ERROR';
    else if(!mimeFor(path,current.mime)) status='MIME_MISMATCH';
    else if(current.sha256!==old.sha256||current.bytes!==old.bytes) status='BYTES_CHANGED';
    rows.push({path,status});
  }
  const exact=rows.filter(x=>x.status==='EXACT').length;
  return {status:exact===rows.length?'PASS_CAPTURED_ASSETS_ONLY':'STOP_ASSET_RETENTION',exact,total:rows.length,oldTabVerified:false,inventoryCompletenessProven:false,rows};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try {assert.equal(process.argv.length,4,'Usage: node asset-retention.mjs before.json after.json');const result=compareAssets(...process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8'))));console.log(JSON.stringify(result,null,2));process.exitCode=result.status==='PASS_CAPTURED_ASSETS_ONLY'?0:1;}
  catch(error){console.error(JSON.stringify({status:'STOP_INVALID_MANIFEST',reason:error.message}));process.exitCode=1;}
}
