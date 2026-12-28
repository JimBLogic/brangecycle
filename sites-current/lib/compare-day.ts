const madrid=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'});
export const editionDay=(stamp:string)=>madrid.format(new Date(stamp));
export const validDay=(v:string)=>/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function priorDay(day:string,unit:'day'|'week'|'month'){
 const d=new Date(day);
 if(unit==='month'){
  const n=d.getUTCDate();
  d.setUTCDate(0);
  d.setUTCDate(Math.min(n,d.getUTCDate()));
 }else d.setUTCDate(d.getUTCDate()-(unit==='day'?1:7));
 return d.toISOString().slice(0,10);
}
// Madrid midnight following the requested date, including DST change days.
export function cutoff(day:string){
 const utc=Date.parse(day)+86400000;
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',hourCycle:'h23'}).format(utc));
 return new Date(utc-hour*3600000).toISOString();
}
