import test from 'node:test';
import assert from 'node:assert/strict';
import {verificationRecency,comparisonReason,lastJobSummary,scoreVerificationAge} from '../lib/operations.ts';
const NOW=Date.parse('2026-10-15T09:00:00.000Z');
const ago=(h)=>new Date(NOW-h*3600000).toISOString();

test('verification freshness uses last fully successful timestamp, not an attempt timestamp',()=>{
 assert.equal(verificationRecency(null,NOW),'NO_SUCCESS');
 assert.equal(verificationRecency('invalid',NOW),'NO_SUCCESS');
 assert.equal(verificationRecency(ago(6),NOW),'RECENT');
 assert.equal(verificationRecency(ago(18.1),NOW),'WARNING');
 assert.equal(verificationRecency(ago(25),NOW),'OVERDUE');
 assert.equal(verificationRecency(new Date(NOW+86400000).toISOString(),NOW),'NO_SUCCESS');
});
test('comparison states distinguish baseline, no check, unchanged and verified change',()=>{
 assert.equal(comparisonReason({editionCount:0,eventCount:0,lastVerifiedAt:null,now:NOW}),'NO_EDITION');
 assert.equal(comparisonReason({editionCount:1,eventCount:0,lastVerifiedAt:ago(48),now:NOW}),'BASELINE_ONLY');
 assert.equal(comparisonReason({editionCount:2,eventCount:0,lastVerifiedAt:ago(48),now:NOW}),'NO_RECENT_VERIFICATION');
 assert.equal(comparisonReason({editionCount:2,eventCount:0,lastVerifiedAt:ago(3),now:NOW}),'UNCHANGED');
 assert.equal(comparisonReason({editionCount:2,eventCount:1,lastVerifiedAt:ago(48),now:NOW}),'EVENTS');
});
test('malformed job payloads never make a successful-provider claim',()=>{
 assert.deepEqual(lastJobSummary(null),{unchanged:null,providerCount:null,failedCount:null});
 assert.deepEqual(lastJobSummary({payload_json:'invalid'}),{unchanged:null,providerCount:null,failedCount:null});
 assert.deepEqual(lastJobSummary({payload_json:'{"unchanged":true,"providers":23,"failed":0}'}),{unchanged:true,providerCount:23,failedCount:0});
 assert.deepEqual(lastJobSummary({payload_json:'{"unchanged":false,"providers":-2,"failed":"0"}'}),{unchanged:false,providerCount:null,failedCount:null});
});
test('verification freshness uses immutable edition anchor without rewriting the edition',()=>{
 const e={committedAt:ago(60)};
 assert.equal(scoreVerificationAge(e,ago(2),NOW),2*3600000);
 assert.equal(scoreVerificationAge(e,null,NOW),60*3600000);
 assert.equal(e.committedAt,ago(60));
});
