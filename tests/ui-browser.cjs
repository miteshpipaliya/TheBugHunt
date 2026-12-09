'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const routes=['overview','today','focus','gym','projects','news','curriculum','goals','blog','budget','settings'];
 for(const width of [320,375,414,768,1024,1440]){
  const context=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/content security policy|refused to execute|refused to load/i.test(m.text()))errors.push(m.text())});
  await page.route('**/api/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({updatedAt:new Date().toISOString(),articles:[]})}));
  await page.goto('http://127.0.0.1:8765/#overview');await page.locator('#splash').waitFor({state:'hidden',timeout:5000});
  for(const route of routes){
   if(width<=680){await page.locator('#nav a[data-page="'+route+'"]').click()}
   else await page.locator('#nav a[data-page="'+route+'"]').click();
   await page.waitForFunction(r=>location.hash==='#'+r,route);await page.waitForTimeout(200);if(width<=680){assert.equal(await page.locator('#nav .is-center').getAttribute('data-page'),route);const offset=await page.evaluate(()=>{const n=document.querySelector('#nav'),a=n.querySelector('.is-center');return Math.abs(a.offsetLeft+a.offsetWidth/2-n.scrollLeft-n.clientWidth/2)});assert(offset<=2,'center offset '+offset)}
   assert(await page.locator('#view h1').count()>0,route+' missing heading');
   const size=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,win:innerWidth}));
   assert(size.doc<=size.win+1,width+' '+route+' overflow '+JSON.stringify(size));
  }
  if(width<=680){assert(await page.locator('#nav a[data-page="gym"]').isVisible());await page.locator('#nav a[data-page="today"]').click();await page.waitForFunction(()=>location.hash==='#today');await page.locator('.calendar-fab').click();await page.locator('#todo-form input[name="title"]').fill('Browser test task');await page.locator('#todo-form button.primary').click();await page.locator('#day-dialog').getByText('Browser test task',{exact:true}).waitFor();await page.locator('#day-dialog').getByRole('button',{name:'Close ×'}).click();await page.locator('#nav a[data-page="gym"]').click();await page.waitForFunction(()=>location.hash==='#gym');await page.locator('#command-search').click();await page.locator('[data-command="weight"]').click();await page.locator('#sheet-fitness-weight-form[open]').waitFor();await page.locator('#sheet-fitness-weight-form input').fill('65');await page.locator('#sheet-fitness-weight-form button.primary').click();await page.locator('.fitness-weight').getByText('65 kg',{exact:true}).first().waitFor()}
  else{await page.keyboard.press('Control+k');await page.locator('#mobile-more[open]').waitFor();await page.locator('#more-search').fill('gym');await page.locator('#more-search').press('Enter');await page.waitForFunction(()=>location.hash==='#gym');if(width>=1000){await page.locator('#sidebar-pin').click();assert(await page.locator('body').evaluate(b=>b.classList.contains('sidebar-pinned')));await page.reload();await page.locator('#splash').waitFor({state:'hidden',timeout:5000});assert(await page.locator('body').evaluate(b=>b.classList.contains('sidebar-pinned')))}}
  await page.locator('#nav a[data-page="blog"]').click();await page.waitForFunction(()=>location.hash==='#blog');
  if(width<=680)await page.locator('.blog-editor .mobile-form-trigger').click();
  await page.locator('#journal-form input[name="title"]').fill('Browser blog');await page.locator('#journal-form textarea[name="body"]').fill('**Hello** from Blog');await page.locator('#journal-form select[name="status"]').selectOption('draft');await page.locator('#journal-form button.primary').click();
  await page.locator('.blog-post').getByRole('heading',{name:'Browser blog'}).waitFor();await page.locator('.blog-post').getByRole('button',{name:'Publish',exact:true}).click();await page.locator('.blog-post .blog-status.published').waitFor();await page.locator('.blog-reader summary').click();await page.locator('.blog-article strong').getByText('Hello',{exact:true}).waitFor();
  assert.deepEqual(errors,[],width+' browser errors');console.log('PASS '+width+'px all routes and interactions');await context.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
