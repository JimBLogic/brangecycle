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
const release=read(new URL('./release-v82.json',import.meta.url));
assert.equal(manifest.sitesCommit,release.sitesCommit);
assert.equal(manifest.sitesVersion,release.sitesVersion);
const files=new Map(manifest.files.map(f=>[f.path,f.sha]));
assert.equal(manifest.files.length,files.size,'Duplicate mirror entry');
const added=Object.values(overlay.changes).filter(change=>change.before===null).length;
assert.equal(files.size,overlay.baseFiles+added);
for(const [path,{after}] of Object.entries(overlay.changes)){
 assert.equal(files.get(path),after,path);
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
