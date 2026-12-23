import test from 'node:test';
import assert from 'node:assert/strict';
import {treasuryDebtPoints as native} from '../lib/macro-core/lib/observation-integrity.mjs';
import {treasuryDebtPoints as shared} from '../vendor/abcm/observation-integrity.mjs';

test('daily Treasury observations retain valid dates through today, not tomorrow',()=>{
  const now=Date.parse('2026-12-07T18:00:00Z');
  const data=['2026-11-31','2026-12-06','2026-12-07','2026-12-08'].map(record_date=>({
    record_date,tot_pub_debt_out_amt:'1000000000',
  }));
  for (const parser of [native,shared]) assert.deepEqual(parser({data}, now),[
    {date:'2026-12-06',value:1},{date:'2026-12-07',value:1},
  ]);
});
