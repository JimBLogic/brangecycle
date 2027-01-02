/** R95 release-review evidence, separate from the production release gate.
 * Local disposable fixtures only. Does not grant deployment/activation permission. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../../', import.meta.url));
const site = resolve(root, 'sites-current');
const writer = resolve(root, 'research/prospective-integrity/writer');
const env = {...process.env, CI:'true', WRANGLER_SEND_METRICS:'false', CLOUDFLARE_CF_FETCH_ENABLED:'false', PYTHONDONTWRITEBYTECODE:'1'};
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const node = process.execPath;
const stages = [
 ['asset-retention-contract', root, node, ['--test','research/prospective-integrity/asset-retention.test.mjs']],
 ['strict-reader', root, node, ['--test','research/prospective-integrity/reader/tests/prospective-snapshot-proof.test.mjs']],
 ['sqlite-writer', writer, python, ['-B','-m','unittest','-v']],
 ['cross-runtime-digests', root, node, ['research/prospective-integrity/cross-language.mjs']],
 ['local-d1-writer', site, node, ['research/prospective-integrity/d1-workerd.mjs']],
 ['local-d1-scaling', site, node, ['research/prospective-integrity/scalable-workerd.mjs']],
 ['local-d1-migration', site, node, ['research/prospective-integrity/migration-workerd.mjs']],
 ['local-d1-surfaces', site, node, ['research/prospective-integrity/real-surfaces-workerd.mjs']],
];
assert.ok(existsSync(resolve(site,'node_modules/wrangler/package.json')), 'Install locked Sites dependencies first.');
assert.equal(process.argv.length,2,'This runner accepts no deployment or database options.');
const statuses=[];
for(const [name,cwd,command,args] of stages){
  if(statuses.some(s=>s.status!=='PASS')) {statuses.push({name,status:'NOT_RUN'});continue;}
  const started=Date.now();
  console.log(`R95 CHECK: ${name}`);
  const result=spawnSync(command,args,{cwd,env:{...env,PYTHON:python},stdio:'inherit',timeout:300_000,shell:false});
  statuses.push({name,status:result.status===0&&!result.error?'PASS':'FAIL',elapsedMs:Date.now()-started,exitCode:result.status??null});
}
const passed=statuses.every(s=>s.status==='PASS');
console.log('R95_GATE '+JSON.stringify({status:passed?'PASS_LOCAL_RESEARCH_ONLY':'FAIL',productionReady:false,hostedD1Verified:false,providerCollection:false,statuses}));
process.exitCode=passed?0:1;
