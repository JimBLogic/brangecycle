import type {CSSProperties} from 'react';
import {link,say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';

const artwork = {
 emblem:{aspect:'1 / 1'},
 'macro-banner':{aspect:'5 / 2'},
 'bitcoin-thumb':{aspect:'1 / 1'},
 'library-thumb':{aspect:'1 / 1'},
} as const;
type Artwork=keyof typeof artwork;

/** Decorative scenes ship as separate local assets; the existing theme selects
 * the complete composition before paint. Neither version carries page copy. */
export function StudioArt({name,className=''}:{name:Artwork;className?:string}){
 return <span aria-hidden="true" className={`studio-art ${className}`} data-studio-art={name} style={{
  aspectRatio:artwork[name].aspect,
  '--studio-dark':`url(/brand-studio/${name}-dark.svg)`,
  '--studio-light':`url(/brand-studio/${name}-light.svg)`,
 } as CSSProperties}/>;
}
export function StudioReaderPaths({locale:l}:{locale:Locale}){
 return <section className="studio-paths section" aria-labelledby="studio-paths-title">
  <header className="studio-heading"><StudioArt name="emblem" className="studio-emblem"/><div><h2 id="studio-paths-title">{say(l,'Del dato a la idea','From observation to idea')}</h2><p>{say(l,'Dos formas de seguir tirando del hilo.','Two ways to follow the evidence.')}</p></div></header>
  <div className="studio-cards">
   <a className="studio-card" href={link(l,'bitcoin')}><StudioArt name="bitcoin-thumb"/><span><strong>{say(l,'Bitcoin en contexto','Bitcoin in context')}</strong><small>{say(l,'Precio, oro y qué mueve cada comparación.','Price, gold and what goes into each comparison.')}</small></span></a>
   <a className="studio-card" href={link(l,'learn')+'#biblioteca'}><StudioArt name="library-thumb"/><span><strong>{say(l,'Autores e ideas','Authors and ideas')}</strong><small>{say(l,'Economía austríaca, cypherpunks y las fuentes originales.','Austrian economics, cypherpunks and the original sources.')}</small></span></a>
  </div>
 </section>;
}
export function StudioMacroBanner({locale:l}:{locale:Locale}){
 return <aside className="studio-banner" aria-labelledby="studio-banner-title">
  <StudioArt name="macro-banner"/>
  <div className="studio-banner-copy"><h2 id="studio-banner-title">{say(l,'De la señal a la evidencia','From signals to evidence')}</h2><p>{say(l,'El mismo dato puede admitir varias lecturas. Compara los hechos antes de quedarte con una explicación.','The same data can support different readings. Compare the facts before settling on an explanation.')}</p></div>
 </aside>;
}
