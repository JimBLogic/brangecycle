import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSeries,validDate} from '../lib/macro-core/lib/series-quality.mjs';

// Previous implementation is the oracle; this is a semantics-preserving
// optimization, not a change to the observation/date policy.
function reference(date,now){
 if(typeof date!=='string')return false;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const stamp=Date.parse(date);
 return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===date&&stamp<=now;
}
test('cached canonical stamps retain old Gregorian and cutoff semantics',()=>{
 const unusual=['0000-02-29','0001-01-01','0099-12-31','0100-01-01','1900-02-29','2000-02-29','2023-02-29',
  '2026-02-30','2026-04-31','2026-00-01','2026-13-01','2026-01-00','2026-01-32','2026-01-01\n',
  '2026-1-01','2026-01-01T00:00:00Z','9999-12-31','-0001-01-01','+010000-01-01','',null,undefined,1234,{},new String('2026-01-01')];
 const day=86400000,start=Date.parse('1970-01-01');
 const dates=[...unusual,...Array.from({length:1100},(_,i)=>new Date(start+i*37*day).toISOString().slice(0,10))];
 const clocks=[Date.parse('2026-12-31T23:59:59Z'),Date.parse('2000-02-29'),-1,0,NaN,Infinity,-Infinity];
 for(const now of clocks)for(const date of dates)assert.equal(validDate(date,now),reference(date,now),`${String(date)} @ ${now}`);
});

test('bounded memo caches stamps, never invalid labels or the cutoff result',t=>{
 const day=86400000,start=Date.parse('4000-01-01'),n=9000;
 const dates=Array.from({length:n},(_,i)=>new Date(start+i*day).toISOString().slice(0,10));
 const end=start+(n-1)*day;
 const parse=t.mock.method(Date,'parse',Date.parse);
 for(const date of dates)assert.equal(validDate(date,end),true);
 assert.equal(parse.mock.callCount(),n);
 // The newest canonical stamp is retained even after a backward clock jump.
 assert.equal(validDate(dates.at(-1),end-1),false);
 assert.equal(validDate(dates.at(-1),end),true);
 assert.equal(parse.mock.callCount(),n);
 // The oldest date was evicted; invalid Gregorian spellings are not retained.
 assert.equal(validDate(dates[0],start-1),false);
 assert.equal(parse.mock.callCount(),n+1);
 assert.equal(validDate(dates[0],start),true);
 assert.equal(validDate('4001-02-30',end),false);
 assert.equal(validDate('4001-02-30',end),false);
 assert.equal(parse.mock.callCount(),n+3);
});

test('normalization never admits a future observation after warming the date memo',()=>{
 const rows=[{date:'2026-10-01',value:1},{date:'2026-10-02',value:0},{date:'2026-10-02',value:2}];
 const before=Date.parse('2026-10-02')-1,after=before+1;
 assert.deepEqual(normalizeSeries(rows,after),[{date:'2026-10-01',value:1},{date:'2026-10-02',value:2}]);
 assert.deepEqual(normalizeSeries(rows,before),[{date:'2026-10-01',value:1}]);
 assert.deepEqual(normalizeSeries(rows,after),[{date:'2026-10-01',value:1},{date:'2026-10-02',value:2}]);
});
