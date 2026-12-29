'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const url=pathToFileURL(path.join(__dirname,'../seller-drafts.html')).href;
 let opt={};if(process.env.CHROMIUM_MODULE){const binary=(await import(pathToFileURL(process.env.CHROMIUM_MODULE).href)).default;opt={executablePath:await binary.executablePath(),args:binary.args};}
 else if(process.env.CHROMIUM_BIN)opt={executablePath:process.env.CHROMIUM_BIN};
 const b=await chromium.launch({headless:true,...opt});let n=0;
 const pass=(v,label)=>{assert.ok(v,label);console.log('PASS '+(++n)+' '+label);};
 try {
 for(const width of [390,1200]){
  const ctx=await b.newContext({viewport:{width,height:860},offline:true});let external=[],errors=[];
  ctx.on('request',r=>{if(/^https?:/i.test(r.url()))external.push(r.url());});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
  const check=(v,msg)=>pass(v,width+'px '+msg);
  const header='item_name,description,category,condition,price_ngn,stock_qty,photo_urls';
  const val=header+'\nQA only,"<b>Literal text</b>, not a listing",home,new,1500,0,https://img.example.test/fixture';
  check(await page.title()==='Stock sheet · Kasuwar Amana','opens offline');
  check(await page.locator('#review').isHidden(),'no implicit preview');await page.locator('details summary').first().click();
  const template=page.waitForEvent('download');await page.locator('#template').click();const blank=await template;
  check((await fs.readFile(await blank.path(),'utf8')).trim().startsWith(header),'blank template contains required headers');
  await page.setInputFiles('#file',{name:'fixture.csv',mimeType:'text/csv',buffer:Buffer.from(val)});await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Loaded'));
  check(await page.locator('#review').isHidden(),'choosing file only loads locally');
  await page.locator('#preview').click();check(await page.locator('#save').isEnabled(),'valid preview unlocks download');check((await page.locator('#summary').innerText()).includes('1 valid out-of-stock'),'stock zero is not silently restocked');
  await page.locator('#items summary').first().click();check((await page.locator('#items').innerText()).includes('<b>Literal text</b>')&&await page.locator('#items b').count()===0,'seller text is not interpreted as markup');
  const out=page.waitForEvent('download');await page.locator('#save').click();const emitted=await out;const j=JSON.parse(await fs.readFile(await emitted.path(),'utf8'));check(j.status==='DRAFT_NOT_SUBMITTED'&&j.items[0].stock_qty==='0'&&j.items[0].price_ngn==='1500','download has correct draft tag and values');
  await page.locator('#csv').fill(val.replace(',1500,0,',',500,-1,'));check(await page.locator('#review').isHidden()&&await page.locator('#save').isDisabled(),'editing locks old draft');
  await page.locator('#preview').click();check(await page.locator('#save').isDisabled()&&await page.locator('#items li').count()===2,'price and quantity errors prevent export');
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal page overflow');
  await page.locator('#clear').click();check((await page.locator('#csv').inputValue())===''&&await page.locator('#review').isHidden(),'clear removes sheet and result');
  await page.reload();check(await page.locator('#csv').inputValue()==='','draft is not persisted over reload');
  check(!external.length&&!errors.length,'no HTTP requests or application errors');await ctx.close();
 }
 }finally{await b.close();}console.log(n+' browser checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});

