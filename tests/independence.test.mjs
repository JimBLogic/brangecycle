import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {auditIndependence} from '../scripts/check-independent-runtime.mjs';

function isolatedProject(run){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'brangecycle-independence-'));
 const files={
  'package.json':JSON.stringify({name:'brangecycle',dependencies:{react:'19.2.8'}}),
  'vendor/abcm/LICENSE':'MIT License (fixture)',
  'vendor/abcm/model.ts':'export function referenceModel() { return {}; }',
  'vendor/abcm/series-quality.mjs':'export const quality=1;',
  'vendor/abcm/source-policy.ts':'export const policy=1;',
  'tests/fixtures/canonical-segments.json':'{}',
  'lib/economics/providers.ts':'const HOSTS=new Set(["fred.stlouisfed.org"]); export function allowedUrl(raw) { return raw; }',
  'lib/economics/engine.ts':'import {referenceModel} from "../../../vendor/abcm/model"; export const calculateBrangeCycleModel=referenceModel;'
 };
 for(const [file,body] of Object.entries(files)){const dest=path.join(root,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,body);}
 try{run(root);}finally{fs.rmSync(root,{recursive:true,force:true});}
}
function inject(root,file,content){const where=path.join(root,file);fs.mkdirSync(path.dirname(where),{recursive:true});fs.writeFileSync(where,content);}

test('BrangeCycle production tree uses a complete local baseline without a live ABCM dependency',()=>{
 const result=auditIndependence();
 assert.equal(result.ok,true,result.failures.join('; '));
 assert.ok(result.files>30);
 assert.ok(result.localVendorModules>0);
});

test('self-contained archived MIT source and direct provider allowlist are acceptable',()=>{
 isolatedProject(root=>{
  const result=auditIndependence(root);
  assert.equal(result.ok,true,JSON.stringify(result));
  assert.ok(result.localVendorModules>0);
 });
});

test('attempt to use ABCM as upstream economic provider is rejected',()=>{
 isolatedProject(root=>{
  inject(root,'lib/data.ts','export const DATA_URL="https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/api/data";');
  assert.ok(auditIndependence(root).failures.some(f=>f.startsWith('ABCM_NETWORK_HOST')));
 });
});

test('attempt to import a remotely hosted ABCM runtime module is rejected',()=>{
 isolatedProject(root=>{
  inject(root,'lib/loader.ts','export const data=import("https://github.com/example/model.js");');
  assert.ok(auditIndependence(root).failures.some(f=>f.startsWith('REMOTE_RUNTIME_MODULE')));
 });
});

test('ABCM dependency in the package manager manifest is rejected',()=>{
 isolatedProject(root=>{
  fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({name:'brangecycle',dependencies:{'austrian-business-cycle-monitor':'github:JimBLogic/AustrianBusinessCycleMonitor'}}));
  assert.ok(auditIndependence(root).failures.some(f=>f.startsWith('EXTERNAL_ABCM_PACKAGE')));
 });
});

test('Git submodule introduction is rejected to prevent implicit repository dependency',()=>{
 isolatedProject(root=>{
  inject(root,'.gitmodules','[submodule "abcm"]\\npath=vendor/abcm\\nurl=https://github.com/JimBLogic/AustrianBusinessCycleMonitor');
  assert.ok(auditIndependence(root).failures.includes('UNREVIEWED_GIT_SUBMODULES'));
 });
});

test('license omission is rejected rather than silently losing MIT attribution',()=>{
 isolatedProject(root=>{
  fs.unlinkSync(path.join(root,'vendor/abcm/LICENSE'));
  assert.ok(auditIndependence(root).failures.includes('VENDOR_LICENSE_MISSING'));
 });
});
