import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {Comparison} from '../components/comparison.tsx';
import {READING_LOCATION_EVENT} from '../lib/reading-comparison-location.ts';

// Deterministic isolated hook harness, not a browser or hydration benchmark.
// Use the actual Comparison function/handlers and a pinned React dispatcher;
// replace only browser services with local in-memory event/history/fetch mocks.
// The suite detects state transitions, cancellation and ownership of listeners;
// the repository's SSR tests cover markup, while real browser QA is separate.
const internals=React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const edition='2026-12-30T06:00:00.000Z';
const baseline=(day)=>day+'T06:00:00.000Z';
const proof={editionAt:edition,checkedAt:edition,outcome:'published'};
const reading=(day)=>({at:edition,baselineAt:baseline(day),verification:proof,
  currentScore:51,previousScore:50,currentWeight:.87,previousWeight:.87,
  components:null,moves:[],lead:null,opposition:null,state:'quiet'});
const props=(choice='previous',date='',day='2026-12-29')=>({locale:'en',reading:reading(day),initialSelection:{choice,date},currentModel:{score:51,weight:.87}});

function descendants(node){
 if(node===null||node===undefined||typeof node==='boolean')return [];
 if(Array.isArray(node))return node.flatMap(descendants);
 if(typeof node!=='object')return [node];
 return [node,...descendants(node.props?.children)];
}
function text(node){return descendants(node).filter(x=>typeof x==='string'||typeof x==='number').join(' ');}
class MockWindow extends EventTarget{
 listeners=new Map();
 addEventListener(type,listener,options){let set=this.listeners.get(type);if(!set)this.listeners.set(type,set=new Set());set.add(listener);super.addEventListener(type,listener,options);}
 removeEventListener(type,listener,options){this.listeners.get(type)?.delete(listener);super.removeEventListener(type,listener,options);}
 count(){return [...this.listeners.values()].reduce((n,s)=>n+s.size,0);}
}
function mount(t,initial,url='/en/?compare=week#daily-brief-title'){
 const old={window:globalThis.window,location:globalThis.location,history:globalThis.history,fetch:globalThis.fetch};
 const win=new MockWindow(),loc={pathname:'',search:'',hash:'',href:'',reload(){}};
 const setURL=(value)=>{const u=new URL(value,'https://fixture.invalid'+loc.pathname+loc.search+loc.hash);Object.assign(loc,{pathname:u.pathname,search:u.search,hash:u.hash,href:u.href});};
 setURL(url);
 const pushes=[],replacements=[],history={state:{fixture:true},
  pushState(state,_title,url){this.state=state;pushes.push(url);setURL(url);},
  replaceState(state,_title,url){this.state=state;replacements.push(url);setURL(url);}
 };
 globalThis.window=win;globalThis.location=loc;globalThis.history=history;win.location=loc;win.history=history;
 const requests=[];
 globalThis.fetch=(url,options={})=>new Promise((resolve,reject)=>requests.push({url,options,resolve,reject}));
 let p=initial,output,dirty=true,index=0,slots=[],effects=[],mounted=true;
 const renderFrames=[];
 function slot(kind,create){
  const i=index++;
  if(!slots[i])slots[i]={kind,...create()};
  assert.equal(slots[i].kind,kind,'hook order changed within same mount');
  return slots[i];
 }
 function memo(kind,make,deps){
  const s=slot(kind,()=>({value:make(),deps}));
  if(!same(s.deps,deps)){s.deps=deps;s.value=make();}
  return s.value;
 }
 function effect(fn,deps){
  const s=slot('effect',()=>({deps:undefined,cleanup:undefined}));
  if(!same(s.deps,deps)){s.deps=deps;effects.push(()=>{s.cleanup?.();s.cleanup=fn();});}
 }
 const dispatcher={
  useContext:context=>context._currentValue,
  useState(initial){const s=slot('state',()=>({value:typeof initial==='function'?initial():initial}));return [s.value,s.valueSetter??(s.valueSetter=(next)=>{const v=typeof next==='function'?next(s.value):next;if(!Object.is(v,s.value)){s.value=v;dirty=true;}})];},
  useRef(initial){return slot('ref',()=>({value:{current:initial}})).value;},
  useCallback(fn,deps){return memo('callback',()=>fn,deps);},
  useMemo(fn,deps){return memo('memo',fn,deps);},
  useEffect:effect,useLayoutEffect:effect,
  useSyncExternalStore(subscribe,getSnapshot){
   const s=slot('store',()=>({subscribe:undefined,cleanup:undefined,snapshot:getSnapshot()}));
   s.snapshot=getSnapshot();
   if(s.subscribe!==subscribe){s.subscribe=subscribe;effects.push(()=>{s.cleanup?.();s.cleanup=subscribe(()=>{const next=getSnapshot();if(!Object.is(s.snapshot,next)){s.snapshot=next;dirty=true;}});});}
   return s.snapshot;
  },
 };
 function flush(){
  for(let n=0;dirty;n++){
   assert.ok(n<30,'runaway hook update in isolated harness');
   dirty=false;index=0;effects=[];
   const previous=internals.H;
   try{internals.H=dispatcher;output=Comparison(p);}finally{internals.H=previous;}
   const pressed=descendants(output.props.controls).find(x=>x.type==='button'&&x.props['aria-pressed']===true);
   renderFrames.push({selected:text(pressed),pending:output.props.pending,baselineAt:output.props.reading?.baselineAt,
     verification:output.props.reading?.verification});
   for(const fn of effects)fn();
  }
  return output;
 }
 function unmount(){
  if(!mounted)return;
  mounted=false;for(const s of slots)s.cleanup?.();
 }
 t.after(()=>{unmount();Object.assign(globalThis,old);});
 function button(label){const b=descendants(flush().props.controls).find(x=>x.type==='button'&&text(x)===label);assert.ok(b,'missing button '+label);return b;}
 function click(label){button(label).props.onClick();flush();}
 function selected(){const b=descendants(flush().props.controls).find(x=>x.type==='button'&&x.props['aria-pressed']===true);return text(b);}
 async function resolve(i,value){assert.ok(requests[i]);requests[i].resolve({ok:true,status:200,json:async()=>value});await Promise.resolve();await Promise.resolve();await Promise.resolve();flush();}
 function navigate(url,event='popstate'){setURL(url);win.dispatchEvent(new Event(event));flush();}
 function changeDate(value){const input=descendants(flush().props.controls).find(x=>x.type==='input'&&x.props.type==='date');assert.ok(input);input.props.onChange({target:{value},currentTarget:{value}});flush();}
 function rerender(next){p=next;dirty=true;flush();}
 flush();
 return {win,loc,requests,pushes,replacements,renderFrames,click,selected,resolve,navigate,changeDate,rerender,unmount,flush,statusText:()=>text(flush().props.controls),visibleReading:()=>flush().props.reading,pending:()=>flush().props.pending};
}

