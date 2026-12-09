'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.KIRO_BASE_URL||'http://127.0.0.1:8765/';
const endpoint='https://api.github.com/repos/miteshpipaliya/Kiro/releases/tags/latest-debug';
const href='https://github.com/miteshpipaliya/Kiro/releases/download/latest-debug/Kiro-debug.apk';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{for(const width of [375,1280]){
 const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await ctx.newPage(),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.resourceType()==='fetch'||r.resourceType()==='xhr')requests.push(r.url())});
 const res=await page.goto(base+'#overview');assert.equal(res.status(),200,'Preview unavailable or protected');
 await page.locator('#splash').waitFor({state:'hidden',timeout:6000});
 const palette=await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
 assert(await page.getByRole('heading',{name:'Get Kiro for Android'}).isVisible());
 await page.locator('#android-dismiss').click();await page.reload();await page.locator('#splash').waitFor({state:'hidden',timeout:6000});assert.equal(await page.locator('#android-dismiss').count(),0);
 await page.route(endpoint,r=>r.fulfill({status:404,body:'{}'}));
 await page.locator('#install-app').click();await page.waitForURL('**/#android');
 await page.getByText('Latest build details unavailable',{exact:true}).waitFor();
 assert.equal(await page.getByRole('link',{name:'Download APK',exact:true}).getAttribute('href'),href);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),palette);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow');
 assert.equal(await page.evaluate(()=>document.querySelectorAll('#nav a[data-page]:not(.android-desktop-link)').length),11);
 assert.deepEqual(requests.filter(x=>x!==endpoint),[]);
 assert.deepEqual(errors,[]);
 console.log('PASS Android download '+width+'px; layout, fallback, link, dismiss, palette and network');
 await ctx.close();}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
