import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getStore} from '../../../lib/server';
import {serveEdition,applyChecks} from '../../../lib/economics/integrity';
import {BY_SLUG,ORIGIN} from '../../../lib/economics/registry';
import type {Locale,Edition,Quote,ChangeEvent} from '../../../lib/economics/types';
import {semantic,link,LABELS,say} from '../../../lib/routes';
import {Shell} from '../../../components/shell';
import {Overview,CyclePage,SignalsPage,BitcoinPage,BriefsPage,LearnPage,TrustPage,PageIntro} from '../../../components/pages';
import {Radar} from '../../../components/local-radar';
import type {LatestJob,JobHistoryRow,EditionHistoryRow} from '../../../lib/operations';
import type {ProviderCheck} from '../../../lib/economics/types';
export const dynamic='force-dynamic';
const requestClock=()=>Date.now();
type Params={locale:string;path?:string[]};
function selected(p:Params){if(!['es','en'].includes(p.locale))return null;const locale=p.locale as Locale,route=semantic(locale,p.path??[]);if(!route)return null;if(route.tail&&(route.key==='signals'?!BY_SLUG[route.tail]:route.key==='learn'?!['austrian','bitcoin'].includes(route.tail):true))return null;return {locale,...route};}
export async function generateMetadata({params}:{params:Promise<Params>}):Promise<Metadata>{const s=selected(await params);if(!s)return {title:'Not found',robots:{index:false}};const {locale:l,key,tail}=s;const other=l==='es'?'en':'es';const title=key==='signals'&&tail?BY_SLUG[tail].name[l]:LABELS[key][l];const canonical=ORIGIN+link(l,key,tail);const ogImage=ORIGIN+`/og-${l}-v3.png`;return {title,description:say(l,'Bitcoin y ciclos macroeconómicos desde una perspectiva austríaca. Datos, fechas y fuentes verificables.','Bitcoin & macro cycles through an Austrian lens. Verifiable observations, dates and sources.'),alternates:{canonical,languages:{es:ORIGIN+link('es',key,tail),en:ORIGIN+link('en',key,tail),'x-default':ORIGIN+link('es',key,tail)}},openGraph:{title:`${title} · BrangeCycle`,description:say(l,'Comprende el ciclo. Cuestiona el relato.','Understand the cycle. Question the narrative.'),url:canonical,locale:l==='es'?'es_ES':'en_GB',alternateLocale:other==='es'?'es_ES':'en_GB',images:[{url:ogImage,width:1200,height:630,alt:'BrangeCycle'}]},twitter:{card:'summary_large_image',title:`${title} · BrangeCycle`,images:[ogImage]},robots:{index:false,follow:false}};}
export default async function Page({params}:{params:Promise<Params>}){const s=selected(await params);if(!s)notFound();const {locale,key,tail}=s;let edition:Edition|null=null,quote:Quote|null=null,events:ChangeEvent[]=[],lastCheck:string|null=null,lastOutcome:string|null=null;let operations:{run:LatestJob|null;runs:JobHistoryRow[];editions:EditionHistoryRow[];checks:ProviderCheck[]}|undefined;try{const store=getStore();const [state,q,ev]=await Promise.all([store.readState(),store.quote(),store.listEvents(50)]);edition=applyChecks(serveEdition(state.edition,Date.now(),state.run?.last_verified_at??null),state.checks);quote=q;events=ev;lastCheck=state.run?.completed_at??null;if(key==='status'){const [runs,editions]=await Promise.all([store.recentRuns(8),store.recentEditions(8)]);operations={run:state.run,runs,editions,checks:state.checks};}}catch{/* Useful unavailable state; no ingestion on reads. */}
 const p={locale,edition,quote,events,lastCheck,page:key,tail,now:requestClock(),operations};let body;
 if(key==='home')body=<Overview {...p}/>;else if(key==='cycle')body=<CyclePage {...p}/>;else if(key==='signals')body=<SignalsPage {...p}/>;else if(key==='bitcoin')body=<BitcoinPage {...p}/>;else if(key==='briefs')body=<BriefsPage {...p}/>;else if(key==='learn')body=<LearnPage {...p}/>;else if(key==='radar')body=<><PageIntro locale={locale} art="radar" title={LABELS.radar[locale]} description={say(locale,'Tus preguntas, tus señales, tu referencia local.','Your questions, your signals, your local baseline.')}/><Radar locale={locale} edition={edition?{id:edition.id,committedAt:edition.committedAt,observations:edition.observations}:null}/></>;else body=<TrustPage {...p}/>;
 return <Shell locale={locale} active={key} tail={tail}>{body}</Shell>;}
