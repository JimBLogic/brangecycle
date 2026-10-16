// Private, isolated browser QA for GitHub Actions. Never visits hosted Sites or providers.
// A fresh local Miniflare/D1 preview may have NO published economic edition: chart data
// integrity and hosted-source parity must be assessed separately, not inferred from screenshots.
import assert from 'node:assert/strict';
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
const findings=[],cases=[];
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
   const errors=[];
   page.on('pageerror',e=>errors.push('pageerror: '+e.message));
   page.on('console',m=>{if(m.type()==='error') errors.push('console: '+m.text().slice(0,240));});
   try{
    // Explicit light preference is set only after origin navigation, then tested on reload.
    await checkPage(page,scope,'dark');
    if(theme==='light'){
     await page.evaluate(()=>localStorage.setItem('brangecycle:theme','light'));
     await page.reload({waitUntil:'domcontentloaded'});
    }
    const root=await checkPage(page,scope,theme);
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
   }catch(error){failure('theme-toggle-persistence',error);}
   finally{await context.close();}
  }
 }finally{await browser.close();}
}
const report={source:'PR6 d819ade',target:'isolated local runner (NOT hosted Sites)',testedAt:new Date().toISOString(),browsers:['chromium','firefox','webkit'],widths:sizes,locales:['es','en'],themes:['dark','light'],matrixCases:cases.length,passed:cases.filter(c=>c.status==='pass').length,failed:findings.length,screenshots,cases,findings,limitations:['No verified parity with private Sites v22','Local empty D1 may not contain an economic edition','No claim of factual hosted charts or production Core Web Vitals']};
await writeFile(path.join(directory,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log('BROWSER_QA_SUMMARY '+JSON.stringify({matrixCases:report.matrixCases,passed:report.passed,failed:report.failed,screenshots}));
if(findings.length)process.exitCode=1;
