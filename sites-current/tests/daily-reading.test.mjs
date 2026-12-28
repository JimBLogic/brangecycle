import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dailyReading} from '../lib/daily-reading.ts';

const now=Date.parse('2026-12-05T05:30:00Z');
const edition=(at,day,dollar,btc,overrides={})=>({
 at,index:54,meta:{modelStatus:'complete',availableWeight:1,sourcePolicyVersion:'v'},latest:{dollar:{date:day,value:dollar},bitcoin:{date:day,value:btc}},
 freshness:[{key:'dollar',source:'api',status:'live'},{key:'bitcoin',source:'Blockchain.com Charts',status:'live'}],...overrides,
});
const a=edition('2026-12-04T04:00:00Z','2026-12-03',110,40000);
const b=edition('2026-12-05T04:00:00Z','2026-12-04',115,41000);

test('missing, previous only and partial never invent a lead',()=>{
 assert.equal(dailyReading(null,a,now).state,'missing');
 assert.equal(dailyReading(a,null,now).state,'baseline');
 const p=dailyReading({...b,index:null},a,now);
 assert.equal(p.state,'partial');assert.equal(p.lead,null);
 assert.equal(dailyReading({...b,meta:{...b.meta,availableWeight:.69}},a,now).state,'partial');
 assert.equal(dailyReading(b,a,now+72*3600000).state,'stale');
 assert.equal(dailyReading(b,{...a,index:null},now).state,'baseline');
});
test('opposition requires synchronized daily series and same expected source',()=>{
 const r=dailyReading(b,a,now);
 assert.equal(r.lead.key,'dollar');assert.equal(r.opposition.key,'bitcoin');
 const mismatch={...b,latest:{...b.latest,bitcoin:{date:'2026-12-03',value:41000}}};
 assert.equal(dailyReading(mismatch,a,now).opposition,null);
 const future={...b,latest:{...b.latest,bitcoin:{date:'2027-01-03',value:41000}}};
 assert.equal(dailyReading(future,a,now).opposition,null);
 const other={...b,freshness:[{key:'dollar',source:'dbnomics',status:'live'}]};
 assert.equal(dailyReading(other,a,now).state,'not-comparable');
});
test('quiet observations are not presented as news, and revisions are not new market moves',()=>{
 const quiet=edition(b.at,'2026-12-04',110,40000);
 assert.equal(dailyReading(quiet,a,now).state,'quiet');
 const revised=edition(b.at,'2026-12-03',115,41000);
 const r=dailyReading(revised,a,now);
 assert.equal(r.lead.revision,true);assert.equal(r.opposition,null);
});

test('a later unchanged verification renews the check clock without inventing a new edition date',()=>{
 const later=now+72*3600000,verification={checkedAt:new Date(later-60000).toISOString(),editionAt:b.at,outcome:'unchanged'};
 const result=dailyReading(b,a,later,verification);
 assert.equal(result.state,'changed');assert.equal(result.at,b.at);assert.equal(result.baselineAt,a.at);
 assert.deepEqual(result.verification,verification);
 assert.equal(dailyReading(b,a,later,{...verification,editionAt:a.at}).state,'stale');
 assert.equal(dailyReading(b,a,later,{...verification,checkedAt:new Date(later+1).toISOString()}).state,'stale');
 assert.equal(dailyReading({...b,index:null},a,later,verification).state,'partial');
});
