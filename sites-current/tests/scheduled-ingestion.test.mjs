import test from 'node:test';import assert from 'node:assert/strict';
import {scheduledIngestion} from '../lib/scheduled-ingestion.ts';
test('internal schedule uses Madrid local windows across winter/summer DST',async()=>{
 const cases=[['2026-10-15T10:00:00Z','daily:2026-10-15:main'],['2026-12-15T11:00:00Z','daily:2026-12-15:main'],['2026-10-15T07:00:00Z','daily:2026-10-15:recovery-morning'],['2026-12-15T17:00:00Z','daily:2026-12-15:recovery-evening']];
 for(const [at,expected] of cases){let key;await scheduledIngestion(Date.parse(at),{},async(s,k)=>{key=k;return {status:'FIXTURE'};});assert.equal(key,expected);}
});
test('outside a window never accesses D1 or providers',async()=>{const r=await scheduledIngestion(Date.parse('2026-10-15T00:00:00Z'),{},()=>{throw Error('must not run');});assert.equal(r.status,'OUTSIDE_WINDOW');});
