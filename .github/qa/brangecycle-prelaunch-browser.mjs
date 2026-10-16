// Private, isolated browser QA for GitHub Actions. Never visits hosted Sites or providers.
// A fresh local Miniflare/D1 preview may have NO published economic edition: chart data
// integrity and hosted-source parity must be assessed separately, not inferred from screenshots.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const temp=process.env.RUNNER_TEMP;
assert.ok(temp,'This script is intended for an isolated GitHub Actions runner');
const playwrightPath=path.join(temp,'brangecycle-playwright','node_modules','playwright','index.mjs');
const {chromium,firefox,webkit}=await import(pathToFileURL(playwrightPath).href);
const base='http://127.0.0.1:8787';
const directory=path.join(process.cwd(),'visual-qa-results');
await mkdir(directory,{recursive:true});
const findings=[],cases=[],networkEvidence=[],lab=[];
const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const cleanUrl=value=>{const u=new URL(value);return u.origin+u.pathname;};
const candidates={
 es:['/es/','/es/ciclo','/es/senales','/es/estado-datos','/es/sobre','/es/mi-radar','/es/aprender'],
 en:['/en/','/en/cycle','/en/signals','/en/data-status','/en/about','/en/my-radar','/en/learn']
};
const sizes=[375,768,1280,1440];
let screenshots=0;
function failure(scope,error){
 const message=(error?.stack??String(error)).slice(0,2000);
 findings.push({scope,message});
 console.error('BROWSER_QA_FAILURE '+scope+': '+message);
}
async function checkPage(page,scope,expectedTheme){
 const response=await page.goto(base+scope.route,{waitUntil:'domcontentloaded',timeout:30000});
 assert.ok(response,'Missing navigation response');
 assert.equal(response.status(),200,'Expected 200 for '+scope.route);
 await page.locator('main#main').waitFor({state:'visible',timeout:15000});
 await page.waitForTimeout(200);
 const read=await page.evaluate(()=>({
  theme:document.documentElement.dataset.theme,
  lang:document.documentElement.lang,
  overflow:document.documentElement.scrollWidth-innerWidth,
  heading:document.querySelector('main h1')?.textContent?.trim()??'',
  robots:document.querySelector('meta[name="robots"]')?.content??'',
  totalImages:document.images.length,
  brokenImages:[...document.images].filter(i=>i.complete && i.naturalWidth===0).map(i=>i.currentSrc || i.src).slice(0,5),
  uiHasError:(document.querySelector('main')?.textContent??'').includes('Internal Server Error')
 }));
 assert.equal(read.theme,expectedTheme,'Unexpected theme');
 assert.equal(read.lang,scope.locale,'Unexpected HTML lang');
 assert.ok(read.heading.length>0,'Missing page H1');
 assert.ok(read.overflow<=3,'Horizontal overflow '+read.overflow+'px');
 assert.ok(/noindex/i.test(read.robots),'Private preview missing robots noindex');
 assert.equal(read.uiHasError,false,'Visible application error');
 assert.deepEqual(read.brokenImages,[],'Broken images');
 return read;
}
for(const [browserName,browserType] of Object.entries({chromium,firefox,webkit})){
 let browser;
 try{browser=await browserType.launch({headless:true,timeout:60000});}
 catch(error){failure(browserName+' launch',error);continue;}
 try{
  for(const width of sizes)for(const locale of ['es','en'])for(const theme of ['dark','light']){
   const scope={browser:browserName,width,locale,theme,route:candidates[locale][0]};
   const context=await browser.newContext({viewport:{width,height:880},deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce'});
   const page=await context.newPage();
   const errors=[],requests=[],responses=[],failedRequests=[];
   await context.addInitScript(({theme})=>{if(theme==='light')localStorage.setItem('brangecycle:theme','light');window.__qaMetrics={lcp:null,cls:0};try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__qaMetrics.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__qaMetrics.cls+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}},{theme});
   page.on('request',r=>requests.push({url:cleanUrl(r.url()),type:r.resourceType()}));
   page.on('requestfailed',r=>{if(r.failure()?.errorText&&!/ABORT|cancelled|NS_BINDING_ABORTED/i.test(r.failure().errorText))failedRequests.push({url:cleanUrl(r.url()),error:r.failure().errorText});});
   page.on('response',r=>{if(r.status()>=400)responses.push({url:cleanUrl(r.url()),status:r.status()});});
   page.on('pageerror',e=>errors.push('pageerror: '+e.message));
   page.on('console',m=>{if(m.type()==='error') errors.push('console: '+m.text().slice(0,240));});
   try{
    const root=await checkPage(page,scope,theme);
    await page.waitForFunction(()=>{const p=document.querySelector('.hero .brand-paint');return !p||getComputedStyle(p).backgroundImage!=='none';});
    await page.waitForTimeout(350);
    const heroRequests=requests.filter(r=>/\/images\/summit-(dark|light)-v2-/.test(r.url));
    assert.ok(heroRequests.length>0,'Missing actual hero image request');
    assert.ok(heroRequests.every(r=>r.url.includes('-'+theme+'-v2-')),'Inactive theme fetched during initial load');
    const metrics=await page.evaluate(()=>({metrics:window.__qaMetrics,resources:performance.getEntriesByType('resource').filter(r=>/\/images\//.test(r.name)).map(r=>({path:new URL(r.name).pathname,transferSize:r.transferSize,decodedBodySize:r.decodedBodySize,duration:r.duration}))}));
    lab.push({browser:browserName,width,locale,theme,...metrics});
    networkEvidence.push({browser:browserName,width,locale,theme,initialHeroRequests:heroRequests});
    // Core navigation routes: the graph page and the transparent status page.
    for(const route of [candidates[locale][2],candidates[locale][3]]){
     scope.route=route;
     await checkPage(page,scope,theme);
    }
    // Every route is checked at the 1280px desktop breakpoint to catch i18n routing regressions.
    if(width===1280)for(const route of [candidates[locale][1],...candidates[locale].slice(4)]){
     scope.route=route;
     await checkPage(page,scope,theme);
    }
    if(browserName==='chromium' && locale==='es' && (width===375 || width===1440)){
     for(const [name,route] of [['home',candidates[locale][0]],['signals',candidates[locale][2]],['data-status',candidates[locale][3]]]){
      await page.goto(base+route,{waitUntil:'domcontentloaded'});
      const filename=browserName+'-'+locale+'-'+theme+'-'+width+'-'+name+'.png';
      await page.screenshot({path:path.join(directory,filename),fullPage:true,animations:'disabled'});
      screenshots++;
     }
    }
    // Do not mistake missing local D1 edition for a real hosted-data validation.
    assert.deepEqual(failedRequests,[],'Network failures');assert.deepEqual(responses,[],'Failed HTTP resources');
    assert.ok(requests.every(r=>r.url.startsWith(base+'/')),'Unexpected external browser request');
    if(errors.length)throw new Error(errors.slice(0,5).join(' | '));
    cases.push({browser:browserName,width,locale,theme,status:'pass',heading:root.heading});
    console.log('BROWSER_QA_PASS '+browserName+' '+width+' '+locale+' '+theme);
   }catch(error){failure(JSON.stringify(scope),error);cases.push({browser:browserName,width,locale,theme,status:'fail'});}
   finally{await context.close();}
  }
  if(browserName==='chromium'){
   const context=await browser.newContext({viewport:{width:1280,height:800},colorScheme:'light'});
   const page=await context.newPage();
   try{
    await page.goto(base+'/es/',{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(600); // allow hydration before interaction
    await page.getByRole('button',{name:'Tema claro'}).click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light','Light theme not persisted');
    await page.goto(base+'/es/senales',{waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light','Light theme lost on route change');
    await page.getByRole('button',{name:'Tema claro'}).click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark','Dark theme not persisted');
    console.log('BROWSER_QA_PASS theme-toggle-persistence');
    for(const locale of ['es','en']){
     const privacy=locale==='es'?'/es/privacidad':'/en/privacy';
     await page.evaluate(()=>{localStorage.setItem('brangecycle:radar',JSON.stringify({version:1,ids:[],baselineId:null,seenAt:null}));localStorage.setItem('unrelated-qa','preserve');localStorage.setItem('brangecycle:theme','light');});
     await page.goto(base+privacy,{waitUntil:'networkidle'});
     await page.getByRole('button',{name:locale==='es'?'Restablecer apariencia':'Reset appearance'}).click();
     assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
     assert.equal(await page.evaluate(()=>localStorage.getItem('brangecycle:theme')),null);
     await page.getByRole('button',{name:locale==='es'?'Borrar Radar local':'Clear local Radar'}).click();
     assert.equal(await page.evaluate(()=>localStorage.getItem('brangecycle:radar')),null);
     assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated-qa')),'preserve');
     const cookies=await context.cookies();assert.equal(cookies.length,0,'Local compiled app unexpectedly set cookies');
     await page.screenshot({path:path.join(directory,'chromium-'+locale+'-privacy-controls.png'),fullPage:true,animations:'disabled'});screenshots++;
    }
    console.log('BROWSER_QA_PASS privacy-controls-scoped-storage');

   }catch(error){failure('theme-toggle-persistence',error);}
   finally{await context.close();}
  }
 }finally{await browser.close();}
}
// Fetch actual compiled-worker responses; never infer public-host behavior from unit fixtures.
const httpEvidence=[];
for(const locale of ['es','en'])for(const route of [locale==='es'?'/es/':'/en/',locale==='es'?'/es/ciclo':'/en/cycle',locale==='es'?'/es/privacidad':'/en/privacy']){
 const response=await fetch(base+route,{headers:{'x-brangecycle-origin':'https://attacker.example.org','user-agent':'OAI-SearchBot'}});
 const html=await response.text();
 try{
  assert.equal(response.status,200);assert.match(response.headers.get('x-robots-tag')??'',/noindex/);
  assert.match(html,/name="robots"[^>]*content="[^"]*noindex/);
  assert.ok(html.includes('hreflang="es"')||html.includes('hrefLang="es"'));
  assert.ok(html.includes('hreflang="en"')||html.includes('hrefLang="en"'));
  assert.ok(html.includes('x-default'));
  const canonical=html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1]??html.match(/<link[^>]*href="([^"]+)"[^>]*rel="canonical"/)?.[1];
  assert.equal(canonical,'https://brangecycle.jimblogic.chatgpt.site'+new URL(response.url).pathname,'Canonical must match actual redirect target');assert.ok(!html.includes('https://attacker.example.org'));
  assert.ok(!html.includes('application/ld+json'),'Private JSON-LD must remain suppressed');
  httpEvidence.push({route,status:response.status,noindex:true,spoofedOriginRejected:true});
 }catch(error){failure('HTTP '+route,error);}
}
for(const route of ['/robots.txt','/sitemap.xml','/en/unknown-prelaunch-route','/en/cycle?theme=light']){
 const response=await fetch(base+route),text=await response.text();
 try{if(route==='/robots.txt'){assert.match(text,/Disallow: \//i);assert.ok(!text.includes('Sitemap:'));}else if(route==='/sitemap.xml'){assert.ok(!text.includes('<url>'));assert.equal(response.headers.get('cache-control'),'no-store');}else if(route.includes('unknown'))assert.equal(response.status,404);else assert.match(response.headers.get('x-robots-tag')??'',/noindex/);httpEvidence.push({route,status:response.status});}catch(error){failure('HTTP '+route,error);}
}
for(const locale of ['es','en']){
 const response=await fetch(base+'/'+locale+'/',{redirect:'manual'});
 try{assert.equal(response.status,308);assert.equal(new URL(response.headers.get('location'),base).pathname,'/'+locale);httpEvidence.push({route:'/'+locale+'/',status:308,location:'/'+locale});}catch(error){failure('locale redirect '+locale,error);}
}
for(const route of ['/prelaunch/og-es-dark.png','/prelaunch/og-en-light.png','/prelaunch/favicon.svg','/prelaunch/favicon.ico','/prelaunch/summit-dark-480.webp']){
 const response=await fetch(base+route);
 try{assert.equal(response.status,200);const type=response.headers.get('content-type')??'';assert.match(type,route.endsWith('.svg')?/image\/svg\+xml/:route.endsWith('.webp')?/image\/webp/:route.endsWith('.ico')?/image\/(x-icon|vnd.microsoft.icon)/:/image\/png/);httpEvidence.push({route,status:200,contentType:type,scope:'local only; not hosted MIME evidence'});await response.arrayBuffer();}catch(error){failure('asset MIME '+route,error);}
}
// Real no-JavaScript rendering and scoped accessibility audit on four representative pages.
const browser=await chromium.launch({headless:true});
const a11y=[];
try{
 for(const locale of ['es','en']){
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:375,height:812}});
  const page=await context.newPage();await page.goto(base+'/'+locale+'/',{waitUntil:'networkidle'});
  try{assert.ok((await page.locator('main h1').innerText()).length>5);assert.ok(await page.locator('main a').count()>2);assert.ok(await page.locator('noscript picture img').count()>0);await page.screenshot({path:path.join(directory,'chromium-'+locale+'-no-js-mobile.png'),fullPage:true});screenshots++;}catch(error){failure('no-js '+locale,error);}await context.close();
 }
 const {default:AxeBuilder}=await import(pathToFileURL(path.join(temp,'brangecycle-playwright','node_modules','@axe-core','playwright','dist','index.mjs')).href);
 for(const theme of ['dark','light'])for(const route of ['/es/','/en/privacy']){
  const context=await browser.newContext({viewport:{width:1280,height:880}});await context.addInitScript(theme=>localStorage.setItem('brangecycle:theme',theme),theme);
  const page=await context.newPage();await page.goto(base+route,{waitUntil:'networkidle'});
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  const violations=result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))}));
  a11y.push({theme,route,violations,passes:result.passes.length,incomplete:result.incomplete.map(v=>({id:v.id,impact:v.impact}))});
  if(violations.some(v=>['serious','critical'].includes(v.impact)))failure('accessibility '+route+' '+theme,JSON.stringify(violations));
  await context.close();
 }
}finally{await browser.close();}
const report={source:commit,target:'isolated compiled worker; NOT hosted Sites',testedAt:new Date().toISOString(),browsers:['chromium','firefox','webkit'],widths:sizes,locales:['es','en'],themes:['dark','light'],matrixCases:cases.length,passed:cases.filter(c=>c.status==='pass').length,failed:findings.length,screenshots,cases,findings,networkEvidence,httpEvidence,a11y,lab,
 limitations:['No production D1 was accessed; local D1 is empty','No byte equivalence to private Sites v22 claimed','No hosted cookie/auth/security certification','LCP/CLS/resource metrics are local laboratory samples, not field Core Web Vitals; INP not measured','No before screenshots of hosted Sites captured']};
await writeFile(path.join(directory,'report.json'),JSON.stringify(report,null,2)+'\n');
const chromiumLab=lab.filter(r=>r.browser==='chromium').map(r=>({width:r.width,locale:r.locale,theme:r.theme,lcpMs:r.metrics?.lcp??null,cls:r.metrics?.cls??null,imageBytes:r.resources.reduce((n,x)=>n+x.decodedBodySize,0)}));
console.log('PRELAUNCH_LAB_SAMPLES '+JSON.stringify({commit,target:'unthrottled local runner, NOT field CWV',samples:chromiumLab,inp:'NOT_MEASURED'}));
console.log('PRELAUNCH_A11Y '+JSON.stringify(a11y.map(r=>({route:r.route,theme:r.theme,passes:r.passes,violations:r.violations,incomplete:r.incomplete}))));
console.log('PRELAUNCH_HTTP '+JSON.stringify(httpEvidence));
console.log('PRELAUNCH_BROWSER_SUMMARY '+JSON.stringify({commit,matrixCases:report.matrixCases,passed:report.passed,failed:report.failed,screenshots,a11yCases:a11y.length,httpCases:httpEvidence.length}));
if(findings.length)process.exitCode=1;
