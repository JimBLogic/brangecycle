const parts=date=>Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(date).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
/** Adapted from verified ABCM daily recovery: late runs catch up, reads never forge editions. */
export function productionDecision(health,now=new Date()){
 const p=parts(now),hour=Number(p.hour),needsRefresh=hour<9?'OUTSIDE_WINDOW':'REFRESH';
 const run=health?.lastCompletedCheck,at=run?.completed_at&&new Date(run.completed_at);let payload;try{payload=JSON.parse(run?.payload_json??'{}')}catch{payload={}}
 if(!at||!Number.isFinite(at.getTime())||at>now||run.status!=='COMPLETED'||run.upstream_requests<=0||payload.verification?.complete!==true||payload.verification?.validated!==20)return needsRefresh;
 const r=parts(at);if(['year','month','day'].some(k=>p[k]!==r[k]))return needsRefresh;
 // Current execution window, even if an earlier successful check exists today.
 const window=hour>=18?18:hour>=12?12:hour>=9?9:0;
 return Number(r.hour)>=window?'VERIFY':needsRefresh;
}
