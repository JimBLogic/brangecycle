import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {currentReading} from '../lib/economics/current-reading.ts';
import {verificationWindowExpired} from '../lib/economics/integrity.ts';

const sample=JSON.parse(fs.readFileSync('evidence/source-sample.json','utf8')).edition;
const committed=Date.parse(sample.committedAt);

test('BrangeCycle read projection keeps immutable edition identity and historic inputs',()=>{
 const storedHash=sample.contentHash;
 const original=JSON.stringify(sample);
 const read=currentReading({edition:sample,checks:[],run:{last_verified_at:new Date(committed+6*3600000).toISOString()}},committed+7*3600000);
 assert.ok(read);
 assert.equal(read.id,sample.id);
 assert.equal(read.committedAt,sample.committedAt);
 assert.equal(read.contentHash,storedHash);
 assert.equal(JSON.stringify(sample),original);
 assert.deepEqual(read.series,sample.series);
});

test('verified no-change check only updates verification eligibility; stale economic sources can still be withheld',()=>{
 const now=committed+48*3600000,verifiedAt=new Date(now-3600000).toISOString();
 assert.equal(verificationWindowExpired(sample.committedAt,now,verifiedAt),false);
 const read=currentReading({edition:sample,checks:[],run:{last_verified_at:verifiedAt}},now);
 assert.equal(read.id,sample.id);
 assert.equal(read.contentHash,sample.contentHash);
 assert.ok(['COMPLETE','PROVISIONAL','WITHHELD'].includes(read.status));
});

test('no fully verified run does not turn an expired model into a fresh reading',()=>{
 const now=committed+72*3600000;
 const read=currentReading({edition:sample,checks:[],run:{last_verified_at:null}},now);
 assert.equal(read.status,'WITHHELD');
 assert.equal(read.model.scores.composite,null);
 assert.equal(read.committedAt,sample.committedAt);
});

test('read view returns null without any saved edition, never inventing a baseline',()=>{
 assert.equal(currentReading({edition:null,checks:[],run:null},Date.now()),null);
});
