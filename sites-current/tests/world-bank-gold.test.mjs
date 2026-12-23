import test from 'node:test';
import assert from 'node:assert/strict';
import { strToU8, zipSync } from 'fflate';
import { readWorldBankGold } from '../lib/macro-core/app/data/world-bank-gold.ts';
import { snapshotHealth } from '../lib/macro-core/app/data/snapshot-health.ts';

const now = Date.parse('2026-12-06T14:00:00Z');
const workbook = zipSync({'xl/worksheets/sheet2.xml':strToU8(`<worksheet><sheetData>
<row r="1"><c r="A1"/><c r="C1" t="inlineStr"><is><t>Gold</t></is></c></row>
<row r="2"><c r="A2" t="inlineStr"><is><t>2026M11</t></is></c><c r="B2"/><c r="C2"><v>3821</v></c></row>
<row r="3"><c r="A3" t="inlineStr"><is><t>2026M12</t></is></c><c r="C3"><v>9999</v></c></row>
<row r="4"><c r="A4"/><c r="C4"><v>9999</v></c></row>
</sheetData></worksheet>`)});

test('official monthly gold uses normal transport and handles blank cells without consuming adjacent values', async () => {
  const reading = await readWorldBankGold(async (url, init, policy) => {
    assert.equal(new URL(url).hostname, 'thedocs.worldbank.org'); assert.equal(policy.id,'world-bank-pink-sheet');
    assert.equal(init.cf, undefined);
    return new Response(workbook);
  }, now);
  assert.deepEqual(reading,{points:[{date:'2026-11-01',value:3821}],error:null,source:'worldbank'});
});

test('unavailable monthly gold reports source failure, never retired daily FRED; fresh monthly is not a fallback', async () => {
  const reading = await readWorldBankGold(async () => { throw Error('internal URL or private details'); }, now);
  assert.deepEqual(reading,{points:[],error:'World Bank monthly gold transport failed',source:'worldbank'});
  const view = (points,error) => snapshotHealth({requestedAt:new Date(now).toISOString(),metrics:{series:{gold:points},freshness:[{key:'gold',source:'worldbank',error}]},provenance:{}},now).indicators.find(x=>x.indicator==='gold');
  assert.match(view([],reading.error).metric,/monthly average/i);
  assert.equal(view([],reading.error).failure_reason,reading.error);
  const gold=view([{date:'2026-11-01',value:3821}],null);
  assert.equal(gold.status,'HEALTHY'); assert.equal(gold.fallback.active,null);
  assert.equal(gold.last_valid_value,3821); assert.equal(gold.observation_date,'2026-11-01');
});

test('legacy empty gold is labeled monthly, without rewriting genuine legacy prices', () => {
  const base={requestedAt:new Date(now).toISOString(),metrics:{freshness:[{key:'gold',error:'Former FRED gold series retired; use World Bank monthly gold'}]},provenance:{}};
  const gold = v => snapshotHealth(v,now).indicators.find(x=>x.indicator==='gold');
  assert.match(gold(base).source,/World Bank/); assert.equal(gold(base).status,'UNAVAILABLE');
  assert.match(gold(base).failure_reason,/No validated monthly gold observation/);
  const legacy={...base,metrics:{series:{gold:[{date:'2026-12-03',value:3800}]},freshness:[{key:'gold',source:'api'}]}};
  assert.match(gold(legacy).unit,/daily LBMA/);
});
