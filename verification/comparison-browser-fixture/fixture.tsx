import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Comparison} from './SOURCE/components/comparison';
import {LocaleLink} from './SOURCE/components/locale-link';
import {parseReadingComparison,resolveReadingComparison,READING_LOCATION_EVENT} from './SOURCE/lib/reading-comparison-location';
const at='2026-12-31T04:07:11.202Z', day='2026-12-31';
const proof={editionAt:at,checkedAt:at,outcome:'published'};
const currentModel={score:51,weight:.87};
const reading=(date:string)=>({at,baselineAt:date+'T04:07:11.202Z',verification:proof,currentScore:51,previousScore:50,currentWeight:.87,previousWeight:.87,components:null,moves:[],lead:null,opposition:null,state:'quiet'} as const);
const selection=()=>resolveReadingComparison(parseReadingComparison(location.search),day);
const baseDate=(s:ReturnType<typeof selection>)=>s.choice==='previous'?'2026-12-30':s.date;
const calls:{key:string,aborted:boolean}[]=[];
const area=document.getElementById('requests')!;
const print=()=>area.textContent=JSON.stringify(calls);
window.fetch=async (input,init)=>{
 const addr=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.origin);
 if(addr.origin!==location.origin||addr.pathname!=='/api/reading')throw new Error('fixture blocks all real requests');
 const d=addr.searchParams.get('previous')==='1'?'2026-12-30':addr.searchParams.get('date')!;
 const rec={key:d,aborted:false};calls.push(rec);print();
 init?.signal?.addEventListener('abort',()=>{rec.aborted=true;print()});
 // Deliberately ignore abort in the mocked response to challenge stale suppression.
 await new Promise(resolve=>setTimeout(resolve,d==='2026-12-24'?650:d==='2026-12-30'?90:250));
 return new Response(JSON.stringify(reading(d)),{headers:{'Content-Type':'application/json'}});
};
function Fixture(){
 const locale=location.pathname.startsWith('/es')?'es':'en';
 const [state,setState]=useState(()=>({key:0,sel:selection()}));
 function staleMount(){setState(x=>({key:x.key+1,sel:{choice:'week',date:'2026-12-24'}}));}
 function remount(){setState(x=>({key:x.key+1,sel:selection()}));}
 function go(q:string){history.pushState(history.state,'',location.pathname+q+'#daily-brief-title');window.dispatchEvent(new Event(READING_LOCATION_EVENT));}
 return <><header><LocaleLink locale={locale} active="home" tail=""/><h1>Isolated synthetic comparison fixture</h1><p>Current: 51/100 and 87%; no live data or outbound calls.</p></header><nav aria-label="Fixture actions"><button onClick={staleMount}>Inject stale SSR week remount</button><button onClick={remount}>Remount with matching URL</button><button onClick={()=>go('?compare=week')}>External location week</button><button onClick={()=>{history.pushState(history.state,'',location.pathname+'#daily-brief-title');window.dispatchEvent(new Event('pageshow'))}}>Simulate pageshow previous</button><button onClick={()=>{history.back()}}>History back</button><button onClick={()=>{history.forward()}}>History forward</button></nav><Comparison key={state.key} locale={locale} reading={reading(baseDate(state.sel)) as any} initialSelection={state.sel} currentModel={currentModel}/></>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
