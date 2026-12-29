'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const root=path.resolve(__dirname,'..'),email='qa+seller@example.test',token='local.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.fixture';
const base={order_type:'marketplace',item_name:'QA shipment',total_ngn:10000,status:'arrived',payment_status:'paid',payout_status:'held',created_at:'2026-12-20 10:00:00',shipped_at:'2026-12-21 09:00:00',seller_handoff_confirmed_at:'2026-12-21 08:30:00',rider_status:'delivered',rider_status_updated_at:'2026-12-21 11:00:00',buyer_arrival_confirmed_at:'2026-12-21 11:05:00',arrived_at:'2026-12-21 11:05:00',delivery_zone:'katsina_metro',payout_amount_ngn:9500,price_usd:10,email:'qa-buyer@example.test',seller_email:email};
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.json':'application/json'};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox']});let n=0;
 try{for(const width of [390,1280]){
   const pass=(v,msg)=>{assert.ok(v,msg);console.log('PASS '+(++n)+' '+width+'px '+msg);};
   const ctx=await browser.newContext({viewport:{width,height:1020},serviceWorkers:'block',reducedMotion:'reduce'});let buyer={...base,id:'ord_buy',email},seller={...base,id:'ord_sell',item_name:'QA sale',status:'shipped',arrived_at:null,buyer_arrival_confirmed_at:null,rider_status:'delivered'};
   const writes=[],auth=[],errors=[];
   await ctx.route('**/*',async route=>{
     const req=route.request(),u=new URL(req.url());if(u.origin!=='http://fixture.test')return route.abort();
     if(u.pathname.startsWith('/api/')){
       if(req.method()!=='GET'){if(u.pathname.includes('/orders'))writes.push(req.method()+' '+u.pathname);return route.fulfill({json:{ok:true}});}
       const mine=u.pathname.startsWith('/api/orders/mine/'),selling=u.pathname.startsWith('/api/orders/selling/');if(mine||selling){auth.push(req.headers().authorization);return route.fulfill({json:{orders:mine?[buyer]:[seller]}});}
       return route.fulfill({json:{listings:[],questions:[],offers:[],sales:[],orders:[],categories:[],sellers:[],messages:[],reviews:[],summary:{},application:null,unreadCount:0}});
     }
     const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return route.abort();
     try{return await route.fulfill({body:await fs.readFile(f),contentType:mime[path.extname(f)]||'application/octet-stream'});}catch{return route.fulfill({status:404,body:''});}
   });
   await ctx.addInitScript(({email,token})=>{localStorage.setItem('kasuwaramana_sessions_v1',JSON.stringify({[email]:{token}}));localStorage.setItem('kasuwaramana_last_email_v1',JSON.stringify({seller:email,buyer:email}));},{email,token});
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.goto('http://fixture.test/',{waitUntil:'domcontentloaded'});
   const account=()=>page.locator(width<600?'#navProfileBtn':'#accountMenuToggle');
   await account().click();await page.locator('#accountHubSection').getByRole('button',{name:/My orders/i}).click();await page.locator('.ka-orders-card').first().getByRole('button',{name:/View details|Track order/}).click();
   const modal=page.locator('#orderDetailBody-ord_buy'),timeline=modal.locator('#timeline-ord_buy'),toggle=modal.locator('.tracking-toggle');
   pass(await timeline.isHidden(),'current buyer order detail preserves collapsed tracking by default');await toggle.click();
   pass(await timeline.isVisible()&&await toggle.getAttribute('aria-expanded')==='true','buyer tracking expands accessibly');
   pass((await timeline.innerText()).includes('Seller payout held')&&!(await timeline.innerText()).includes('Seller payout marked released'),'arrived but held accurately represented');
   pass((await timeline.innerText()).includes('Rider marked delivered')&&(await timeline.innerText()).includes('Buyer receipt confirmation recorded')&&(await timeline.innerText()).includes('12:05 WAT'),'real rider and buyer milestone times');
   buyer={...buyer,payout_status:'released',payout_released_at:'2026-12-22 12:00:00'};
   await page.evaluate(()=>refreshOrderDetail('ord_buy'));
   pass(await timeline.isVisible()&&await toggle.getAttribute('aria-expanded')==='true'&&(await timeline.innerText()).includes('Seller payout marked released'),'auto refresh preserves expanded progress and updates actual payout status');
   await toggle.click();pass(await timeline.isHidden()&&await toggle.getAttribute('aria-expanded')==='false','collapse accurately reflected');
   await page.evaluate(()=>refreshOrderDetail('ord_buy'));pass(await timeline.isHidden(),'refresh respects collapsed preference');
   // Restore held synthetic state and capture the true recorded timeline.
   buyer={...buyer,payout_status:'held',payout_released_at:null};await page.evaluate(()=>refreshOrderDetail('ord_buy'));await toggle.click();
   if(process.env.EVIDENCE_DIR){await fs.mkdir(process.env.EVIDENCE_DIR,{recursive:true});await timeline.screenshot({path:path.join(process.env.EVIDENCE_DIR,'buyer-tracking-'+width+'.png')});}
   await page.locator('#modalBody').getByRole('button',{name:/Back to your orders/i}).click();
   // Enter seller dashboard through same account navigation.
   await account().click();await page.locator('#accountHubSection').getByRole('button',{name:/My store/i}).click();
   const s=page.locator('#mySalesSection'),tracked=s.locator('#timeline-ord_sell');await s.locator('.tracking-toggle').first().click();
   pass(await tracked.isVisible()&&(await tracked.innerText()).includes('buyer receipt confirmation has not been recorded'),'seller sees outstanding receipt gate');
   pass(!(await tracked.innerText()).includes('Buyer receipt confirmation recorded'),'seller timeline does not attribute nonexistent buyer tap');
   pass(await tracked.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'seller tracking fits width');
   if(process.env.EVIDENCE_DIR){await tracked.screenshot({path:path.join(process.env.EVIDENCE_DIR,'seller-tracking-'+width+'.png')});}
   // The standalone tracking page uses the same shared function.
   await page.goto('http://fixture.test/status.html',{waitUntil:'domcontentloaded'});
   const sc=page.locator('#orderCard-ord_buy'),st=sc.locator('#timeline-ord_buy'),sb=sc.locator('.tracking-toggle');await sb.click();
   pass(await st.isVisible()&&(await st.innerText()).includes('Seller payout held'),'standalone buyer tracking page sees same held state');
   buyer={...buyer,status:'cancelled',payout_status:'refunded'};
   await page.evaluate(()=>fetchAndRenderOrders());
   pass(await st.isVisible()&&await sb.getAttribute('aria-expanded')==='true','standalone tracking preserves expanded status at refresh');
   pass((await st.innerText()).includes('Cancellation alone does not confirm a refund')&&(await st.innerText()).includes('does not verify a returned amount'),'cancelled/refunded records not misrepresented as cash received');
   pass(await st.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'standalone tracking fits width');
   pass(auth.length>=4&&auth.every(h=>h==='Bearer '+token),'buyer and seller order reads are scoped to existing auth');
   pass(writes.length===0,'expanding, collapsing and refreshing caused no order writes');
   pass(errors.length===0,'no unhandled errors: '+errors);
   await ctx.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
