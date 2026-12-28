import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const EPISODES = [["2001-04","2001-11"], ["2008-01","2009-06"], ["2020-03","2020-04"]];
const LABEL_CAP = "2024-12";
const W = {money:14, monetaryStance:13, creditRisk:13, termStructure:10, production:12, labour:8, consumerPrices:9, resourcesFx:6, debtBurden:9, fiscalImpulse:6};
function month(s) {
  if(typeof s!=="string"||!/^\d{4}-(0[1-9]|1[0-2])(?:-\d\d)?$/.test(s)) throw Error("invalid date");
  if(s.length===10){
    const t=new Date(s+"T00:00:00Z");
    if(!Number.isFinite(t.getTime())||t.toISOString().slice(0,10)!==s||new Date(t.getTime()+86400000).getUTCDate()!==1) throw Error("invalid month end");
  }
  return Number(s.slice(0,4))*12+Number(s.slice(5,7))-1;
}
function audit(report) {
  if(report.mode!=="retrospective-revised-data"||report.pointInTime!==false||report.publicationDatesKnown!==false) throw Error("not the explicitly revised-data report");
  const groups = {}, totals={all:0, eligible:0, censored:0, withheld:0, scored:0, onsets12:0, onset12WithScore:0, state12:0, state12WithScore:0, onsets6:0, onset6WithScore:0, horizon6Eligible:0};
  const positiveEpisodes=new Set(), scoredEpisodes=new Set();
  const e=EPISODES.map(([a,b])=>[month(a),month(b)]);
  let previous=null;
  for(const r of report.rows) {
    const t=month(r.date), keys=Object.keys(r.signalScores), expected=Object.keys(W);
    if(previous!==null && t!==previous+1) throw Error("non-contiguous or duplicate months");
    previous=t;
    if(keys.length!==expected.length||expected.some(k=>!Object.hasOwn(r.signalScores,k))) throw Error("unknown signal mask");
    const unavailable=expected.filter(k=>r.signalScores[k]===null).sort();
    if(expected.some(k=>r.signalScores[k]!==null && (!Number.isInteger(r.signalScores[k])||r.signalScores[k]<0||r.signalScores[k]>100))) throw Error("invalid signal score");
    if(JSON.stringify(unavailable)!==JSON.stringify([...r.missingSignals].sort())) throw Error("mask mismatch");
    const units=expected.filter(k=>!unavailable.includes(k)).reduce((n,k)=>n+W[k],0);
    if(r.coverage!==units/100||(units<70)!==(r.score===null)) throw Error("coverage mismatch");
    if(r.score!==null) {
      const numerator=expected.filter(k=>!unavailable.includes(k)).reduce((n,k)=>n+r.signalScores[k]*W[k],0);
      if(r.score!==Math.floor((2*numerator+units)/(2*units))) throw Error("composite mismatch");
    }
    const mask=unavailable.join(",")||"none";
    const g=groups[mask]??={coverage:units/100, all:0, eligible:0, censored:0, withheld:0, scored:0, onsets12:0,onset12WithScore:0,state12:0,state12WithScore:0,onsets6:0,onset6WithScore:0,horizon6Eligible:0};
    g.all++;totals.all++;
    if(t+6<=month(LABEL_CAP)){
      for(const row of [g,totals]) {row.horizon6Eligible++;
        if(e.some(([a])=>a>t&&a<=t+6)){row.onsets6++;if(r.score!==null)row.onset6WithScore++;}}
    }
    if(t+12>month(LABEL_CAP)){g.censored++;totals.censored++;continue;}
    const onset=e.filter(([a])=>a>t&&a<=t+12);
    const state=e.some(([a,b])=>a<=t+12&&t+12<=b);
    for(const [a] of onset){positiveEpisodes.add(a);if(r.score!==null)scoredEpisodes.add(a);}
    for(const row of [g,totals]){
      row.eligible++;
      if(r.score===null)row.withheld++;else row.scored++;
      if(onset.length){row.onsets12++;if(r.score!==null)row.onset12WithScore++;}
      if(state){row.state12++;if(r.score!==null)row.state12WithScore++;}
    }
  }
  return {kind:"RETROSPECTIVE_FEASIBILITY_ONLY",modelVersion:report.modelVersion,labelCap:LABEL_CAP,pointInTime:false,positiveEpisodes:positiveEpisodes.size,scoredOnsetEpisodes:scoredEpisodes.size,totals,groups};
}
if(process.argv.includes('--self-test')){
const keys=Object.keys(W);
const row=date=>({date,signalScores:Object.fromEntries(keys.map(k=>[k,k==='creditRisk'?null:50])),missingSignals:['creditRisk'],coverage:.87,score:50});
const rep=rows=>({mode:'retrospective-revised-data',pointInTime:false,publicationDatesKnown:false,modelVersion:'synthetic',rows});
const t=date=>audit(rep([row(date)])).totals;
const rejects=fn=>{try{fn();return false}catch{return true}};
const tests=[
 ['onset t+12 inclusive',()=>t('2019-03-31').onsets12===1],
 ['onset t+13 excluded',()=>t('2019-02-28').onsets12===0],
 ['onset t+1 inclusive',()=>t('2020-02-29').onsets12===1],
 ['onset at t excluded',()=>t('2020-03-31').onsets12===0],
 ['state trough included',()=>t('2019-04-30').state12===1],
 ['state after trough excluded',()=>t('2019-05-31').state12===0],
 ['12mo outcome cutoff',()=>t('2024-01-31').censored===1],
 ['12mo boundary accepted',()=>t('2023-12-31').eligible===1],
 ['6mo separate censor',()=>t('2024-06-30').horizon6Eligible===1&&t('2024-06-30').eligible===0],
 ['reject nonmonth dates',()=>rejects(()=>audit(rep([row('2020-02-28')])))],
 ['reject duplicate month',()=>rejects(()=>audit(rep([row('2020-02-29'),row('2020-02-29')])))],
 ['reject skipped month',()=>rejects(()=>audit(rep([row('2020-02-29'),row('2020-04-30')])))],
 ['reject false mask',()=>rejects(()=>audit(rep([{...row('2020-02-29'),missingSignals:[]}])) )],
 ['reject float score',()=>rejects(()=>audit(rep([{...row('2020-02-29'),score:50.5}])) )],
 ['reject false coverage',()=>rejects(()=>audit(rep([{...row('2020-02-29'),coverage:.70}])) )],
 ['reject alleged PIT',()=>rejects(()=>audit({...rep([row('2020-02-29')]),pointInTime:true}))]
];
for(const [name,fn] of tests){if(!fn())throw Error(name);console.log('PASS '+name)}
console.log(tests.length+'/'+tests.length+' synthetic checks passed');
}else{
  const raw=readFileSync(process.argv[2]??'sites-current/lib/historical-lab-report.json');
  if(createHash('sha256').update(raw).digest('hex')!=='2d80be470ec8c689b894785f5729009b56fd485ab45400cdfe323c8a0db89650')throw Error('wrong v81 report hash; update the chronology and protocol explicitly before analysing another report');
  const data=JSON.parse(raw);
  if(data.rows.length!==323)throw Error('wrong study window');
  console.log(JSON.stringify(audit(data),null,2));
}
