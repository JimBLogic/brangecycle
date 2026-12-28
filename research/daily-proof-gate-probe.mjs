import {DatabaseSync} from 'node:sqlite';
import {stripTypeScriptTypes} from 'node:module';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const PINNED={
  "lib/macro-core/lib/daily-refresh.mjs": "6612764026d3cd34c34bd0f8b3b9952cab3fb896",
  "lib/durable-refresh-proof.ts": "0415196c88e7990990c18d17341e7b267d64c799",
  "lib/macro-core/db/refresh.ts": "ecfe2eb688ddf2fa8417a3090c409de6b513ac22",
  "drizzle/0000_complete_loki.sql": "5a70d992fb8439768cd6984a7edcda5810a3106f",
  "drizzle/0001_cute_trauma.sql": "4503cccb9145a050e58b2ff2b6a31791e5154a7d"
};
function digest(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')}

const root=resolve(process.argv[2]??'sites-current');
const read=p=>{const data=readFileSync(resolve(root,p));assert.equal(digest(data),PINNED[p],'Untrusted or non-v81 source: '+p);return data.toString('utf8')};
const plain=s=>s.replace(/^import .*?;\s*$/gm,'').replace(/^export /gm,'');
const common=plain(read('lib/macro-core/lib/daily-refresh.mjs'))+'\n'+stripTypeScriptTypes(plain(read('lib/durable-refresh-proof.ts')));
const source=read('lib/macro-core/db/refresh.ts');
assert.ok(source.includes('dailyCompletedAt:daily?.at ?? null'),'requires original v81 baseline');
const patch=source.replace(/  const daily = await db\.prepare\(\x60SELECT MAX\(finished_at\)[\s\S]*?\.first<\{at:string\|null\}>\(\);\n/,'').replace('dailyCompletedAt:daily?.at ?? null','dailyCompletedAt:latestValidDaily?.finished_at ?? null').replace(/export function completedDaily\([\s\S]*$/,'export function completedDaily(evidence:Awaited<ReturnType<typeof readRefreshEvidence>>|null, now=Date.now(), editionAt?:string) { const proof=verifyDurableRefresh(evidence?.latestValidDaily,now); return !!proof && proof.start>=madridRefreshWindow(now) && (editionAt===undefined || proof.edition===canonicalRefreshStamp(editionAt)); }');
let current;const getBindings=()=>({db:current});
const compile=s=>new Function('getBindings',common+'\n'+stripTypeScriptTypes(plain(s))+'\nreturn {readRefreshEvidence,completedDaily,madridRefreshWindow,nextMadridRefreshWindow};')(getBindings);
const old=compile(source),candidate=compile(patch);
const migrationNames=readdirSync(resolve(root,'drizzle')).filter(p=>p.endsWith('.sql')).sort();assert.deepEqual(migrationNames,['0000_complete_loki.sql','0001_cute_trauma.sql']);const migrations=migrationNames.map(p=>read('drizzle/'+p));
const now=Date.parse('2026-12-28T10:00:00.000Z'),goodAt='2026-12-28T04:02:40.411Z';
const good={start:'2026-12-28T04:00:40.000Z',finish:'2026-12-28T04:02:41.000Z',check:goodAt,edition:goodAt,mode:'daily',outcome:'published',exists:true};
const tests=[
 ['good published',[good],true,true],
 ['unbacked publication',[{...good,exists:false}],true,false],
 ['noncanonical finish',[{...good,finish:'2026-12-28T04:02:41Z'}],true,false],
 ['cross Madrid boundary',[{...good,start:'2026-12-28T03:59:59.999Z'}],true,false],
 ['checked before start',[{...good,check:'2026-12-28T04:00:00.000Z',outcome:'unchanged'}],true,false],
 ['publication edition different from check',[{...good,edition:'2026-12-27T07:00:00.000Z'}],true,false],
 ['valid unchanged old edition',[{...good,outcome:'unchanged',edition:'2026-12-27T07:00:00.000Z'}],true,true],
 ['manual successful only',[{...good,mode:'manual'}],false,false],
 ['future finish',[{...good,finish:'2026-12-28T11:00:00.000Z'}],false,false],
 ['good then invalid future row',[good,{...good,finish:'2026-12-28T11:00:00.000Z',outcome:'unchanged'}],false,true],
 ['good then failed recovery',[good,{...good,start:'2026-12-28T05:30:00.000Z',finish:'2026-12-28T05:31:00.000Z',check:null,edition:null,mode:'recovery',outcome:'failed',exists:false}],true,true],
 ['overflow 33 candidates',Array.from({length:33},()=>({...good})),true,false],
 ['valid daily but wrong current edition',[good],true,true],
];
let results=[];
for(const [name,rows,expectedOld,expectedNew] of tests){
 const sqlite=new DatabaseSync(':memory:');try{migrations.forEach(sql=>sqlite.exec(sql));
 const snap=sqlite.prepare('INSERT OR IGNORE INTO macro_snapshots VALUES (?,?,?,?,?,?,?,?)');
 const insert=sqlite.prepare('INSERT INTO macro_refresh_attempts VALUES (?,?,?,?,?,?,?,?)');let writes=0,reads=0;
 rows.forEach((r,i)=>{if(r.exists)snap.run('e'+i,r.edition,'daily','mixed','{}','{}','{}',r.edition);insert.run('a'+i,r.start,r.finish,r.outcome,r.mode,r.edition,r.check,null)});
 current={prepare(sql){return {args:[],bind(...args){this.args=args;return this},async all(){reads++;return {success:true,results:sqlite.prepare(sql).all(...this.args)}},async first(){reads++;return sqlite.prepare(sql).get(...this.args)??null},async run(){writes++;throw new Error('writes forbidden')}}}};
 const a=await old.readRefreshEvidence(now),b=await candidate.readRefreshEvidence(now);
 assert.equal(old.completedDaily(a,now),expectedOld,name);assert.equal(candidate.completedDaily(b,now),expectedNew,name);assert.equal(writes,0,name);
 if(name==='valid daily but wrong current edition'){assert.equal(candidate.completedDaily(b,now,'2026-12-28T05:01:00.000Z'),false);assert.equal(candidate.completedDaily(b,now,'2026-12-28T04:02:40.411+00:00'),false);assert.equal(candidate.completedDaily(b,now,goodAt),true);}
 results.push({name,old:expectedOld,candidate:expectedNew,oldDailyCompletedAt:a.dailyCompletedAt,candidateDailyCompletedAt:b.dailyCompletedAt,reads,writes});
 }finally{sqlite.close();}
}
for(const [from,until,diff] of [['2026-03-28T04:00:00.000Z','2026-03-29T03:00:00.000Z',23],['2026-10-24T03:00:00.000Z','2026-10-25T04:00:00.000Z',25]]){
 const start=Date.parse(from),end=Date.parse(until);assert.equal(candidate.nextMadridRefreshWindow(start),end);assert.equal((end-start)/3600000,diff);assert.equal(candidate.madridRefreshWindow(end-1),start);assert.equal(candidate.madridRefreshWindow(end),end);results.push({name:'DST '+diff+'h',passed:true});}
console.log(JSON.stringify({passed:results.length,results},null,2));
