import {useEffect,useState} from 'react';
import {archiveFor,fetchHistory} from '../lib/chart-history';
import type {Point,SeriesDefinition} from '../lib/economics/types';

export function useChartHistory(definition:SeriesDefinition|undefined,enabled:boolean) {
  const [result,setResult]=useState<{key:string;points:Point[];failed:boolean}>();
  const series=enabled && definition && archiveFor(definition) ? definition : undefined;
  useEffect(()=>{
    if (!series) return;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    let active=true;
    fetchHistory(series,controller.signal).then(points=>{
      if (active) setResult({key:series.key,points,failed:false});
    }).catch(()=>{
      if (active) setResult({key:series.key,points:[],failed:true});
    }).finally(()=>clearTimeout(timeout));
    return ()=>{active=false;clearTimeout(timeout);controller.abort();};
  },[series]);
  return series && result?.key===series.key ? result : undefined;
}
