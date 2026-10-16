import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {headers} from 'next/headers';
import {resolveSeoPolicy,pageStructuredData,serializeJsonLd} from '../../../lib/seo-policy';
import {pageMetadata} from '../../../lib/seo-metadata';
import {getStore} from '../../../lib/server';
import {serveCurrent} from '../../../lib/economics/integrity';
import {BY_SLUG} from '../../../lib/economics/registry';
import type {Locale,Edition,Quote,ChangeEvent} from '../../../lib/economics/types';
import {semantic,LABELS,say} from '../../../lib/routes';
import {Shell} from '../../../components/shell';
import {Overview,CyclePage,SignalsPage,BitcoinPage,BriefsPage,LearnPage,TrustPage,PageIntro} from '../../../components/pages';
import {DataStatus} from '../../../components/data-status';
import {FeatureHelp} from '../../../components/feature-help';
import {getOperations,type Operations} from '../../../lib/operations';
import {Radar} from '../../../components/local-radar';
export const dynamic='force-dynamic';
const requestClock=()=>Date.now();
type Params={locale:string;path?:string[]};
function selected(p:Params){if(!['es','en'].includes(p.locale))return null;const locale=p.locale as Locale,route=semantic(locale,p.path??[]);if(!route)return null;if(route.tail&&(route.key==='signals'?!BY_SLUG[route.tail]:route.key==='learn'?!['austrian','bitcoin'].includes(route.tail):true))return null;return {locale,...route};}
export async function generateMetadata({params,searchParams}:{params:Promise<Params>;searchParams?:Promise<Record<string,string|string[]|undefined>>}):Promise<Metadata>{const s=selected(await params);if(!s)return {title:'Not found',robots:{index:false,follow:false}};const h=await headers(),policy=resolveSeoPolicy(h.get('x-brangecycle-origin')??'',process.env.NODE_ENV==='production');return pageMetadata(policy,s.locale,s.key,s.tail,Object.keys(await searchParams??{}).length>0);}
export default async function Page({params,searchParams}:{params:Promise<Params>;searchParams?:Promise<Record<string,string|string[]|undefined>>}){const s=selected(await params);if(!s)notFound();const {locale,key,tail}=s;const query=await searchParams??{};let operations:Operations|null=null;let edition:Edition|null=null,quote:Quote|null=null,events:ChangeEvent[]=[],lastCheck:string|null=null,lastOutcome:string|null=null;try{const store=getStore();if(key==='status'){operations=await getOperations(store,Math.min(10000,Math.max(0,Number(query.offset)||0)));}else{const [state,q,ev]=await Promise.all([store.readState(),store.quote(),store.listEvents(50)]);edition=serveCurrent(state.edition,state.checks,state.run);quote=q;events=ev;lastCheck=state.run?.completed_at??null;lastOutcome=state.run?.status??null;}}catch{/* Useful unavailable state; no ingestion on reads. */}
 const p={locale,edition,quote,events,lastCheck,lastOutcome,page:key,tail,now:requestClock()};let body;
 if(key==='status')body=<DataStatus locale={locale} data={operations} query={typeof query.q==='string'?query.q.slice(0,100):''} filter={typeof query.state==='string'?query.state:''} view={typeof query.view==='string'?query.view:'checks'}/>;else if(key==='home')body=<Overview {...p}/>;else if(key==='cycle')body=<CyclePage {...p}/>;else if(key==='signals')body=<SignalsPage {...p}/>;else if(key==='bitcoin')body=<BitcoinPage {...p}/>;else if(key==='briefs')body=<BriefsPage {...p}/>;else if(key==='learn')body=<LearnPage {...p}/>;else if(key==='radar')body=<><PageIntro locale={locale} art="radar-glyph" title={LABELS.radar[locale]} description={say(locale,'Tus preguntas, tus señales, tu referencia local.','Your questions, your signals, your local baseline.')}/><Radar locale={locale} edition={edition?{id:edition.id,committedAt:edition.committedAt,observations:edition.observations}:null}/></>;else body=<TrustPage {...p}/>;
 const h=await headers(),policy=resolveSeoPolicy(h.get('x-brangecycle-origin')??'',process.env.NODE_ENV==='production'),structured=Object.keys(query).length?null:pageStructuredData(policy,locale,key,tail,key==='signals'&&tail?BY_SLUG[tail].name[locale]:LABELS[key][locale]);
 return <Shell locale={locale} active={key} tail={tail}>{structured&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(structured)}}/>}<FeatureHelp locale={locale} page={key}/>{body}</Shell>;}
