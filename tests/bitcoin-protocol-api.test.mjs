import test from 'node:test';
import assert from 'node:assert/strict';
import {GET,POST} from '../app/api/bitcoin/protocol-lab/route.ts';

function req(params=''){return new Request('https://brangecycle.example.test/api/bitcoin/protocol-lab'+params);}
test('Bitcoin Protocol Lab API returns deterministic block subsidy without external dependencies',async()=>{
 const r=await GET(req('?height=840000'));
 assert.equal(r.status,200);
 const j=await r.json();
 assert.equal(j.kind,'DETERMINISTIC_BITCOIN_ARITHMETIC');
 assert.equal(j.data.issuance.subsidySats,'312500000');
 assert.equal(j.data.issuance.nextHalvingHeight,1050000);
 assert.equal(j.data.fee,null);
 assert.equal(j.provenance.networkObservation,false);
 assert.equal(j.provenance.fiatPriceObservation,false);
 assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
});
test('Bitcoin Protocol Lab API fee estimates never pretend to be live fee rates',async()=>{
 const r=await GET(req('?vbytes=141&sat_per_vb=0.1'));
 assert.equal(r.status,200);
 const j=await r.json();
 assert.equal(j.data.fee.estimatedTotalFeeSats,'15');
 assert.equal(j.data.issuance,null);
 assert.match(j.provenance.warnings.join(' '),/user-supplied/);
});
test('Bitcoin Protocol Lab API allows independent price-free issuance and fee calculation',async()=>{
 const r=await GET(req('?height=839999&vbytes=141&sat_per_vb=2.5'));
 assert.equal(r.status,200);
 const j=await r.json();
 assert.equal(j.data.issuance.blocksUntilNextHalving,1);
 assert.equal(j.data.fee.estimatedTotalFeeSats,'353');
});
test('Bitcoin Protocol Lab API rejects unknown query, duplicate and absent parameters',async()=>{
 for(const qs of ['', '?mode=refresh','?height=1&height=2','?height=','?height=01','?vbytes=250','?sat_per_vb=1','?height=-1','?vbytes=0&sat_per_vb=1','?vbytes=250&sat_per_vb=1.00001']){
  const r=await GET(req(qs));
  assert.equal(r.status,400,qs);
 }
});
test('Bitcoin Protocol Lab API rejects all POST writes and never starts collection',async()=>{
 const r=await POST(req('?height=840000'));
 assert.equal(r.status,405);
 const j=await r.json();
 assert.equal(j.status,'READ_ONLY_ENDPOINT');
});
