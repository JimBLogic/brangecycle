'use client';
import {useState,useMemo} from 'react';
import {searchSignals,SIGNAL_GROUPS} from '../lib/signal-search';
import type {Locale,Observation,Point} from '../lib/economics/types';
import {say} from '../lib/routes';
import {SignalCard} from './signal-card';
export function SignalsExplorer({locale,observations,sparks}:{locale:Locale;observations:Record<string,Observation>;sparks:Record<string,Point[]>}){
 const [query,setQuery]=useState(''),[group,setGroup]=useState('All'),[sort,setSort]=useState('relevance');
 const groups=['All','Money','Credit','Real Economy','Inflation','Fiscal','Hard Assets','Bitcoin'];
 const filtered=useMemo(()=>{const rows=searchSignals(query,group);return sort==='date'?rows.sort((a,b)=>(observations[b.key]?.observationDate??'').localeCompare(observations[a.key]?.observationDate??'')):rows;},[query,group,sort,observations]);
 const groupName=(g:string)=>SIGNAL_GROUPS[g]?.[locale==='es'?0:1]??g;
 const suggestions=locale==='es'?['M2','Crédito','Inflación','Oro','BTC']:['M2','Credit','Inflation','Gold','BTC'];
 const reset=()=>{setQuery('');setGroup('All');};
 return <><div className="filter-bar"><label>{say(locale,'Buscar una señal','Find a signal')}<input type="search" placeholder={say(locale,'M2, crédito, inflación…','M2, credit, inflation…')} value={query} onChange={e=>{setQuery(e.target.value);setGroup('All');}}/></label><label>{say(locale,'Ordenar','Sort')}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="relevance">{say(locale,'Orden del catálogo','Catalog order')}</option><option value="date">{say(locale,'Fecha de observación','Observation date')}</option></select></label></div><div className="search-suggestions"><span>{say(locale,'Prueba:','Try:')}</span>{suggestions.map(term=><button key={term} className="chip" onClick={()=>{setQuery(term);setGroup('All');}}>{term}</button>)}</div><div className="chip-list" aria-label={say(locale,'Familias de señales','Signal families')}>{groups.map(g=><button className="chip" key={g} aria-pressed={group===g} onClick={()=>setGroup(g)}>{groupName(g)}</button>)}</div><div className="search-result-heading"><p className="muted" role="status">{filtered.length} {say(locale,'señales encontradas','signals found')}{group!=='All'?` · ${groupName(group)}`:''}{query?` · “${query}”`:''}</p>{(query||group!=='All')&&<button className="chip" onClick={reset}>{say(locale,'Limpiar filtros','Clear filters')}</button>}</div><div className="signal-grid">{filtered.map(s=><SignalCard key={s.key} locale={locale} definition={s} observation={observations[s.key]} points={sparks[s.key]}/>)}</div>{!filtered.length&&<p className="notice">{say(locale,'No hay coincidencias con estos filtros. Borra el filtro de familia o prueba una sugerencia.','No matches with these filters. Clear the family filter or try a suggestion.')}</p>}</>;
}
