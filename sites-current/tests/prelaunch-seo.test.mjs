import test from 'node:test';
import assert from 'node:assert/strict';
import {RELEASE_POLICY,PRIVATE_ORIGIN,resolveSeoPolicy,robotsPolicy,sitemapXml,indexablePath,pageStructuredData,serializeJsonLd} from '../lib/seo-policy.ts';
import {pageMetadata} from '../lib/seo-metadata.ts';
import {SERIES} from '../lib/economics/registry.ts';
const approved={mode:'public',publicOrigin:'https://brangecycle.example.org',publicIndexingApproved:true,writeIsolationReviewed:true,legalReviewed:true,dataRightsReviewed:true,aiSearchApproved:true,modelTrainingApproved:false,googleExtendedApproved:false};
const publicPolicy=()=>resolveSeoPolicy(approved.publicOrigin,true,approved);
test('tracked release remains private on every host without changing approval source',()=>{
 assert.ok(Object.isFrozen(RELEASE_POLICY));assert.equal(RELEASE_POLICY.mode,'private');
 for(const origin of [PRIVATE_ORIGIN,approved.publicOrigin,'http://127.0.0.1:8787','https://attacker.example.org']){const p=resolveSeoPolicy(origin,true);assert.equal(p.index,false);assert.equal(p.origin,PRIVATE_ORIGIN);assert.equal(p.aiSearch,false);assert.equal(p.modelTraining,false);}
});
test('every release/review gate and exact production origin is required',()=>{
 assert.equal(publicPolicy().index,true);
 for(const key of ['publicIndexingApproved','writeIsolationReviewed','legalReviewed','dataRightsReviewed'])assert.equal(resolveSeoPolicy(approved.publicOrigin,true,{...approved,[key]:false}).index,false,key);
 assert.equal(resolveSeoPolicy(approved.publicOrigin,false,approved).index,false);assert.equal(resolveSeoPolicy('https://other.example.org',true,approved).index,false);
 assert.equal(resolveSeoPolicy(approved.publicOrigin,true,{...approved,mode:'private'}).index,false);
});
test('private, preview, malformed and untrusted origins fail closed',()=>{
 for(const origin of [PRIVATE_ORIGIN,'http://brangecycle.example.org','https://user:pass@brangecycle.example.org','https://brangecycle.example.org:8443','https://brangecycle.example.org/path','https://brangecycle.example.org/?q=1','https://preview.example.org','https://demo.pages.dev','https://demo.workers.dev','https://127.0.0.1','https://[::1]','https://localhost','https://host.internal','not-a-url']){
  assert.equal(resolveSeoPolicy(origin,true,{...approved,publicOrigin:origin}).index,false,origin);
 }
});
test('private robots and sitemap expose no public crawl URLs',()=>{
 const p=resolveSeoPolicy(PRIVATE_ORIGIN,true);assert.deepEqual(robotsPolicy(p),{rules:[{userAgent:'*',disallow:'/'}]});
 const xml=sitemapXml(p);assert.ok(xml.includes('<urlset'));assert.ok(!xml.includes('<url>'));assert.ok(!xml.includes('<lastmod>'));
});
test('AI search and model-training permissions are independent and default closed',()=>{
 const rules=robotsPolicy(publicPolicy()).rules;
 assert.ok(rules.find(r=>r.userAgent==='OAI-SearchBot').allow);
 assert.equal(rules.find(r=>r.userAgent==='GPTBot').disallow,'/');
 const opposite=resolveSeoPolicy(approved.publicOrigin,true,{...approved,aiSearchApproved:false,modelTrainingApproved:true}),other=robotsPolicy(opposite).rules;
 assert.equal(other.find(r=>r.userAgent==='OAI-SearchBot').disallow,'/');assert.ok(other.find(r=>r.userAgent==='GPTBot').allow);
});
test('ES and EN metadata are self-canonical and reciprocally localized',()=>{
 const p=publicPolicy(),es=pageMetadata(p,'es','cycle'),en=pageMetadata(p,'en','cycle');
 assert.equal(es.alternates.canonical,p.origin+'/es/ciclo');assert.equal(en.alternates.canonical,p.origin+'/en/cycle');
 assert.deepEqual(es.alternates.languages,en.alternates.languages);assert.equal(es.alternates.languages['x-default'],p.origin+'/es/ciclo');
 assert.notEqual(es.description,en.description);assert.equal(es.openGraph.images[0].width,1200);assert.equal(es.openGraph.images[0].height,630);
 assert.equal(pageMetadata(p,'en','cycle','',true).robots.index,false);
 assert.equal(pageMetadata(resolveSeoPolicy(PRIVATE_ORIGIN,true),'en','home').robots.index,false);
});
test('future sitemap is curated, bilingual, duplicate-free and has no invented freshness',()=>{
 const xml=sitemapXml(publicPolicy()),locations=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.ok(locations.length>10);assert.equal(locations.length,new Set(locations).size);
 for(const url of locations){assert.ok(url.startsWith(approved.publicOrigin));assert.ok(!/\?|\/api\/|\/mcp|mi-radar|my-radar|data-status|estado-datos|\/legal|\/privacy|\/privacidad/.test(url));}
 assert.ok(!xml.includes('<lastmod>'));assert.ok(xml.includes('hreflang="x-default"'));
 for(const s of SERIES.filter(s=>!s.download))assert.ok(!locations.some(url=>url.endsWith('/'+s.slug)));
});
test('only reviewed public content routes can become indexable',()=>{
 for(const path of ['/api/data','/mcp','/en/my-radar','/es/estado-datos','/en/privacy','/en/legal','/fr/','/en/signals/unknown','/en/cycle/extra'])assert.equal(indexablePath(path),false,path);
 for(const path of ['/es/','/en/cycle','/es/aprender/austrian'])assert.equal(indexablePath(path),true,path);
});
test('structured data is truthful, private by default and safely serialized',()=>{
 assert.equal(pageStructuredData(resolveSeoPolicy(PRIVATE_ORIGIN,true),'en','home'),null);
 const graph=pageStructuredData(publicPolicy(),'en','cycle');assert.deepEqual(graph['@graph'].map(n=>n['@type']),['WebSite','BreadcrumbList']);
 assert.ok(!JSON.stringify(graph).includes('Organization'));assert.ok(!JSON.stringify(graph).includes('Dataset'));assert.ok(!JSON.stringify(graph).includes('license'));
 const text=serializeJsonLd({name:'</script><script>alert(1)</script>'});assert.ok(!text.includes('<'));assert.equal(JSON.parse(text).name,'</script><script>alert(1)</script>');
});

