'use client';
import {useState} from 'react';
import {BY_KEY} from '../lib/economics/registry';
import type {Locale,Observation,Point} from '../lib/economics/types';
import {say} from '../lib/routes';
import {SignalChart} from './chart';
export type BridgeChartSeries={key:string;points:Point[];observation?:Observation};
export function MacroBridgeChart({locale:l,chartSeries,snapshotId,historic}:{locale:Locale;chartSeries:BridgeChartSeries[];snapshotId:string;historic:boolean}){
 const [selected,setSelected]=useState(chartSeries[0]?.key??'');
 const series=chartSeries.find(s=>s.key===selected)??chartSeries[0];
 if(!series)return null;
 return <section className="section" id="dashboard"><h2>{say(l,'Explorar series','Explore series')} · {historic?say(l,'histórico','historical'):say(l,'edición compartida','shared edition')}</h2>
  <div className="bridge-chart-control"><label>{say(l,'Serie del gráfico','Chart series')}<select value={series.key} onChange={event=>setSelected(event.currentTarget.value)}>{chartSeries.map(s=><option key={s.key} value={s.key}>{BY_KEY[s.key].name[l]}</option>)}</select></label></div>
  <SignalChart key={series.key} definition={BY_KEY[series.key]} locale={l} points={series.points} observation={series.observation} snapshotId={snapshotId}/>
 </section>;
}
