'use client';
import {useState,useMemo} from 'react';
import {SERIES} from '../lib/economics/registry';
import type {Locale,Observation,Point} from '../lib/economics/types';
import {say} from '../lib/routes';
import {SignalCard} from './signal-card';
export function SignalsExplorer({locale,observations,sparks}:{locale:Locale;observations:Record<string,Observation>;sparks:Record<string,Point[]>}){
 const [query,setQuery]=useState(''),[group,setGroup]=useState('All'),[sort,setSort]=useState('relevance');
 const groups=['All','Money','Credit','Real Economy','Inflation','Fiscal','Hard Assets','Bitcoin'];
 const filtered=useMemo(()=>{const q=query.trim().toLocaleLowerCase(locale);const rows=SERIES.filter(s=>(group==='All'||s.group===group)&&`${s.name[locale]} ${s.description[locale]} ${s.id} ${s.producer}`.toLocaleLowerCase(locale).includes(q));return sort==='date'?rows.sort((a,b)=>(observations[b.key]?.observationDate??'').localeCompare(observations[a.key]?.observationDate??'')):rows;},[query,group,sort,locale,observations]);
 const groupName=(g:string)=>locale==='en'?g:({All:'Todas',Money:'Dinero',Credit:'Crédito','Real Economy':'Economía real',Inflation:'Inflación',Fiscal:'Fiscalidad','Hard Assets':'Activos escasos',Bitcoin:'Bitcoin'}[g]??g);
 return <><div className="filter-bar"><label>{say(locale,'Buscar una señal','Find a signal')}<input type="search" placeholder={say(locale,'M2, crédito, inflación…','M2, credit, inflation…')} value={query} onChange={e=>setQuery(e.target.value)}/></label><label>{say(locale,'Ordenar','Sort')}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="relevance">{say(locale,'Relevancia','Relevance')}</option><option value="date">{say(locale,'Fecha de observación','Observation date')}</option></select></label></div><div className="chip-list" aria-label={say(locale,'Familias de señales','Signal families')}>{groups.map(g=><button className="chip" key={g} aria-pressed={group===g} onClick={()=>setGroup(g)}>{groupName(g)}</button>)}</div><p className="muted" role="status">{filtered.length} {say(locale,'señales encontradas','signals found')}</p><div className="signal-grid">{filtered.map(s=><SignalCard key={s.key} locale={locale} definition={s} observation={observations[s.key]} points={sparks[s.key]}/>)}</div>{!filtered.length&&<p className="notice">{say(locale,'No hay coincidencias. Prueba otro término o familia.','No matches. Try another term or family.')}</p>}</>;
}