test('Google-Extended grounding and training require a separate deliberate product decision',()=>{const p=resolveSeoPolicy(approved.publicOrigin,true,{...approved,modelTrainingApproved:true});assert.equal(robotsPolicy(p).rules.find(r=>r.userAgent==='Google-Extended').disallow,'/');const separate=resolveSeoPolicy(approved.publicOrigin,true,{...approved,googleExtendedApproved:true});assert.ok(robotsPolicy(separate).rules.find(r=>r.userAgent==='Google-Extended').allow);assert.equal(robotsPolicy(separate).rules.find(r=>r.userAgent==='GPTBot').disallow,'/');});

test('home canonical and language alternates match the actual slash-free redirect target',()=>{const p=publicPolicy();for(const locale of ['es','en']){const m=pageMetadata(p,locale,'home');assert.equal(m.alternates.canonical,p.origin+'/'+locale);assert.equal(m.alternates.languages[locale],m.alternates.canonical);assert.equal(indexablePath('/'+locale),true);assert.equal(indexablePath('/'+locale+'/'),true);}assert.ok(sitemapXml(p).includes('<loc>'+p.origin+'/es</loc>'));});

test('future crawl rules match actual locale roots and still exclude utility/write paths',()=>{
 const rule=robotsPolicy(publicPolicy()).rules.find(r=>r.userAgent==='*');
 const length=(patterns,path)=>Math.max(-1,...(typeof patterns==='string'?[patterns]:patterns??[]).filter(p=>path.startsWith(p)).map(p=>p.length));
 const allowed=path=>length(rule.allow,path)>=length(rule.disallow,path);
 for(const path of ['/es','/en','/es/ciclo','/en/cycle'])assert.equal(allowed(path),true,path);
 for(const path of ['/api/data','/mcp','/es/privacidad','/en/privacy','/en/my-radar','/es/estado-datos'])assert.equal(allowed(path),false,path);
});
