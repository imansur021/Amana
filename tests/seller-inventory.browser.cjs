'use strict';
// All browser traffic, including API, font and CDN requests, is intercepted; no live account or service.
const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs/promises'), path=require('node:path');
const root=path.resolve(__dirname,'..'), email='shop+qa@example.test', token='local.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.fixture';
const listing=(id,title,extras)=>({id,item_name:title,seller_email:email,category:'home',review_status:'approved',price_ngn:6000,stock_qty:8,always_in_stock:false,stock_variants:[],variants:[],attributes:[],photo_urls:[],...extras});
const items=[listing('fixture-chair','QA chair',{
 stock_variants:[{id:'mahogany',sku:'SEAT-M',attributes:{color:'Mahogany',size:'large'},stock_qty:0,price_ngn:null},{id:'green',sku:'SEAT-G',attributes:{color:'Green'},stock_qty:3,price_ngn:7500}]
}),listing('fixture-fabric','QA continuous fabric',{always_in_stock:true}),listing('fixture-stool','QA stool',{review_status:'pending_review',stock_qty:2}),...Array.from({length:15},(_,i)=>listing('item'+i,'QA item '+i,{}))];
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.json':'application/json'};
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox']});
 let n=0;
 try{for(const width of [390,1280]){
 const pass=(val,msg)=>{assert.ok(val,msg);console.log('PASS '+(++n)+' '+width+'px '+msg);};
 const ctx=await b.newContext({viewport:{width,height:880},serviceWorkers:'block',reducedMotion:'reduce'}),page=await ctx.newPage();page.setDefaultTimeout(6000);
 let statusCode=200, empty=false, delay=0,mineCount=0,mutations=[],auth=[],pageErrors=[];
 page.on('pageerror',err=>pageErrors.push(err.message));
 await ctx.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin!=='http://fixture.test')return route.abort();
   if(u.pathname.startsWith('/api/')){
     if(req.method()!=='GET'){mutations.push(req.method()+' '+u.pathname);return route.fulfill({json:{ok:true}});}
     if(u.pathname.startsWith('/api/listings/mine/')){mineCount++;auth.push(req.headers().authorization);assert.equal(decodeURIComponent(u.pathname.split('/').pop()),email);
       const code=statusCode, result=empty?[]:items;if(delay)await new Promise(r=>setTimeout(r,delay));
       return route.fulfill({status:code,json:code===200?{listings:result}:{error:'Sign in again'}});
     }
     return route.fulfill({json:{listings:[],questions:[],offers:[],sales:[],orders:[],categories:[],sellers:[],messages:[],reviews:[],summary:{},application:null}});
   }
   const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return route.abort();
   try{return await route.fulfill({body:await fs.readFile(f),contentType:mime[path.extname(f)]||'application/octet-stream'});}catch{return route.fulfill({status:404,body:''});}
 });
 await page.addInitScript(({email,token})=>{localStorage.setItem('kasuwaramana_sessions_v1',JSON.stringify({[email]:{token}}));localStorage.setItem('kasuwaramana_last_email_v1',JSON.stringify({seller:email}));},{email,token});
 await page.goto('http://fixture.test/',{waitUntil:'domcontentloaded'});
 const desk=page.locator('#kaInventoryDesk');pass(await desk.isHidden(),'hidden before own listings have loaded');
 await page.locator(width<600?'#navProfileBtn':'#accountMenuToggle').click();await page.locator('#accountHubSection').getByRole('button',{name:/My store/i}).click();await desk.waitFor();
 pass(mineCount===1&&auth[0]==='Bearer '+token,'account → My store starts one scoped authenticated read');
 pass(await desk.getByRole('button',{name:/19 Stock lines/}).count()===1,'counts 19 inventory lines, not parent plus variants');
 await desk.getByRole('button',{name:/1 Sold out/}).click();pass(await desk.locator('li').count()===1,'one tap isolates sold-out option');
 pass((await desk.locator('li').innerText()).includes('₦6,000'),'inherits the parent price');await desk.locator('li input[type=checkbox]').check();
 await desk.getByLabel('Target units per selected row').fill('5');
 pass(await desk.getByText(/1 selected · 5 units to add/).isVisible(),'target quantity and replenishment are not confused');
 await desk.getByRole('button',{name:'Listing controls'}).click();pass(await page.locator('.ka-option-row[data-variant="mahogany"] input[name="stock_qty"]').evaluate(el=>document.activeElement===el),'jump lands in exact existing variant editor without saving');
 await desk.getByRole('button',{name:/2 Low/}).click();await desk.getByRole('button',{name:/Select matching tracked/}).click();pass(await desk.getByText(/3 selected · 10 units to add/).isVisible(),'filtered bulk selection includes hidden earlier pick only once');
 await desk.getByLabel('Review status',{exact:true}).selectOption('pending_review');pass(await desk.locator('li').count()===1&&(await desk.locator('li').innerText()).includes('QA stool'),'review status intersects stock filter');
 await desk.getByRole('button',{name:'Listing controls'}).click();pass(await page.evaluate(()=>document.activeElement.textContent==='Restock'),'single-stock row finds item restock control without opening a mutation');
 const ev=page.waitForEvent('download');await desk.getByRole('button',{name:'Download restock CSV'}).click();const dl=await ev;const csv=await fs.readFile(await dl.path(),'utf8');pass(csv.split('\r\n').length===5&&csv.includes('SEAT-G')&&!csv.includes(email),'three selected rows export without account data');
 await desk.getByLabel('Target units per selected row').fill('-1');pass(await desk.getByRole('button',{name:'Download restock CSV'}).isDisabled(),'invalid target cannot export');
 await desk.getByRole('button',{name:/19 Stock lines/}).click();pass(await desk.locator('li').count()===12,'large inventory is paginated');await desk.getByRole('button',{name:'Next',exact:true}).click();pass(await desk.locator('li').count()===7,'next page contains remaining rows');
 await desk.getByLabel('Find an item or option').fill('SEAT-M');pass(await desk.locator('li').count()===1,'SKU search resets pagination');
 await desk.getByLabel('Find an item or option').fill('not a real fixture');pass(await desk.getByText(/No stock lines match/).isVisible(),'unmatched search has honest empty state');
 await desk.getByLabel('Find an item or option').fill('QA continuous fabric');pass(await desk.locator('li input[type=checkbox]').isDisabled(),'always-stocked rows cannot enter a quantity worksheet');
 pass(await desk.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'desk fits width');pass(mineCount===1&&mutations.length===0,'search, controls, target and download made no extra requests or writes');
 await desk.getByRole('button',{name:/2 Low/}).click();if(process.env.EVIDENCE_DIR){await fs.mkdir(process.env.EVIDENCE_DIR,{recursive:true});await desk.screenshot({path:path.join(process.env.EVIDENCE_DIR,'inventory-'+width+'.png')});}
 empty=true;await page.evaluate(([a,b])=>loadMyListings(a,b),[email,token]);pass(await desk.getByText(/No inventory to inspect/).isVisible(),'empty authenticated catalogue is not an error');
 statusCode=403;await page.evaluate(([a,b])=>loadMyListings(a,b),[email,token]);pass(await desk.isHidden()&&!(await desk.innerText()).length,'denied response never leaves stale private data on screen');
 statusCode=200;empty=false;delay=150;await page.evaluate(([a,b])=>{window.pendingDesk=loadMyListings(a,b);KAInventory.clear();},[email,token]);await page.evaluate(()=>window.pendingDesk);pass(await desk.isHidden(),'late response cannot repopulate a cleared account');
 pass(pageErrors.length===0,'no unhandled page errors: '+pageErrors);
 await ctx.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
