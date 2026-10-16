// Recovery evidence only: trusted repository sources, orchestration V8, no Node/TS/React runtime.
// This deliberately narrow adapter erases explicit type syntax from three pure helper modules.
// It does not typecheck, render components, issue HTTP requests or validate a build.
// Normal validation must import the actual modules with tests/loader.mjs.

export function loadLogic(files){
 const transformations=[
  ['comparison?:Input','comparison'],[':unknown[][]',''],[':Point[][]',''],[':Point[]',''],[':number[]',''],
  [':ChartView',''],[':Frequency',''],[':Locale',''],[':Input',''],[':Point',''],[':string',''],[':number',''],[':unknown',''],
  ['new Map<string,Point>()','new Map()'],[".at(-1)!",".at(-1)"],['right.get(period)!','right.get(period)'],[' as const','']
 ];
 function erase(source){
  let js=source.split('\n').filter(line=>!line.startsWith('import ')&&!line.startsWith('export type ')&&!line.startsWith('type Input=')).join('\n');
  for(const [from,to] of transformations)js=js.split(from).join(to);
  return js.replace(/^export /gm,'');
 }
 const scaleJs=erase(files['sites-current/lib/chart-scale.ts']);
 const scale=new Function(scaleJs+'\nreturn {cleanChartPoints,commonNormalized,niceScale,dateTicks,formatAxisTick,miniChartScale:typeof miniChartScale==="function"?miniChartScale:undefined};')();
 const viewJs=erase(files['sites-current/lib/chart-view.ts']);
 const view=new Function('cleanChartPoints','commonNormalized',viewJs+'\nreturn {chartRange,buildChartView,chartViewCsv,NORMALIZED_UNIT};')(scale.cleanChartPoints,scale.commonNormalized);
 const historyJs=erase(files['sites-current/lib/historical-comparison.ts']);
 const history=new Function('cleanChartPoints',historyJs+'\nreturn {historicalComparison};')(scale.cleanChartPoints);
 return {functions:{...scale,...view,...history},transformations};
}
export function runCases(files,testSource,names){
 const {functions,transformations}=loadLogic(files),results=[];
 const deep=(a,b)=>Object.is(a,b)||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&deep(a[k],b[k])));
 const assert={
  equal(a,b){if(!Object.is(a,b))throw new Error('Expected '+JSON.stringify(b)+'; received '+JSON.stringify(a));},
  notEqual(a,b){if(Object.is(a,b))throw new Error('Expected distinct values; both '+JSON.stringify(a));},
  deepEqual(a,b){if(!deep(a,b))throw new Error('Expected '+JSON.stringify(b)+'; received '+JSON.stringify(a));},
  ok(a){if(!a)throw new Error('Expected a truthy result');}
 };
 const test=(name,fn)=>{if(names&&!names.includes(name))return;try{fn();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',message:String(e.message)});}};
 const source=testSource.split('\n').filter(line=>!line.startsWith('import ')).join('\n');
 new Function('test','assert',...Object.keys(functions),source)(test,assert,...Object.values(functions));
 return {results,transformations};
}