test('remount must reconcile stale SSR comparison props with the current address bar',async t=>{
 const h=mount(t,props('week','2026-12-23','2026-12-23'),'/en/#daily-brief-title');
 assert.equal(h.selected(),'Previous edition','URL previous selection wins over stale week SSR props');
 assert.equal(h.pending(),true,'old baseline must not display while reconciling');
 assert.ok(h.renderFrames.filter(x=>x.selected==='Previous edition').every(x=>x.pending||x.baselineAt!==baseline('2026-12-23')),'no visible old SSR baseline under new committed control before effect');
 assert.equal(h.requests.length,1);
 assert.match(h.requests[0].url,/previous=1/);
 await h.resolve(0,reading('2026-12-29'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-29'));
 assert.equal(h.loc.search,'');
 assert.equal(h.pushes.length,0,'mount reconciliation never pushes history');
});

test('matching SSR selection does not refetch or flicker on initial mount',t=>{
 const h=mount(t,props('week','2026-12-23','2026-12-23'));
 assert.equal(h.selected(),'1 week');
 assert.equal(h.pending(),false);
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-23'));
 assert.equal(h.requests.length,0);
 assert.equal(h.pushes.length,0);
});
test('clicking the same valid committed choice revalidates without another history entry',async t=>{
 const h=mount(t,props('week','2026-12-23','2026-12-23'));
 assert.equal(h.requests.length,0,'matching SSR has no implicit request');
 h.click('1 week');
 assert.equal(h.selected(),'1 week');
 assert.equal(h.requests.length,1,'explicit choice revalidates current data');
 assert.equal(h.pending(),true);
 assert.equal(h.pushes.length,0);
 h.click('1 week');
 assert.equal(h.requests.length,2,'a newer explicit refresh supersedes the older request');
 assert.equal(h.requests[0].options.signal.aborted,true);
 assert.equal(h.pushes.length,0);
 await h.resolve(1,reading('2026-12-23'));
 await h.resolve(0,reading('2026-12-22'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-23'));
});
test('previous is a valid pending comparison, not an invalid date prompt',async t=>{
 const h=mount(t,props('week','2026-12-23','2026-12-23'));
 h.click('Previous edition');
 assert.equal(h.selected(),'Previous edition');
 assert.equal(h.pending(),true);
 assert.match(h.statusText(),/Comparing/);
 assert.doesNotMatch(h.statusText(),/Choose a date before/);
 assert.equal(h.loc.search,'');
 await h.resolve(0,reading('2026-12-29'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-29'));
});

test('late response after rapid choices and popstate never replaces latest selection',async t=>{
 const h=mount(t,props('previous','','2026-12-29'),'/en/#daily-brief-title');
 h.click('1 day'); const beforeWeek=h.renderFrames.length; h.click('1 week');
 assert.ok(h.renderFrames.slice(beforeWeek).filter(x=>x.selected==='1 week').every(x=>x.pending||x.baselineAt===baseline('2026-12-23')),'new control must not display previous result before fetch effect');
 assert.equal(h.requests.length,2);
 assert.equal(h.requests[0].options.signal.aborted,true);
 assert.equal(h.selected(),'1 week');
 assert.match(h.loc.search,/compare=week/);
 h.navigate('/en/#daily-brief-title');
 assert.equal(h.requests.length,3);
 assert.equal(h.requests[1].options.signal.aborted,true);
 assert.equal(h.selected(),'Previous edition');
 await h.resolve(2,reading('2026-12-29'));
 await h.resolve(1,reading('2026-12-23'));
 await h.resolve(0,reading('2026-12-29'));
 assert.equal(h.selected(),'Previous edition');
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-29'));
 assert.equal(h.loc.search,'');
});

test('custom date draft preserves the committed URL selection and current result until a valid date',async t=>{
 const h=mount(t,props('week','2026-12-23','2026-12-23'));
 h.click('Pick date');
 assert.equal(h.selected(),'1 week','aria-pressed identifies committed URL, not a draft');
 assert.equal(h.pending(),false,'the committed result remains visible until a valid new selection');
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-23'));
 assert.match(h.statusText(),/current comparison stays unchanged/i);
 assert.equal(h.requests.length,0);
 assert.equal(h.pushes.length,0);
 assert.equal(h.loc.search,'?compare=week','URL retains last committed valid choice while draft is incomplete');
 h.changeDate('2026-12-30');
 assert.equal(h.selected(),'1 week');
 assert.equal(h.pending(),false);
 assert.equal(h.requests.length,0);
 assert.equal(h.pushes.length,0);
 h.changeDate('2026-12-22');
 assert.equal(h.selected(),'Pick date');
 assert.equal(h.pending(),true);
 assert.equal(h.requests.length,1);
 assert.equal(h.pushes.length,1);
 assert.equal(h.loc.search,'?compare=custom&date=2026-12-22');
 await h.resolve(0,reading('2026-12-22'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-22'));
});

test('external canonical reading-location event reconciles controls without appending history',async t=>{
 const h=mount(t,props('previous','','2026-12-29'),'/en/#daily-brief-title');
 h.navigate('/en/?compare=week#daily-brief-title',READING_LOCATION_EVENT);
 assert.equal(h.selected(),'1 week');
 assert.equal(h.requests.length,1);
 assert.equal(h.pushes.length,0);
 await h.resolve(0,reading('2026-12-23'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-23'));
});

test('pageshow restores the canonical URL without appending history',async t=>{
 const h=mount(t,props('previous','','2026-12-29'),'/en/#daily-brief-title');
 h.navigate('/en/?compare=week#daily-brief-title','pageshow');
 assert.equal(h.selected(),'1 week');
 assert.equal(h.requests.length,1);
 assert.equal(h.pushes.length,0);
 await h.resolve(0,reading('2026-12-23'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-23'));
});

test('same-semantic SSR prop refresh does not cancel an in-flight valid URL comparison',async t=>{
 const initial=props('previous','','2026-12-29');
 const h=mount(t,initial,'/en/#daily-brief-title');
 h.click('1 week');
 assert.equal(h.requests.length,1);
 const current=h.requests[0];
 h.rerender(structuredClone(initial));
 assert.equal(h.selected(),'1 week');
 assert.equal(current.options.signal.aborted,false,'equivalent new props must not lose pending request');
 assert.equal(h.requests.length,1,'no redundant request for equal proof and selection');
 await h.resolve(0,reading('2026-12-23'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-23'));
});

test('baseline-only SSR prop change with same exact proof and current model retains the active request',async t=>{
 const initial=props('previous','','2026-12-29');
 const h=mount(t,initial,'/en/#daily-brief-title');
 h.click('1 week');
 assert.equal(h.requests.length,1);
 const current=h.requests[0];
 const baselineOnly={...initial.reading,state:'baseline',baselineAt:null,previousScore:null,currentScore:null,currentWeight:undefined};
 h.rerender({...initial,reading:baselineOnly});
 assert.equal(h.selected(),'1 week');
 assert.equal(current.options.signal.aborted,false,'baseline-only SSR fields are not current-model identity');
 assert.equal(h.requests.length,1);
 await h.resolve(0,reading('2026-12-23'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-23'));
});
test('new exact proof/model identity at the same URL cannot accept the old in-flight response',async t=>{
 const initial=props('previous','','2026-12-29');
 const h=mount(t,initial,'/en/#daily-brief-title');
 h.click('1 week');
 const oldRequest=h.requests[0];
 assert.ok(oldRequest);
 const newProof={...proof,checkedAt:'2026-12-30T06:01:00.000Z'};
 const newReading={...reading('2026-12-23'),currentScore:52,verification:newProof};
 h.rerender({...props('week','2026-12-23','2026-12-23'),reading:newReading,currentModel:{score:52,weight:.87}});
 assert.equal(h.selected(),'1 week');
 assert.equal(oldRequest.options.signal.aborted,true,'proof/model revision cancels old attempt');
 if(h.pending()){
  assert.ok(h.requests.length>=2,'new identity must either adopt matching SSR seed or fetch again');
  await h.resolve(h.requests.length-1,newReading);
 }
 await h.resolve(0,reading('2026-12-23'));
 assert.equal(h.pending(),false);
 assert.equal(h.visibleReading().currentScore,52);
 assert.deepEqual(h.visibleReading().verification,newProof);
 assert.equal(h.loc.search,'?compare=week');
});

test('history navigation discards incomplete custom draft and restores the canonical committed choice',async t=>{
 const h=mount(t,props('week','2026-12-23','2026-12-23'));
 h.click('Pick date');h.changeDate('2026-12-30');
 assert.equal(h.requests.length,0);
 assert.equal(h.pushes.length,0);
 h.navigate('/en/#daily-brief-title');
 assert.equal(h.selected(),'Previous edition');
 assert.equal(h.requests.length,1);
 assert.doesNotMatch(h.statusText(),/current comparison stays unchanged/i);
 await h.resolve(0,reading('2026-12-29'));
 assert.equal(h.visibleReading().baselineAt,baseline('2026-12-29'));
 assert.equal(h.loc.search,'');
 assert.equal(h.pushes.length,0);
});

test('unmount aborts active request and removes every owned listener',t=>{
 const h=mount(t,props('previous','','2026-12-29'),'/en/#daily-brief-title');
 assert.ok(h.win.count()>0);
 h.click('1 week');
 assert.equal(h.requests.length,1);
 h.unmount();
 assert.equal(h.requests[0].options.signal.aborted,true);
 assert.equal(h.win.count(),0);
});
