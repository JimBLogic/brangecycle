import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../sites-current/',import.meta.url));
const read=url=>JSON.parse(readFileSync(url,'utf8'));
const manifest=read(resolve(root,'SOURCE_SYNC_MANIFEST.json'));
const overlay=read(new URL('./daily-closure-candidate.json',import.meta.url));
assert.equal(manifest.sitesCommit,overlay.baseSites);
assert.equal(manifest.sitesVersion,overlay.baseVersion);
const files=new Map(manifest.files.map(f=>[f.path,f.sha]));
assert.equal(files.size,overlay.baseFiles);
for(const [path,{before,after}] of Object.entries(overlay.changes)){
 assert.equal(files.get(path)??null,before,path);
 files.set(path,after);
}
const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0')
 .filter(path=>path&&path!=='SOURCE_SYNC_MANIFEST.json');
assert.deepEqual(tracked.sort(),[...files.keys()].sort());
const targets=[root,...process.argv.slice(2).map(p=>resolve(p))];
for(const site of targets){
 for(const [path,expected] of files){
  const bytes=readFileSync(resolve(site,path));
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,expected,path);
 }
}
console.log(JSON.stringify({scope:'mirrored files only',files:files.size,trees:targets.length,changes:Object.keys(overlay.changes).length}));
