// node --import ./tests/loader.mjs scripts/validate-index.mjs [--write]
// Fixed-origin retrospective benchmark. No production DB or remote inputs.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {referenceModel} from '../vendor/abcm/model.ts';
import {PUBLIC_SERIES_KEYS} from '../lib/public-series.ts';
import {PUBLIC_MODEL} from '../lib/public-release.ts';
import {BY_KEY} from '../lib/economics/registry.ts';
import {evaluateLinear,slopeSample} from '../lib/predictive-validation.mjs';

// Only for retrospective calculations. Keep original observation dates in storage.
function monthlyPeriods(points, cutoff, origin) {
  const periods = new Map();
  for (const point of points) {
    const date = point.date.slice(0, 7) + '-01';
    if (date > cutoff) continue;
    if (point.releasedAt != null && !(Date.parse(point.releasedAt) <= origin)) continue;
    if (new Date(point.date).toISOString().slice(0, 10) !== point.date) throw Error('Invalid monthly date');
    if (periods.has(date) && periods.get(date).value !== point.value) throw Error('Conflicting monthly observations');
    periods.set(date, {...point, date});
  }
  return [...periods.values()].sort((a,b) => a.date.localeCompare(b.date));
}

export function availableAt(series,origin){
  const at=Date.parse(origin+'-01T00:00:00Z');
  const inputs={bitcoin:[],sp500:[],vix:[],creditSpread:[]};
  for(const key of PUBLIC_SERIES_KEYS){
    const freq=BY_KEY[key]?.frequency;
    // At the start of t use monthly measurements through t-2. Delay daily
    // series for one week and quarterly measurements 90 days after close.
    const last=new Date(at);
    if(freq==='monthly'){
      last.setUTCMonth(last.getUTCMonth()-2);
      inputs[key]=monthlyPeriods(series[key]??[],last.toISOString().slice(0,10),at);
      continue;
    }
    last.setUTCDate(last.getUTCDate()-(freq==='quarterly'?90:7));
    inputs[key]=(series[key]??[]).filter(p=>{
      let measured=new Date(p.date);
      if(freq==='quarterly')measured=new Date(Date.UTC(measured.getUTCFullYear(),measured.getUTCMonth()+3,0));
      return measured<=last;
    });
  }
  return inputs;
}

export function scoreAt(series,origin){
  const data=availableAt(series,origin);
  return referenceModel(data,data.treasuryDebt,[],null,Date.parse(origin+'-01T00:00:00Z')).scores.composite;
}
const period=rows=>({n:rows.length,start:rows[0]?.origin,end:rows.at(-1)?.origin,lastTarget:rows.at(-1)?.target});
export function benchmark(edition){
  const asOf=edition.checkedAt.slice(0,10);
  // Same universe of eligible calendar pairs as the curve experiment.
  const sample=slopeSample(edition.series,asOf);
  const omit=[...sample.omittedOrigins];
  function reconstruct(rows,testing){
    return rows.flatMap(row=>{
      const x=scoreAt(edition.series,row.origin);
      if(Number.isFinite(x))return [{...row,x}];
      if(testing)omit.push(row.origin);
      return [];
    });
  }
  const train=reconstruct(sample.train,false),test=reconstruct(sample.test,true);
  return evaluateLinear(train,test,{policy:PUBLIC_MODEL,asOf,cutoff:'2023-01',horizonMonths:12,embargoMonths:2,
    train:period(train),test:period(test),omittedOrigins:omit.sort()});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const {edition}=JSON.parse(readFileSync(new URL('../evidence/source-sample.json',import.meta.url)));
  const index=benchmark(edition);
  console.log(JSON.stringify(index,null,2));
  if(process.argv.includes('--write')){
    const dest=new URL('../lib/predictive-results.json',import.meta.url);
    writeFileSync(dest,JSON.stringify({...JSON.parse(readFileSync(dest)),index},null,2)+'\n');
  }
}
