import {readDailyReading} from '../../../lib/daily-reading-store';
import Monitor,{type Data} from '../../../lib/macro-core/app/monitor';
import MacroAcademy from '../../../lib/macro-core/app/learn/learn-home';
import MacroCourse from '../../../lib/macro-core/app/learn/course';
import {readBitcoinReference} from '../../../lib/bitcoin-reference';
import {readPersistedEdition} from '../../../lib/macro-core/app/api/data/route';
import {readShared,sharedSnapshot,type SharedProvenance} from '../../../lib/shared-source';
import {IndexReading} from '../../../components/index-reading';
import {MacroBridge} from '../../../components/macro-bridge';
import {StatusStrip} from '../../../components/status';
import {ScopeGuide} from '../../../components/scope-guide';
import {SharedSourceNotice} from '../../../components/shared-source-notice';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getStore} from '../../../lib/server';
import {BY_SLUG,ORIGIN} from '../../../lib/economics/registry';
import type {Locale,Edition,ChangeEvent} from '../../../lib/economics/types';
import {semantic,link,LABELS,say} from '../../../lib/routes';
import {Shell} from '../../../components/shell';
import {Overview,CyclePage,SignalsPage,BitcoinPage,BriefsPage,LearnPage,TrustPage,PageIntro} from '../../../components/pages';
import {publicHistoricalEdition,publicEdition,publicEvents,publicMacro} from '../../../lib/public-release';
import {ReferencePrice} from '../../../components/bitcoin-reference';
import {BetaEntryNotice} from '../../../components/beta-entry-notice';
import {ARCHIVE_PAGE_SIZE} from '../../../lib/archive-page';
import {PredictiveValidation} from '../../../components/predictive-validation';
import {FeatureHelp,PublicDataGuide} from '../../../components/feature-help';
import {FreshnessStatus} from '../../../components/freshness-status';
import {SeriesAvailability} from '../../../components/series-availability';
import {readPublicFreshness} from '../../../lib/public-freshness';
import {readPublicReliability} from '../../../lib/public-reliability';
import {parseReadingComparison,resolveReadingComparison} from '../../../lib/reading-comparison-location';
import {editionDay,cutoff} from '../../../lib/compare-day';
import {dailyReading} from '../../../lib/daily-reading';
import {ReliabilityCalendar} from '../../../components/reliability-calendar';

