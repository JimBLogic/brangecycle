import test from 'node:test';
import assert from 'node:assert/strict';
import {
 SATOSHIS_PER_BITCOIN,MAX_SCHEDULED_ISSUANCE_SATS,subsidySats,
 scheduledIssuanceSatsThroughHeight,issuanceAtHeight,feeCost,normalizeMempoolRead,compareTips
} from '../lib/bitcoin/protocol-lab.ts';

const hashA='0'.repeat(63)+'1',hashB='0'.repeat(63)+'2';
const NOW='2026-10-15T08:15:00.000Z';

test('subsidy schedule: historically established Bitcoin halving boundaries',()=>{
 for(const [height,reward] of [
  [0,50],[209999,50],[210000,25],[419999,25],[420000,12.5],
  [630000,6.25],[839999,6.25],[840000,3.125],[1049999,3.125]
 ])assert.equal(subsidySats(height),BigInt(reward*1e8),String(height));
 assert.equal(subsidySats(33*210000),0n);
});
test('subsidy never exceeds original 50 BTC after genesis and falls to zero',()=>{
 for(let epoch=0;epoch<=35;epoch++){
  const h=epoch*210000;
  assert.ok(subsidySats(h)<=50n*SATOSHIS_PER_BITCOIN);
 }
 assert.equal(subsidySats(100_000_000),0n);
});
test('scheduled emission exact genesis and first halving boundaries',()=>{
 assert.equal(scheduledIssuanceSatsThroughHeight(0),5_000_000_000n);
 assert.equal(scheduledIssuanceSatsThroughHeight(209999),1_050_000_000_000_000n);
 assert.equal(scheduledIssuanceSatsThroughHeight(210000),1_050_002_500_000_000n);
 assert.equal(scheduledIssuanceSatsThroughHeight(100_000_000),MAX_SCHEDULED_ISSUANCE_SATS);
 assert.equal(MAX_SCHEDULED_ISSUANCE_SATS,2_099_999_997_690_000n);
});
test('halving progress does not promise a calendar date or confuse blocks until boundary',()=>{
 const old=issuanceAtHeight(839999);
 assert.equal(old.epoch,3);
 assert.equal(old.nextHalvingHeight,840000);
 assert.equal(old.blocksUntilNextHalving,1);
 assert.equal(old.subsidySats,'625000000');
 assert.match(old.genesisCaveat,/unspendable genesis/i);
 const newer=issuanceAtHeight(840000);
 assert.equal(newer.epoch,4);
 assert.equal(newer.blocksUntilNextHalving,210000);
 assert.equal(newer.subsidySats,'312500000');
 assert.equal(issuanceAtHeight(6_930_000).nextHalvingHeight,null);
 assert.equal(issuanceAtHeight(6_930_000).subsidySats,'0');
});
test('invalid block height inputs are rejected without overflow',()=>{
 for(const value of [-1,1.25,NaN,Infinity,Number.MAX_SAFE_INTEGER,1e8+1]){
  assert.throws(()=>subsidySats(value),RangeError);
  assert.throws(()=>issued(value),RangeError);
 }
 function issued(h){return scheduledIssuanceSatsThroughHeight(h);}
});
test('fee lab exact integer satoshi rounding for sub-sat/vB rates',()=>{
 assert.deepEqual(feeCost(140,'1'),{
  transactionVbytes:140,selectedRateSatPerVbyte:1,
  estimatedTotalFeeSats:'140',estimatedTotalFeeBtc:'0.00000140'
 });
 assert.equal(feeCost(140,'0.1').estimatedTotalFeeSats,'14');
 assert.equal(feeCost(141,'0.1').estimatedTotalFeeSats,'15');
 assert.equal(feeCost(141,'1.25').estimatedTotalFeeSats,'177');
 assert.equal(feeCost(200,5).estimatedTotalFeeSats,'1000');
});
test('fee lab rejects unrealistic sizes, rates and unsupported precision',()=>{
 for(const v of [0,-1,1.25,NaN,Infinity,4_000_001])assert.throws(()=>feeCost(v,1),RangeError);
 for(const r of ['0','0.0001','-1','NaN','1e3','4.1234','999999',0,NaN,Infinity])assert.throws(()=>feeCost(140,r),RangeError);
});
test('normalizes public mempool read as dated source evidence and rough backlog',()=>{
 const data=normalizeMempoolRead({
  height:'840000',tipHash:hashA.toUpperCase(),checkedAt:NOW,
  fees:{fastestFee:5,halfHourFee:3,hourFee:2,economyFee:1,minimumFee:0.1},
  mempool:{count:1250,vsize:1_200_001,total_fee:120000}
 });
 assert.equal(data.height,840000);
 assert.equal(data.tipHash,hashA);
 assert.equal(data.source,'mempool.space');
 assert.equal(data.backlog.count,1250);
 assert.equal(data.backlog.totalFeeSats,'120000');
 assert.equal(data.approxBlocksBacklog,2);
 assert.equal(data.fees.minimumFee,0.1);
});
test('normalizes independently missing fees and mempool as unavailable, not zero',()=>{
 const data=normalizeMempoolRead({height:123,tipHash:hashA,checkedAt:NOW});
 assert.equal(data.fees,null);
 assert.equal(data.backlog,null);
 assert.equal(data.approxBlocksBacklog,null);
});
test('rejects malformed or missing mempool source values',()=>{
 const base={height:840000,tipHash:hashA,checkedAt:NOW};
 for(const bad of [
  {...base,height:'840000x'}, {...base,height:840000.5}, {...base,tipHash:'ffff'},
  {...base,checkedAt:'2035-11-12T05:00:00.000Z'},
  {...base,checkedAt:'not-a-date'},
  {...base,fees:{fastestFee:1,halfHourFee:1,hourFee:1,economyFee:1}},
  {...base,fees:{fastestFee:0,halfHourFee:1,hourFee:1,economyFee:1,minimumFee:1}},
  {...base,mempool:{count:-1,vsize:20,total_fee:4}},
  {...base,mempool:{count:1,vsize:Infinity,total_fee:4}}
 ])assert.throws(()=>normalizeMempoolRead(bad),RangeError);
});
test('best-tip comparisons do not falsely declare block reorganizations',()=>{
 const prev={height:840000,tipHash:hashA};
 assert.equal(compareTips(null,prev),'UNKNOWN');
 assert.equal(compareTips(prev,{height:840000,tipHash:hashA}),'SAME_TIP');
 assert.equal(compareTips(prev,{height:840001,tipHash:hashB}),'NEW_HEIGHT');
 assert.equal(compareTips(prev,{height:839999,tipHash:hashB}),'OLDER_OR_LAGGING');
 assert.equal(compareTips(prev,{height:840000,tipHash:hashB}),'SAME_HEIGHT_DIFFERENT_HASH');
});
