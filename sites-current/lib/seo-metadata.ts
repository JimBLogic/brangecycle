import type {Metadata} from 'next';
import type {Locale} from './economics/types';
import {BY_SLUG} from './economics/registry';
import {LABELS} from './routes';
import {canonicalPath,indexableRoute,type SeoPolicy} from './seo-policy';
const descriptions:Record<string,[string,string]>={
 home:['Señales económicas y Bitcoin con fechas originales, fuentes y límites explícitos.','Economic signals and Bitcoin with original dates, sources and explicit limitations.'],
 cycle:['Componentes, pesos y metodología del índice experimental BrangeCycle.','Components, weights and methodology of the experimental BrangeCycle score.'],
 signals:['Explora series, unidades, frecuencias y procedencia de las observaciones guardadas.','Explore series, units, frequencies and provenance of stored observations.'],
 bitcoin:['Bitcoin y ciclos monetarios: cotización guardada, fuentes y material educativo.','Bitcoin and monetary cycles: stored quote, sources and educational material.'],
 briefs:['Ediciones y cambios económicos registrados, con su evidencia y fecha.','Recorded editions and economic changes, with their evidence and dates.'],
 learn:['Dos itinerarios educativos para estudiar economía austríaca y Bitcoin.','Two educational tracks for studying Austrian economics and Bitcoin.'],
 method:['Fórmulas, límites e incertidumbre de la metodología BrangeCycle.','Formulas, limits and uncertainty of the BrangeCycle methodology.'],
 sources:['Productores, proveedores, unidades y permisos de las series configuradas.','Producers, providers, units and permissions of configured series.'],
 about:['Propósito, autoría y límites del proyecto independiente BrangeCycle.','Purpose, authorship and limits of the independent BrangeCycle project.'],
 privacy:['Preferencias locales, almacenamiento y controles de privacidad de esta candidata privada.','Local preferences, storage and privacy controls for this private candidate.'],
 legal:['Alcance educativo, atribución y cuestiones legales pendientes de revisión.','Educational scope, attribution and legal matters pending review.'],
 status:['Estado guardado de comprobaciones, fuentes, ediciones y ejecuciones.','Stored status of checks, sources, editions and attempts.'],
 radar:['Tu selección local de señales y edición de referencia.','Your local signal selection and baseline edition.'],
 changelog:['Historial documentado de cambios de BrangeCycle.','Documented BrangeCycle change history.']
};
export function pageMetadata(policy:SeoPolicy,locale:Locale,key:string,tail='',hasQuery=false):Metadata{
 const slot=locale==='es'?0:1,title=key==='signals'&&tail?BY_SLUG[tail]?.name[locale]:key==='learn'&&tail?(tail==='bitcoin'?'Bitcoin':locale==='es'?'Economía austríaca':'Austrian economics'):LABELS[key]?.[locale]??'BrangeCycle';
 const description=key==='signals'&&tail?(locale==='es'?'Fechas originales, unidades y fuentes de ':'Original dates, units and sources for ')+title+'.':descriptions[key]?.[slot]??descriptions.home[slot];
 const canonical=policy.origin+canonicalPath(locale,key,tail),image=policy.origin+'/prelaunch/og-'+locale+'-dark.png',index=policy.index&&indexableRoute(locale,key,tail)&&!hasQuery;
 return {title,description,alternates:{canonical,languages:{es:policy.origin+canonicalPath('es',key,tail),en:policy.origin+canonicalPath('en',key,tail),'x-default':policy.origin+canonicalPath('es',key,tail)}},openGraph:{type:'website',siteName:'BrangeCycle',title:title+' · BrangeCycle',description,url:canonical,locale:locale==='es'?'es_ES':'en_GB',alternateLocale:locale==='es'?'en_GB':'es_ES',images:[{url:image,width:1200,height:630,alt:locale==='es'?'BrangeCycle · Comprende el ciclo. Cuestiona el relato.':'BrangeCycle · Understand the cycle. Question the narrative.'}]},twitter:{card:'summary_large_image',title:title+' · BrangeCycle',description,images:[image]},robots:{index,follow:index}};
}