import {Radar} from '../../../components/local-radar';
import {HistoricalLab} from '../../../components/historical-lab';
import {normalizeHistoricalSelection} from '../../../lib/historical-lab-selection';
import type {HistoricalLabReport} from '../../../lib/historical-lab';
export const dynamic='force-dynamic';
const requestClock=()=>Date.now();
type Params={locale:string;path?:string[]};
function selected(p:Params){if(!['es','en'].includes(p.locale))return null;const locale=p.locale as Locale,route=semantic(locale,p.path??[]);if(!route)return null;if(route.tail&&(route.key==='signals'?!BY_SLUG[route.tail]:route.key==='learn'?!['austrian','bitcoin','macro','macro-bitcoin','macro-austrian'].includes(route.tail):true))return null;return {locale,...route};}
export async function generateMetadata({params}:{params:Promise<Params>}):Promise<Metadata>{const s=selected(await params);if(!s)return {title:'Not found',robots:{index:false}};const {locale:l,key,tail}=s;const other=l==='es'?'en':'es';const title=key==='signals'&&tail?BY_SLUG[tail].name[l]:LABELS[key][l];const canonical=ORIGIN+link(l,key,tail);const ogImage=ORIGIN+`/og-${l}-v4.png`;return {title,description:say(l,'Bitcoin y ciclos macroeconómicos desde una perspectiva austríaca. Datos, fechas y fuentes verificables.','Bitcoin & macro cycles through an Austrian lens. Verifiable observations, dates and sources.'),alternates:{canonical,languages:{es:ORIGIN+link('es',key,tail),en:ORIGIN+link('en',key,tail),'x-default':ORIGIN+link('es',key,tail)}},openGraph:{title:`${title} · BrangeCycle`,description:say(l,'Comprende el ciclo. Cuestiona el relato.','Understand the cycle. Question the narrative.'),url:canonical,locale:l==='es'?'es_ES':'en_GB',alternateLocale:other==='es'?'es_ES':'en_GB',images:[{url:ogImage,width:1200,height:630,alt:'BrangeCycle'}]},twitter:{card:'summary_large_image',title:`${title} · BrangeCycle`,images:[ogImage]},robots:{index:false,follow:false}};}
export default async function Page({params,searchParams}:{params:Promise<Params>;searchParams?:Promise<Record<string,string|string[]|undefined>>}){const s=selected(await params);if(!s)notFound();const {locale,key,tail}=s;
 if(key==='history'){
  const {default:raw}=await import('../../../lib/historical-lab-report.json');
  const report=raw as HistoricalLabReport;const query=new URLSearchParams();const supplied=await searchParams;
  for(const field of ['period','month','compare']){const value=supplied?.[field];if(typeof value==='string')query.set(field,value);}
  return <Shell locale={locale} active={key}><HistoricalLab locale={locale} report={report} initial={normalizeHistoricalSelection(query,report)}/></Shell>;
 }
 if(key==='legal')return <Shell locale={locale} active={key}><ScopeGuide locale={locale}/></Shell>;
 if(key==='learn'&&tail.startsWith('macro')){
  return <Shell locale={locale} active={key} tail={tail}><div className="brange-macro">{tail==='macro'?<MacroAcademy initialLang={locale}/>:<MacroCourse initialLang={locale} track={tail==='macro-bitcoin'?'bitcoin':'austrian'}/>}</div></Shell>;
 }
 let shared:SharedProvenance|null=null;let edition:Edition|null=null,historical:Edition|null=null,events:ChangeEvent[]=[],lastCheck:string|null=null,lastOutcome:string|null=null;try{const store=getStore();const view=await readShared(store);shared=view.provenance;edition=view.provenance.mode==='BRANGE_NATIVE'?publicEdition(view.edition,view.lastCheck):null;lastCheck=view.lastCheck;lastOutcome=view.lastOutcome;
 if((key==='home'||key==='cycle'||key==='macro')&&edition?.status==='WITHHELD'){
  try{historical=publicHistoricalEdition(await store.edition(edition.id)??await sharedSnapshot(store,edition.id));}catch{/* Archive is optional and is never substituted for the live reading. */}
 }}catch{/* Useful unavailable state; no ingestion on reads. */}
 // The legacy editorial archive is independent of native macro readback.
 let archiveFailed=false;
 if(key==='briefs'){
  try{events=publicEvents(await getStore().listEvents(ARCHIVE_PAGE_SIZE+1,0,null,null,{publicOnly:true}));}
  catch{archiveFailed=true;}
 }
 const check=key==='home'||key==='macro'||key==='cycle'||key==='status'?await readPublicFreshness():null;
 if(key==='macro'){
  const local=await readPersistedEdition(new Request('https://brange.local/api/macro/data'));
  const initialData=local?.ok?publicMacro(await local.json() as Data) as unknown as Data:null;
   const catalog=<SeriesAvailability locale={locale} macro={initialData} edition={edition?.committedAt===initialData?.requestedAt?edition:null}/>;
  const reference=<ReferencePrice locale={locale} quote={await readBitcoinReference()}/>;
  return <Shell locale={locale} active={key}><PublicBeta locale={locale}/>{initialData?
   <Monitor locale={locale} initialData={initialData} seriesCatalog={catalog} bitcoinReference={reference} freshnessStatus={check&&<FreshnessStatus locale={locale} check={check} editionAt={initialData.requestedAt} compact/>} indexReading={<IndexReading locale={locale} edition={shared?.mode==='BRANGE_NATIVE'?edition:null} historical={shared?.mode==='BRANGE_NATIVE'?historical:null}/>}/>:
   <>{check&&<FreshnessStatus locale={locale} check={check}/>}<MacroBridge locale={locale} edition={edition} historical={historical} mode={!edition?'empty':shared?.mode==='ABCM_SHARED'&&edition.status!=='WITHHELD'?'shared':'archive'}/>{reference}{catalog}</>}
  </Shell>;
 }
 const p={locale,edition,historical,quote:null,events,lastCheck,lastOutcome,page:key,tail,now:requestClock()};let body;
 if(key==='status')body=<><section className="reading"><h1>{LABELS.status[locale]}</h1>{check&&<FreshnessStatus locale={locale} check={check} editionAt={edition?.committedAt}/>}<p>{edition?say(locale,'Edición propia disponible.','Native edition available.'):say(locale,'No hay una edición propia verificable.','No verified native edition is available.')}</p><p><a href="/api/health">{say(locale,'Estado público de la API','Public API status')}</a></p></section><StatusStrip locale={locale} edition={edition}/><ReliabilityCalendar locale={locale} data={await readPublicReliability()}/><SeriesAvailability locale={locale} edition={edition}/><PublicDataGuide locale={locale}/></>;else if(key==='home'){
 const query=new URLSearchParams();
 const supplied=await searchParams;
 for(const field of ['compare','date']){const values=supplied?.[field];for(const v of typeof values==='string'?[values]:values??[])query.append(field,v);}
 const comparison=resolveReadingComparison(parseReadingComparison(query),edition?.committedAt?editionDay(edition.committedAt):'');
 const reading=await readDailyReading(edition,p.now,comparison.date?cutoff(comparison.date):undefined).catch(()=>dailyReading(null,null,p.now));
 body=<Overview {...p} comparison={comparison} reading={reading} afterHero={<><BetaEntryNotice locale={locale}/>{check&&<FreshnessStatus locale={locale} check={check} editionAt={edition?.committedAt}/>}</>} belowReading={<><SharedSourceNotice locale={locale} data={shared}/><FeatureHelp locale={locale} page={key}/></>}/>;}else if(key==='cycle')body=<CyclePage {...p} freshnessStatus={check&&<FreshnessStatus locale={locale} check={check} editionAt={edition?.committedAt}/>}/>;else if(key==='signals')body=<SignalsPage {...p}/>;else if(key==='bitcoin')body=<BitcoinPage {...p} reference={await readBitcoinReference()}/>;else if(key==='briefs')body=archiveFailed?<section className="reading" id="changes"><h1>{LABELS.briefs[locale]}</h1><p role="status">{say(locale,'El archivo editorial anterior no está disponible en este momento.','The legacy editorial archive is currently unavailable.')}</p><a href={link(locale,'briefs')}>{say(locale,'Reintentar','Retry')}</a></section>:<BriefsPage {...p}/>;else if(key==='learn')body=<LearnPage {...p}/>;else if(key==='radar')body=<><PageIntro locale={locale} art="scene-radar" title={LABELS.radar[locale]} description={say(locale,'Tus preguntas, tus señales, tu referencia local.','Your questions, your signals, your local baseline.')}/><Radar locale={locale} edition={edition?{id:edition.id,committedAt:edition.committedAt,observations:edition.observations}:null}/></>;else body=<><TrustPage {...p}/>{key==='method'&&<PredictiveValidation locale={locale}/>}</>;
 return <Shell locale={locale} active={key} tail={tail}>{['cycle','signals','bitcoin'].includes(key)&&<PublicBeta locale={locale}/>} {key!=='home'&&<><SharedSourceNotice locale={locale} data={shared}/><FeatureHelp locale={locale} page={key}/></>}{body}</Shell>;}

function PublicBeta({locale:l}:{locale:Locale}){const disclosure=say(l,'El índice público usa solo las series habilitadas. Conserva los pesos y el mínimo de cobertura del 70 %. S&P 500, VIX, Baa y el histórico BTC quedan fuera. La referencia de CoinLore se muestra aparte. Estudio educativo, no asesoramiento financiero.','The public score uses only enabled series, keeping the weights and 70% coverage floor. S&P 500, VIX, Baa and historical BTC prices are excluded. The CoinLore reference is separate. Educational research, not financial advice.');
 return <aside className="reading notice"><strong>{say(l,'Beta pública','Public beta')}</strong><p>{disclosure}</p></aside>;}
