/** Offline research prototypes. No transport, persistence, rights or source authorization. */
const G17=Object.freeze({
 INDPRO:{url:'https://www.federalreserve.gov/releases/g17/Current/ipdisk/ip_sa.txt',unit:'2022=100'},
 TCU:{url:'https://www.federalreserve.gov/releases/g17/Current/ipdisk/utl_sa.txt',unit:'percent'},
});
function cutoffDate(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('invalid cutoff');
 const d=new Date(s+'T00:00:00Z');
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==s)throw Error('invalid cutoff');
 return s.slice(0,7);
}
// URL and unit must come from independently verified metadata; this parser cannot authenticate the file by contents.
export function parseG17(body,{series,url,unit,releaseDate}){
 const spec=G17[series];if(!spec||url!==spec.url||unit!==spec.unit)throw Error('source identity mismatch');
 if(typeof body!=='string'||new TextEncoder().encode(body).length>8*1024*1024)throw Error('body size');
 const cutoff=cutoffDate(releaseDate),lines=body.split(/\r?\n/);
 if(lines.filter(s=>s.trim()==='"B50001: Total index"').length!==1)throw Error('missing/duplicate index heading');
 const years=new Set(),out=[];
 for(const line of lines){
  if(line.slice(0,16).trim()!=='"B50001"')continue;
  const year=line.slice(16,20),n=(line.length-23)/10;
  if(!/^\d{4}$/.test(year)||years.has(year)||year<'1900'||year>cutoff.slice(0,4)||line.slice(20,23)!=='   '||!Number.isInteger(n)||n<1||n>12||year!==cutoff.slice(0,4)&&n!==12)throw Error('invalid fixed record');
  years.add(year);
  for(let m=0;m<n;m++){
   const v=line.slice(23+m*10,33+m*10).trim(),month=year+'-'+String(m+1).padStart(2,'0');
   if(v===''||v==='na')continue;
   if(month>cutoff||!/^\d+\.\d{4}$/.test(v)||!Number.isFinite(Number(v)))throw Error('invalid value or future observation');
   const value=Number(v);
   // Coarse sanity bounds, not authority to replace source-specific release checks.
   if(value<0||value>(series==='TCU'?100:1000))throw Error('value out of range');
   out.push({date:month+'-01',value});
  }
 }
 if(!out.length)throw Error('no matching observations');
 return out.sort((a,b)=>a.date.localeCompare(b.date));
}
const BLS_IDS=['CUSR0000SA0','LNS14000000'];
export function parseBLS(body,{releaseDate,startYear,endYear}){
 const cutoff=cutoffDate(releaseDate);
 if(!Number.isInteger(startYear)||!Number.isInteger(endYear)||startYear<1900||endYear<startYear||endYear-startYear>9||endYear>Number(cutoff.slice(0,4)))throw Error('invalid year range');
 if(body?.status!=='REQUEST_SUCCEEDED'||!Array.isArray(body.message)||body.message.length!==0||!Array.isArray(body.Results?.series)||body.Results.series.length!==2)throw Error('BLS request incomplete');
 const output={};
 for(const item of body.Results.series){
  const id=item.seriesID;if(!BLS_IDS.includes(id)||Object.hasOwn(output,id)||!Array.isArray(item.data)||!item.data.length)throw Error('series identity');
  const obs=new Map();
  for(const entry of item.data){
   const year=entry.year,period=entry.period;
   if(typeof year!=='string'||!/^\d{4}$/.test(year)||+year<startYear||+year>endYear||typeof period!=='string')throw Error('invalid period');
   if(period==='M13')continue;
   if(!/^M(0[1-9]|1[0-2])$/.test(period))throw Error('invalid month');
   const month=year+'-'+period.slice(1);
   if(month>cutoff)throw Error('future observation');
   if(typeof entry.value!=='string'||!/^\d+(?:\.\d+)?$/.test(entry.value)||!Number.isFinite(Number(entry.value)))throw Error('invalid value');
   const value=Number(entry.value);
   if(id==='LNS14000000'&&value>100||id==='CUSR0000SA0'&&value<=0)throw Error('range');
   if(obs.has(month)&&obs.get(month)!==value)throw Error('conflicting duplicate');
   obs.set(month,value);
  }
  if(!obs.size)throw Error('no monthly data');
  output[id]=[...obs].sort(([a],[b])=>a.localeCompare(b)).map(([month,value])=>({date:month+'-01',value}));
 }
 return output;
}
