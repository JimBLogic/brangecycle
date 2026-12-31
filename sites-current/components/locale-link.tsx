'use client';
import {useSyncExternalStore} from 'react';
import {link} from '../lib/routes';
import {historicalSelectionQuery} from '../lib/historical-lab-selection';
import {parseCompositionQuery} from '../lib/index-compositions';
import {parseReadingComparison,readingComparisonQuery,READING_LOCATION_EVENT} from '../lib/reading-comparison-location';
import type {Locale} from '../lib/economics/types';

export const COMPOSITION_LOCATION_EVENT='brange:composition-location';
const shared:Record<string,readonly string[]> = {
 home:['#home-coverage-title','#changes','#daily-brief-title','#index-reading-title','#cycle-reading'],
 macro:['#dashboard'],
 history:['#hl-explore','#hl-breakdown','#hl-table-title'],
 status:['#reliability','#todas-las-series','#how-it-works','#glossary'],
 cycle:['#composiciones-1000','#simulador-indice','#ejercicios-indice','#lecturas-austriacas','#market-reading','#robustez-edicion','#robustez-edicion-summary',
 '#austriaco-money','#austriaco-monetaryStance','#austriaco-creditRisk','#austriaco-termStructure','#austriaco-production','#austriaco-labour','#austriaco-consumerPrices','#austriaco-resourcesFx','#austriaco-debtBurden','#austriaco-fiscalImpulse','#austriaco-robustness'],
};
export function translatedAnchor(page:string,hash:string){
 return shared[page]?.includes(hash)?hash:'';
}
export function translatedSuffix(page:string,search:string,hash:string){
 const anchor=translatedAnchor(page,hash);
 if(page==='history')return historicalSelectionQuery(search)+anchor;
 if(page==='home')return readingComparisonQuery(parseReadingComparison(search))+anchor;
 if(page!=='cycle'||!anchor)return anchor;
 const state=parseCompositionQuery(search);
 if(!state)return anchor;
 const params=new URLSearchParams({puntos:String(state.score),senal:state.focus});
 if(state.comparison)params.set('comparar',state.comparison);
 return '?'+params+anchor;
}
const subscribe=(notify:()=>void)=>{
 const events=['hashchange','popstate','pageshow',COMPOSITION_LOCATION_EVENT,READING_LOCATION_EVENT];
 for(const event of events)window.addEventListener(event,notify);
 return ()=>{for(const event of events)window.removeEventListener(event,notify);};
};
const read=()=>location.search+location.hash;
const server=()=>'';
export function LocaleLink({locale,active,tail}:{locale:Locale;active:string;tail:string}){
 const other=locale==='es'?'en':'es';
 const state=useSyncExternalStore(subscribe,read,server);
 const index=state.indexOf('#'),search=index<0?state:state.slice(0,index),hash=index<0?'':state.slice(index);
 return <a className="locale" href={link(other,active,tail)+translatedSuffix(active,search,hash)} lang={other} aria-label={locale==='es'?'Switch to English':'Cambiar a español'}>{other.toUpperCase()}</a>;
}
