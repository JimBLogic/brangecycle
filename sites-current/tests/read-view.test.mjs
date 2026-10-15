import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Store} from '../db/store.ts';import {LocalD1} from './d1-adapter.mjs';
const {edition}=JSON.parse(fs.readFileSync('evidence/source-sample.json'));
test('100 API read views share three SQL reads and perform no writes',async()=>{
 const d=new LocalD1(),s=new Store(d),lease=await s.lease('macro');await s.begin('read-view');await s.commit('read-view',lease,edition,[],0,'COMPLETED');
 const reads=d.reads,writes=d.writes;
 const views=await Promise.all(Array.from({length:100},()=>new Store(d).readState()));
 assert.equal(d.reads-reads,3);assert.equal(d.writes,writes);assert.ok(views.every(v=>v.edition.id===edition.id&&v.run.id==='read-view'));d.close();
});
test('a durable commit invalidates all cached provider/run metadata',async()=>{
 const d=new LocalD1(),s=new Store(d),lease=await s.lease('macro');await s.begin('before-view');await s.commit('before-view',lease,edition,[],0,'COMPLETED');
 const before=await s.readState();assert.equal(before.checks.length,0);
 const check={id:'fixture-check',providerId:'observation:m2',checkedAt:'2026-10-14T09:00:00.000Z',success:false,errorCode:'FIXTURE_OUTAGE'};
 await s.begin('after-view');await s.commit('after-view',lease,null,[check],1,'DEGRADED');
 const after=await new Store(d).readState();assert.equal(after.checks[0].errorCode,'FIXTURE_OUTAGE');assert.equal(after.edition.contentHash,before.edition.contentHash);d.close();
});
test('read views do not leak data between separate database bindings',async()=>{
 const a=new LocalD1(),b=new LocalD1(),s=new Store(a),lease=await s.lease('macro');await s.begin('private-a');await s.commit('private-a',lease,edition,[],0,'COMPLETED');
 assert.ok((await s.readState()).edition);assert.equal((await new Store(b).readState()).edition,null);a.close();b.close();
});
test('failed read-view promise is evicted so a later read can recover',async()=>{
 const d=new LocalD1(),s=new Store(d),original=d.prepare.bind(d);let fail=true;
 d.prepare=sql=>{if(fail&&sql.includes('provider_checks')){fail=false;throw new Error('FIXTURE_DATABASE_OUTAGE');}return original(sql);};
 await assert.rejects(()=>s.readState(),/FIXTURE_DATABASE_OUTAGE/);assert.deepEqual((await s.readState()).checks,[]);d.close();
});
