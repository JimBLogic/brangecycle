import {ROUTES,link,semantic,LABELS} from './routes';
import {BY_SLUG,SERIES} from './economics/registry';
import type {Locale} from './economics/types';
export const PRIVATE_ORIGIN='https://brangecycle.jimblogic.chatgpt.site';
export type ReleasePolicy={mode:'private'|'public';publicOrigin:string|null;publicIndexingApproved:boolean;writeIsolationReviewed:boolean;legalReviewed:boolean;dataRightsReviewed:boolean;aiSearchApproved:boolean;modelTrainingApproved:boolean;googleExtendedApproved:boolean};
// A tracked, fail-closed release decision. Environment variables and user agents cannot activate it.
export const RELEASE_POLICY:Readonly<ReleasePolicy>=Object.freeze({mode:'private',publicOrigin:null,publicIndexingApproved:false,writeIsolationReviewed:false,legalReviewed:false,dataRightsReviewed:false,aiSearchApproved:false,modelTrainingApproved:false,googleExtendedApproved:false});
export type SeoPolicy={origin:string;index:boolean;aiSearch:boolean;modelTraining:boolean;googleExtended:boolean;reason:string};
function publicOrigin(value:string|null){
 if(!value)return null;
 try{const u=new URL(value),h=u.hostname.toLowerCase();
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||u.pathname!=='/')return null;
  if(!h.includes('.')||h.endsWith('.')||/^(?:\d{1,3}\.){3}\d{1,3}$/.test(h)||h.includes(':')||/(^|[.-])(localhost|local|test|invalid|staging|preview|dev)([.-]|$)/.test(h)||['.chatgpt.site','.workers.dev','.pages.dev','.vercel.app','.netlify.app','.internal'].some(s=>h.endsWith(s)))return null;
  return u.origin;
 }catch{return null;}
}
export function resolveSeoPolicy(requestOrigin:string,production:boolean,release:Readonly<ReleasePolicy>=RELEASE_POLICY):SeoPolicy{
 const origin=publicOrigin(release.publicOrigin);let request:string|null=null;try{const u=new URL(requestOrigin);if(u.href===u.origin+'/')request=u.origin;}catch{}
 const allowed=release.mode==='public'&&release.publicIndexingApproved&&release.writeIsolationReviewed&&release.legalReviewed&&release.dataRightsReviewed&&production&&!!origin&&request===origin;
 return allowed?{origin:origin!,index:true,aiSearch:release.aiSearchApproved,modelTraining:release.modelTrainingApproved,googleExtended:release.googleExtendedApproved,reason:'explicit-reviewed-public-release'}:{origin:PRIVATE_ORIGIN,index:false,aiSearch:false,modelTraining:false,googleExtended:false,reason:'private-or-unreviewed-release'};
}
export const canonicalPath=(locale:Locale,key:string,tail='')=>link(locale,key,tail).replace(/\/$/,'');
const publicKeys=new Set(['home','cycle','signals','bitcoin','briefs','learn','method','sources','about']);
export function indexableRoute(locale:Locale,key:string,tail=''){
 if(!publicKeys.has(key)||!ROUTES[key])return false;
 if(key==='signals'&&tail)return !!BY_SLUG[tail]?.download;
 if(key==='learn'&&tail)return ['austrian','bitcoin'].includes(tail);
 return !tail&&!!LABELS[key]?.[locale];
}
export function indexablePath(pathname:string){
 try{const parts=decodeURIComponent(pathname).split('/');if(parts[0]!==''||!['es','en'].includes(parts[1]))return false;const locale=parts[1] as Locale;const path=parts.slice(2);if(path.at(-1)==='')path.pop();const route=semantic(locale,path);return !!route&&indexableRoute(locale,route.key,route.tail)&&(pathname===canonicalPath(locale,route.key,route.tail)||pathname===canonicalPath(locale,route.key,route.tail)+'/');}catch{return false;}
}
export function robotsPolicy(policy:SeoPolicy){
 const blocked=['/','/api/','/mcp','/signin-with-chatgpt','/callback','/es/mi-radar','/en/my-radar','/es/estado-datos','/en/data-status','/es/privacidad','/en/privacy','/es/legal','/en/legal','/es/changelog','/en/changelog'];
 const allowed=['/es/','/en/','/images/','/prelaunch/','/_next/static/','/assets/','/sitemap.xml'];
 if(!policy.index)return {rules:[{userAgent:'*',disallow:'/'}]};
 return {rules:[{userAgent:'*',allow:allowed,disallow:blocked},{userAgent:'OAI-SearchBot',...(policy.aiSearch?{allow:allowed,disallow:blocked}:{disallow:'/'})},{userAgent:'GPTBot',...(policy.modelTraining?{allow:allowed,disallow:blocked}:{disallow:'/'})},{userAgent:'Google-Extended',...(policy.googleExtended?{allow:allowed,disallow:blocked}:{disallow:'/'})}],sitemap:policy.origin+'/sitemap.xml'};
}
const xml=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function sitemapXml(policy:SeoPolicy){
 const base='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
 if(!policy.index)return base+'</urlset>\n';
 const entries=[...publicKeys].map(key=>({key,tail:''})).concat([{key:'learn',tail:'austrian'},{key:'learn',tail:'bitcoin'}],SERIES.filter(s=>s.download).map(s=>({key:'signals',tail:s.slug})));
 return base+entries.flatMap(({key,tail})=>(['es','en'] as const).map(locale=>'<url><loc>'+xml(policy.origin+canonicalPath(locale,key,tail))+'</loc>'+(['es','en'] as const).map(l=>'<xhtml:link rel="alternate" hreflang="'+l+'" href="'+xml(policy.origin+canonicalPath(l,key,tail))+'"/>').join('')+'<xhtml:link rel="alternate" hreflang="x-default" href="'+xml(policy.origin+canonicalPath('es',key,tail))+'"/></url>')).join('')+'</urlset>\n';
}
export function serializeJsonLd(value:unknown){return JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');}
export function pageStructuredData(policy:SeoPolicy,locale:Locale,key:string,tail='',title=LABELS[key]?.[locale]??'BrangeCycle'){
 if(!policy.index||!indexableRoute(locale,key,tail))return null;
 const home=policy.origin+canonicalPath(locale,'home'),url=policy.origin+canonicalPath(locale,key,tail);
 return {'@context':'https://schema.org','@graph':[{'@type':'WebSite','@id':policy.origin+'/#website',url:policy.origin,name:'BrangeCycle',inLanguage:['es','en']},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'BrangeCycle',item:home},...(key==='home'?[]:[{'@type':'ListItem',position:2,name:title,item:url}])]}]};
}
