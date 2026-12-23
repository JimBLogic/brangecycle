'use client';
import {useState,useId} from 'react';
import {libraryItems,type LibraryTrack,type LibraryLevel} from '../content/library';
import {DepthPanel,Explain} from './reading-mode';
import {say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';

const tracks={austrian:['Economía austríaca','Austrian economics'],cypherpunk:['Cypherpunks','Cypherpunks'],bitcoin:['Bitcoin','Bitcoin'],evidence:['Evidencia y debate','Evidence & debate']} as const;
const levels={intro:['Introducción','Introduction'],intermediate:['Intermedio','Intermediate'],advanced:['Avanzado','Advanced']} as const;
const kinds:Record<string,readonly [string,string]>={paper:['Artículo académico','Academic paper'],archive:['Archivo','Archive'],documentation:['Documentación','Documentation'],book:['Libro','Book'],essay:['Ensayo','Essay']};
export const librarySearchKey=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const rank={intro:0,intermediate:1,advanced:2};
const startingPoints=[
 ['Carl Menger','¿Por qué algo acaba usándose como dinero?','Why does something come to be used as money?'],
 ['Eric Hughes','¿Qué significa elegir qué revelar?','What does it mean to choose what you reveal?'],
 ['Satoshi Nakamoto','¿Cómo enviar dinero sin un intermediario?','How can money be sent without an intermediary?'],
 ['Francis Bismans & Christelle Mougeot','¿Qué evidencia respalda o cuestiona la teoría del ciclo?','What evidence supports or challenges cycle theory?'],
] as const;
const authorShortcuts=['Mises','Hayek','Finney','Szabo','Lyn Alden','Ammous'] as const;

export function ReadingLibrary({locale:l}:{locale:Locale}){
 const [track,setTrack]=useState<LibraryTrack|'all'>('all'), [level,setLevel]=useState<LibraryLevel|'all'>('all'), [query,setQuery]=useState('');
 const i=l==='es'?0:1, j=1-i, id=useId();
 const words=librarySearchKey(query).trim().split(/\s+/).filter(Boolean);
 const visible=libraryItems.filter(item=>{
  if((track!=='all'&&item.track!==track)||(level!=='all'&&item.level!==level))return false;
  const haystack=librarySearchKey([item.author,item.title,item.titleEs,item.year,...tracks[item.track],...levels[item.level],...(kinds[item.kind]??[item.kind]),...item.value].filter(Boolean).join(' '));
  return words.every(word=>haystack.includes(word));
 }).sort((a,b)=>rank[a.level]-rank[b.level]);
 function apply(nextTrack:LibraryTrack|'all',nextQuery=''){setTrack(nextTrack);setLevel('all');setQuery(nextQuery);}
 function openTrack(nextTrack:LibraryTrack){
  apply(nextTrack);
  const target=document.getElementById('catalogo');
  if(target instanceof HTMLDetailsElement)target.open=true;
  const control=document.getElementById(id+'-q');
  // Move focus into the opened catalog without triggering a soft keyboard.
  const heading=document.getElementById(id+'-results');
  (heading??control)?.focus({preventScroll:true});
  target?.scrollIntoView({block:'start'});
 }
 return <section className="section reading-library" id="biblioteca">
  <h2>{say(l,'Ideas, autores y fuentes','Ideas, authors and sources')}</h2>
  <p>{say(l,'Empieza por una pregunta. Luego lee qué aporta cada obra, consulta su fuente y contrástala con otras explicaciones. Una lectura de BrangeCycle no equivale a la opinión del autor sobre los datos de hoy.','Start with a question. Then see what each work contributes, check its source and compare it with other explanations. BrangeCycle’s interpretation is not the author’s opinion on today’s data.')}</p>
  <div className="reading-starts">{startingPoints.map(([author,es,en])=>{
   const item=libraryItems.find(x=>x.author===author);
   if(!item)return null;
   return <article className="context-card" key={author}><span className="eyebrow">{tracks[item.track][i]}</span><h3>{say(l,es,en)}</h3><p>{author}</p><div className="reading-start-actions">
    <Explain locale={l} label={say(l,'Abrir ficha','Open reading note')} content={{title:(l==='es'?item.titleEs:undefined)??item.title,definition:item.value[j],limit:item.limit[j],sourceLabel:say(l,'Consultar la fuente','Check the source'),sourceHref:item.url}}/>
    <button className="explain-trigger" type="button" onClick={()=>openTrack(item.track)} aria-controls="catalogo" aria-label={say(l,`Ver lecturas de ${tracks[item.track][i]}`,`See readings on ${tracks[item.track][i]}`)}>{say(l,'Ver más lecturas','See more readings')}</button>
   </div></article>;
  })}</div>
  <DepthPanel id="catalogo" title={say(l,'Explorar toda la biblioteca','Explore the full library')} summary={say(l,`${libraryItems.length} obras. Busca por autor, título, tema o nivel.`,`${libraryItems.length} works. Search by author, title, topic or level.`)}>
   <div className="reading-library-filters" aria-label={say(l,'Filtros de lectura','Reading filters')}>
    <label htmlFor={id+'-q'}>{say(l,'Buscar en la biblioteca','Search the library')}<input id={id+'-q'} type="search" value={query} onChange={e=>setQuery(e.currentTarget.value)} placeholder={say(l,'Ej. Hayek, Finney, dinero','E.g. Hayek, Finney, money')}/></label>
    <label htmlFor={id+'-track'}>{say(l,'Tema','Topic')}<select id={id+'-track'} value={track} onChange={e=>setTrack(e.currentTarget.value as typeof track)}><option value="all">{say(l,'Todos los temas','All topics')}</option>{Object.entries(tracks).map(([k,n])=><option value={k} key={k}>{n[i]}</option>)}</select></label>
    <label htmlFor={id+'-level'}>{say(l,'Nivel','Level')}<select id={id+'-level'} value={level} onChange={e=>setLevel(e.currentTarget.value as typeof level)}><option value="all">{say(l,'Todos los niveles','All levels')}</option>{Object.entries(levels).map(([k,n])=><option value={k} key={k}>{n[i]}</option>)}</select></label>
   </div>
   <div className="reading-author-shortcuts" role="group" aria-label={say(l,'Buscar por autor','Search by author')}>
    {authorShortcuts.map(author=><button className="explain-trigger" key={author} type="button" aria-pressed={query===author&&track==='all'&&level==='all'} onClick={()=>apply('all',query===author&&track==='all'&&level==='all'?'':author)}>{author}</button>)}
   </div>
   <div className="reading-start-actions">
    <p id={id+'-results'} tabIndex={-1} role="status">{visible.length} {say(l,'obras encontradas','works found')}{!visible.length&&say(l,'. Prueba con otro término o cambia los filtros.','. Try another search or change the filters.')}</p>
    {(query!==''||track!=='all'||level!=='all')&&<button className="explain-trigger" type="button" onClick={()=>apply('all')}>{say(l,'Limpiar filtros','Clear filters')}</button>}
   </div>
   <ul className="reading-catalog">{visible.map(item=><li key={item.url}>
    <details><summary><strong>{(l==='es'?item.titleEs:undefined)??item.title}</strong><span>{item.author} · {tracks[item.track][i]} · {levels[item.level][i]}</span></summary>
    <p><small>{kinds[item.kind]?.[i]??item.kind} · {item.year==='Living'?say(l,'Actualización continua','Living'):item.year==='Open source'?say(l,'Código abierto','Open source'):item.year==='Series'?say(l,'Serie','Series'):item.year}</small></p>
    <p>{item.value[j]}</p><p><strong>{say(l,'Límite: ','Limit: ')}</strong>{item.limit[j]}</p><a href={item.url} target="_blank" rel="noopener noreferrer">{say(l,'Consultar la fuente','Check the source')}</a>
    </details>
   </li>)}</ul>
  </DepthPanel>
 </section>;
}
