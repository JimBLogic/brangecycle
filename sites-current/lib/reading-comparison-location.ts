import {priorDay,validDay} from './compare-day';

export const READING_LOCATION_EVENT='brange:reading-location';
export type ComparisonChoice='previous'|'day'|'week'|'month'|'custom';
export type ComparisonSelection={choice:ComparisonChoice;date:string};
export const defaultComparison:ComparisonSelection={choice:'previous',date:''};

// Query state contains only an allowlisted comparison and (for custom)
// a valid calendar date. No user identifiers, preferences, or other params.
export function parseReadingComparison(search:string|URLSearchParams):ComparisonSelection{
 const params=typeof search==='string'?new URLSearchParams(search):search;
 const choices=params.getAll('compare'),dates=params.getAll('date');
 if(choices.length!==1||dates.length>1)return defaultComparison;
 const choice=choices[0];
 if(choice==='day'||choice==='week'||choice==='month')return dates.length?defaultComparison:{choice,date:''};
 if(choice==='custom'&&dates.length===1&&validDay(dates[0]))return {choice,date:dates[0]};
 return defaultComparison;
}
export function resolveReadingComparison(selection:ComparisonSelection,editionDay:string):ComparisonSelection{
 if(!validDay(editionDay)||selection.choice==='previous')return defaultComparison;
 const date=selection.choice==='custom'?selection.date:priorDay(editionDay,selection.choice);
 if(!validDay(date)||date>=editionDay)return defaultComparison;
 return {choice:selection.choice,date};
}
export function readingComparisonQuery(selection:ComparisonSelection){
 if(selection.choice==='previous')return '';
 if(selection.choice==='custom'){
  if(!validDay(selection.date))return '';
  return '?'+new URLSearchParams({compare:'custom',date:selection.date});
 }
 return '?'+new URLSearchParams({compare:selection.choice});
}

// A primitive external-store snapshot is authoritative even when the router
// reuses or restores server props for a different comparison. React checks
// it on mount/hydration as well as after each history notification.
export const readReadingLocation=()=>window.location.search;
export function subscribeReadingLocation(notify:()=>void){
 const events=['popstate','pageshow',READING_LOCATION_EVENT];
 for(const event of events)window.addEventListener(event,notify);
 return ()=>{for(const event of events)window.removeEventListener(event,notify);};
}
export function readingSelectionKey(selection:ComparisonSelection){
 return JSON.stringify([selection.choice,selection.date]);
}
