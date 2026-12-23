import fs from 'node:fs';import assert from 'node:assert/strict';import {LocalD1} from '../tests/d1-adapter.mjs';import {Store} from '../db/store.ts';
const file=process.argv[2]??'evidence/v7/hosted-d1-backup.json';const out=process.argv[3]??'evidence/v7/hosted-backup-restore.json';
const backup=JSON.parse(fs.readFileSync(file));const local=new LocalD1(),counts={};
const permitted=new Set(['editions','latest_pointer','provider_checks','observation_vintages','change_events','job_runs','job_leases','bitcoin_quotes','brief_revisions']);
assert.deepEqual(Object.keys(backup.tables).sort(),[...permitted].sort());
for(const [table,rows] of Object.entries(backup.tables)){
 const cols=local.db.prepare('PRAGMA table_info('+table+')').all().map(c=>c.name);for(const row of rows){const names=Object.keys(row);assert.ok(names.every(n=>cols.includes(n)));const sql='INSERT INTO '+table+' ('+names.join(',')+') VALUES ('+names.map(()=>'?').join(',')+')';local.db.prepare(sql).run(...names.map(n=>row[n]));}counts[table]=rows.length;
}
const latest=await new Store(local).latest();assert.ok(latest);const expected=JSON.parse(fs.readFileSync('evidence/v7/hosted-data.json'));assert.equal(latest.contentHash,expected.contentHash);
const report={timestamp:new Date().toISOString(),status:'PASS',scope:'Actual private hosted export restored into an isolated SQLite database. No hosted restore or production mutation.',tables:9,counts,snapshotId:latest.id,hash:latest.contentHash};fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({status:'PASS',tables:9,snapshotId:latest.id}));local.close();
