'use strict';
// Strict offline-style HTTP interception: only synthetic seller session and fixture replies.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const root=path.resolve(__dirname,'..'),email='qa+seller@example.test',token='local.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.fixture';
function item(id,title,extras={}){return {id,item_name:title,description:'QA fixture description',seller_email:email,category:'home',condition:'new',review_status:'approved',price_ngn:4500,stock_qty:7,always_in_stock:false,photo_urls:['https://fixture.test/a.png'],stock_variants:[],variants:[],attributes:[{label:'Material',value:'Wood'}],...extras};}
const listings=[item('chair','QA chair'),item('lamp','QA lamp',{review_status:'rejected',review_note:'Provide clearer dimensions. <img src=x onerror=alert(1)>'}),item('stool','QA stool',{review_status:'pending_review',photo_urls:[],price_ngn:500}),...Array.from({length:7},(_,i)=>item('qa-'+i,'QA fixture '+i))];
const metrics={listing_id:'chair',views:{total:30,last_7_days:6,last_30_days:20},orders:{total:4,paid:2},wishlist_adds:0,conversion_rate:6.67};
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.json':'application/json'};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox']});let n=0;
 try{for(const width of [390,1280]){
   const pass=(v,msg)=>{assert.ok(v,msg);console.log('PASS '+(++n)+' '+width+'px '+msg);};
   const ctx=await browser.newContext({viewport:{width,height:1000},serviceWorkers:'block',reducedMotion:'reduce'}),page=await ctx.newPage();page.setDefaultTimeout(6500);
   let requests=[],writes=[],errors=[],analyticsStatus=200,analyticsDelay=0,listingStatus=200,empty=false;
   page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',async route=>{
     const req=route.request(),u=new URL(req.url());if(u.origin!=='http://fixture.test')return route.abort();
     if(u.pathname.startsWith('/api/')){
       if(req.method()!=='GET'){writes.push(req.method()+' '+u.pathname);return route.fulfill({json:{ok:true}});}
       if(u.pathname.startsWith('/api/listings/mine/')){return route.fulfill({status:listingStatus,json:listingStatus===200?{listings:empty?[]:listings}:{error:'Sign in'}});}
       if(u.pathname.endsWith('/analytics')){
         requests.push({id:u.pathname.split('/')[3],auth:req.headers().authorization,email:u.searchParams.get('email')});const code=analyticsStatus;if(analyticsDelay)await new Promise(r=>setTimeout(r,analyticsDelay));
         try{return await route.fulfill({status:code,json:code===200?{...metrics,listing_id:u.pathname.split('/')[3]}:{error:'Denied'}});}catch{return;}
       }
       return route.fulfill({json:{listings:[],questions:[],offers:[],sales:[],orders:[],categories:[],sellers:[],messages:[],reviews:[],summary:{},application:null}});
     }
     const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return route.abort();
     try{return await route.fulfill({body:await fs.readFile(f),contentType:mime[path.extname(f)]||'application/octet-stream'});}catch{return route.fulfill({status:404,body:''});}
   });
   await page.addInitScript(({email,token})=>{localStorage.setItem('kasuwaramana_sessions_v1',JSON.stringify({[email]:{token}}));localStorage.setItem('kasuwaramana_last_email_v1',JSON.stringify({seller:email}));},{email,token});
   await page.goto('http://fixture.test/',{waitUntil:'domcontentloaded'});
   const q=page.locator('#kaListingStudio');pass(await q.isHidden(),'no private studio before own catalogue loads');
   await page.locator(width<600?'#navProfileBtn':'#accountMenuToggle').click();await page.locator('#accountHubSection').getByRole('button',{name:/My store/i}).click();await q.waitFor();
   pass(await q.getByRole('button',{name:/10 Listings/}).isVisible(),'all actual listings counted once');
   pass(requests.length===0,'does not query analytics for each listing');
   await q.getByRole('button',{name:/1 Missing details/}).click();pass(await q.locator('.sq-list li').count()===1,'missing required details drill-down');
   await q.getByRole('button',{name:'Inspect',exact:true}).click();pass(await q.getByText('No main photo references',{exact:true}).isVisible()&&await q.getByText('Listing price missing or below ₦1,000',{exact:true}).isVisible(),'actual actionable concerns rather than fabricated score');
   await q.getByRole('button',{name:/1 Rejected/}).click();await q.getByRole('button',{name:'Inspect',exact:true}).click();pass(await q.getByText(/Provide clearer dimensions/).isVisible()&&await q.locator('.sq-review img').count()===0,'owner review note is literal text');
   await q.getByRole('button',{name:/10 Listings/}).click();pass(await q.locator('.sq-list li').count()===8,'catalogue paginates');
   await q.getByRole('button',{name:'Next',exact:true}).click();pass(await q.locator('.sq-list li').count()===2,'second page contains remainder');
   await q.getByLabel('Search your catalogue').fill('QA chair');pass(await q.locator('.sq-list li').count()===1,'search resets page');
   await q.getByRole('button',{name:'Inspect',exact:true}).click();pass(requests.length===0,'inspect does not trigger network');
   const inspector=q.getByLabel('Listing inspection',{exact:true});
   await inspector.getByRole('button',{name:'Load private activity report'}).click();await inspector.getByRole('button',{name:'Refresh activity report'}).waitFor();
   pass(requests.length===1&&requests[0].auth==='Bearer '+token&&requests[0].email===email&&requests[0].id==='chair','single explicit owner-authenticated read uses exact item');
   let values=await inspector.locator('.sq-perf dd').allTextContents();pass(values.join(',')==='30,6,20,4,2,0','actual activity counts include genuine zero');
   pass((await inspector.locator('.sq-perf').innerText()).includes('not unique buyers or settled earnings'),'does not invent revenue or conversion');
   analyticsStatus=403;await inspector.getByRole('button',{name:'Refresh activity report'}).click();await inspector.getByText(/No figures were estimated/).waitFor();pass(await inspector.locator('.sq-perf dd').count()===0,'denied read replaces previous report with honest failure');
   analyticsStatus=200;await inspector.getByRole('button',{name:'Refresh activity report'}).click();await inspector.locator('.sq-perf dd').first().waitFor();pass((await inspector.locator('.sq-perf dd').allTextContents()).join(',')==='30,6,20,4,2,0','retry restores real values');
   await inspector.locator('.sq-edit summary').click();
   const draft=inspector.getByRole('button',{name:'Download correction draft'});pass(await draft.isDisabled(),'unchanged draft cannot export');
   await inspector.getByLabel('Draft description').fill('');pass(await draft.isDisabled()&&await inspector.getByText(/description of 1/).isVisible(),'invalid draft blocked');
   await inspector.getByLabel('Draft description').fill('Verified dimensions: 60 cm. <b>literal</b>');await inspector.getByLabel('Draft title').fill('QA oak chair');pass(await draft.isEnabled()&&await inspector.locator('.sq-preview b').count()===0,'editable preview safely renders seller text');
   await inspector.getByRole('button',{name:'Add specification'}).click();pass(await draft.isDisabled(),'incomplete spec prevents export');
   await inspector.getByLabel('Specification 2 name').fill('Height');await inspector.getByLabel('Specification 2 value').fill('60 cm');
   const event=page.waitForEvent('download');await draft.click();const dl=await event,json=JSON.parse(await fs.readFile(await dl.path(),'utf8'));
   pass(json.state==='draft_not_submitted'&&json.listing_id==='chair'&&json.changes.item_name==='QA oak chair'&&json.changes.attributes[1].value==='60 cm'&&!JSON.stringify(json).includes(email),'draft JSON includes intended changes only, not private account data');
   pass(await q.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'studio fits viewport');pass(writes.length===0,'all review, analytics and draft actions made no writes');
   if(process.env.EVIDENCE_DIR){await fs.mkdir(process.env.EVIDENCE_DIR,{recursive:true});await page.setViewportSize({width,height:2400});await q.screenshot({path:path.join(process.env.EVIDENCE_DIR,'listing-studio-'+width+'.png')});await page.setViewportSize({width,height:1000});}
   analyticsDelay=300;await inspector.getByRole('button',{name:'Refresh activity report'}).click();await q.getByLabel('Search your catalogue').fill('QA lamp');await q.getByRole('button',{name:'Inspect',exact:true}).click();await page.waitForTimeout(350);
   pass(await inspector.locator('.sq-perf dd').count()===0&&await inspector.getByText(/Moderation status: rejected/).isVisible(),'late previous-item activity cannot contaminate current inspection');
   await q.getByLabel('Search your catalogue').fill('QA chair');await q.getByRole('button',{name:'Inspect',exact:true}).click();await inspector.locator('.sq-edit summary').click();pass(await inspector.getByLabel('Draft title').inputValue()==='QA oak chair','local draft retained while switching inspected listings');
   await page.evaluate(([email,token])=>loadMyListings(email,token),[email,token]);await q.getByRole('button',{name:/10 Listings/}).click();await q.getByLabel('Search your catalogue').fill('QA chair');await q.getByRole('button',{name:'Inspect',exact:true}).click();await inspector.locator('.sq-edit summary').click();
   pass(await inspector.getByLabel('Draft title').inputValue()==='QA chair','catalogue reload discards local correction without persisting');
   listingStatus=403;await page.evaluate(([email,token])=>loadMyListings(email,token),[email,token]);pass(await q.isHidden()&&!(await q.innerText()).length,'denied own-list response clears all private content');
   listingStatus=200;empty=true;await page.evaluate(([email,token])=>loadMyListings(email,token),[email,token]);pass(await q.getByText(/No listings yet/).isVisible(),'empty own catalogue distinguished from failure');
   pass(errors.length===0,'no unhandled browser errors: '+errors);
   await ctx.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
