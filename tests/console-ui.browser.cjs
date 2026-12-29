'use strict';
// Baseline and upgraded UI exercised using synthetic fixture accounts and products; all network intercepted.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const root=path.resolve(process.env.UI_ROOT||path.resolve(__dirname,'..')),email='qa+seller@example.test',token='local.'+Buffer.from(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.fixture';
const listings=[
 {id:'qa-phone',item_name:'QA smartphone · 256 GB',price_ngn:185000,category:'electronics',subcategory:'mobile_phones',condition:'new',stock_qty:6,photo_urls:['http://fixture.test/fixture/phone.svg'],variants:[{color:'Forest green',photoUrls:['http://fixture.test/fixture/phone.svg']}],stock_variants:[{id:'qa-green',stock_qty:3,price_ngn:185000,attributes:{color:'Forest green',storage:'256 GB'},sku:'QA-256'}],attributes:[{label:'Storage',value:'256 GB'}]},
 {id:'qa-bag',item_name:'QA travel weekender bag',price_ngn:24500,category:'fashion',condition:'new',stock_qty:8,photo_urls:['http://fixture.test/fixture/bag.svg'],variants:[],stock_variants:[],attributes:[{label:'Material',value:'Canvas'}]},
 {id:'qa-stool',item_name:'QA wooden stool',price_ngn:12500,category:'home',condition:'new',stock_qty:0,photo_urls:[],variants:[],stock_variants:[],attributes:[],review_status:'pending_review'}
].map((l,i)=>({description:'Synthetic test product description, not a real offer.',seller_email:email,seller:{display_name:'QA Amana store',verified:false,rating_count:0},review_status:'approved',in_stock:i!==2,always_in_stock:false,...l}));
const orders=[
 ['qa-transit','QA travel weekender bag','shipped','paid','held',24500],
 ['qa-pending','QA smartphone · 256 GB','pending','unpaid','held',185000],
 ['qa-complete','QA woven backpack','arrived','paid','held',21000]
].map(([id,item_name,status,payment_status,payout_status,total_ngn])=>({id,item_name,status,payment_status,payout_status,total_ngn,order_type:'marketplace',email,seller_email:email,created_at:'2026-12-21 09:00:00',payout_amount_ngn:total_ngn*.95,delivery_zone:'katsina_metro',rider_status:status==='shipped'?'en_route':null,rider_status_updated_at:'2026-12-22 10:00:00'}));
const cart=[{listingId:'qa-phone',variantId:'qa-green',color:'Forest green',quantity:1},{listingId:'qa-bag',variantId:'',color:'',quantity:2}];
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.json':'application/json'};
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined,args:['--no-sandbox']});let total=0;
 const widths=(process.env.WIDTHS||'320,390,768,1440').split(',').map(Number);
 try{for(const width of widths){
   const pass=(v,msg)=>{assert.ok(v,width+' '+msg);console.log('PASS '+(++total)+' '+width+'px '+msg);};
   const ctx=await b.newContext({viewport:{width,height:920},serviceWorkers:'block',reducedMotion:'reduce'}),page=await ctx.newPage();page.setDefaultTimeout(8000);
   let writes=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',async route=>{
     const req=route.request(),u=new URL(req.url());if(u.origin!=='http://fixture.test')return route.abort();
     if(u.pathname.startsWith('/fixture/')){const phone=u.pathname.includes('phone');return route.fulfill({contentType:'image/svg+xml',body:phone?'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#e2e9e3"/><rect x="70" y="20" width="100" height="200" rx="17" fill="#1b4b40"/><rect x="76" y="26" width="88" height="187" rx="14" fill="#346858"/><circle cx="93" cy="47" r="11" fill="#112a25"/><circle cx="93" cy="72" r="11" fill="#112a25"/></svg>':'<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#f8eddf"/><rect x="26" y="75" width="188" height="130" rx="22" fill="#b98552"/><path d="M83 93V57q37-40 74 0v36" fill="none" stroke="#68432b" stroke-width="12"/><path d="M70 75v130m100-130v130" stroke="#80522f" stroke-width="12"/></svg>'});}
     if(u.pathname.startsWith('/api/')){
       if(req.method()!=='GET'){if(!u.pathname.includes('/events'))writes.push(req.method()+' '+u.pathname);return route.fulfill({json:{ok:true}});}
       if(u.pathname.startsWith('/api/listings/mine/'))return route.fulfill({json:{listings}});
       if(u.pathname==='/api/listings')return route.fulfill({json:{listings:listings.filter(l=>l.in_stock),pagination:{total:2,page:1,has_more:false}}});
       if(/^\/api\/listings\/qa-/.test(u.pathname)){const item=listings.find(l=>l.id===u.pathname.split('/').at(-1));if(item)return route.fulfill({json:{listing:item}});}
       if(u.pathname.startsWith('/api/orders/mine/')||u.pathname.startsWith('/api/orders/selling/'))return route.fulfill({json:{orders}});
       if(u.pathname.includes('/customers/')&&u.pathname.endsWith('/public'))return route.fulfill({json:{buyer:{displayName:'QA shopper',hasCustomDisplayName:true}}});
       if(u.pathname.includes('/application'))return route.fulfill({json:{applicationStatus:'approved'}});
       if(u.pathname.startsWith('/api/customers/'))return route.fulfill({json:{customer:{name:'QA shopper',phone:'08000000000',address:'QA fixture only',email}}});
       return route.fulfill({json:{listings:[],questions:[],offers:[],sales:[],orders:[],categories:[],sellers:[],messages:[],reviews:[],summary:{},application:null,unreadCount:0}});
     }
     const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))return route.abort();
     try{return await route.fulfill({body:await fs.readFile(f),contentType:mime[path.extname(f)]||'application/octet-stream'});}catch{return route.fulfill({status:404,body:''});}
   });
   await ctx.addInitScript(({email,token,cart})=>{localStorage.setItem('kasuwaramana_sessions_v1',JSON.stringify({[email]:{token}}));localStorage.setItem('kasuwaramana_last_email_v1',JSON.stringify({seller:email,buyer:email}));localStorage.setItem('kasuwaramana_cart_rows_v2',JSON.stringify(cart));},{email,token,cart});
   await page.goto('http://fixture.test/',{waitUntil:'domcontentloaded'});
   const isMobile=width<=780,account=()=>page.locator(isMobile?'#navProfileBtn':'#accountMenuToggle'),basket=()=>page.locator(isMobile?'#navCartBtn':'#cartToggle');
   async function capture(name,locator){
     if(!process.env.EVIDENCE_DIR)return;
     await fs.mkdir(process.env.EVIDENCE_DIR,{recursive:true});
     await locator.evaluate(e=>{document.documentElement.style.scrollBehavior='auto';document.body.style.scrollBehavior='auto';if(e.scrollHeight>e.clientHeight)e.scrollTop=0;window.scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-(innerWidth>780?146:88)));});
     await page.waitForTimeout(180);
     await page.screenshot({path:path.join(process.env.EVIDENCE_DIR,name+'-'+width+'.png'),animations:'disabled'});
   }
   async function fits(locator,label){pass(await locator.evaluate(e=>e.scrollWidth<=e.clientWidth+2),label+' no horizontal overflow');}
   await basket().click();const cartSection=page.locator('#cartSection'),rows=cartSection.locator('.cart-product-card');await rows.last().waitFor();pass(await rows.count()===2,'real cart rows render');await capture('cart',cartSection);await fits(cartSection,'cart');
   pass((await cartSection.locator('.cart-page-footer .amount').innerText()).includes('234,000'),'actual option prices and totals');
   const first=rows.first();await first.locator('[data-check]').click();
   pass((await cartSection.locator('.cart-page-footer .amount').innerText()).includes('49,000'),'individual selection works');
   await first.locator('[data-check]').click();await rows.last().locator('[data-step="1"]').click();pass((await cartSection.locator('.cart-page-footer .amount').innerText()).includes('258,500'),'quantity changes total');
   if(process.env.TEST_POLISHED==='1'){
     for(const [control,label] of [[first.locator('[data-check]'),'cart selection'],[rows.last().locator('[data-step="1"]'),'quantity increase'],[cartSection.locator('#cartList .cart-page-footer button').last(),'checkout']]){
       const box=await control.boundingBox();pass(box&&box.height>=43&&box.width>=43,label+' large touch target');
     }
   }
   // Verify a checkout dialog can open/close, without initiating an order or payment.
   if(process.env.TEST_POLISHED==='1'){
     const sellerTarget=await cartSection.locator('.ka-cart-seller-toggle').boundingBox();pass(sellerTarget&&sellerTarget.width>=43&&sellerTarget.height>=43,'seller group selector has labelled large hit area');
     pass((await cartSection.locator('.ka-cart-selection-summary').first().innerText()).includes('Forest green / 256 GB'),'exact selected option readable outside native control');
     pass((await cartSection.locator('.cart-page-footer .label').innerText()).includes('excludes delivery'),'subtotal explicitly excludes delivery');
     const group=cartSection.locator('[data-cart-seller]');await cartSection.locator('.ka-cart-seller-toggle').click();
     pass(await group.evaluate(n=>!n.checked),'seller group label changes native selection');await cartSection.locator('.ka-cart-seller-toggle').click();
     const remove=rows.last().locator('[data-remove]');await remove.scrollIntoViewIfNeeded();const rect=await remove.boundingBox();pass(rect&&rect.height>=43,'last cart line remove is accessible at scroll position');
     await page.evaluate(()=>toast.info('QA notification — no transaction',4000));
     await cartSection.locator('.cart-page-footer button').last().click();const modal=page.locator('#orderOverlay.open'),close=modal.getByRole('button',{name:'Close dialog'});await close.waitFor();
     const closeBox=await close.boundingBox();pass(closeBox&&closeBox.width>=43&&closeBox.height>=43,'checkout dialog close uses 44px hit area');
     pass(await close.evaluate(el=>{const r=el.getBoundingClientRect();return el===document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);}), 'toast does not intercept checkout close');
     await capture('checkout',modal);await close.click();pass(await modal.count()===0,'checkout dialog closes without purchase');
     await page.locator('#toast-container .toast').filter({hasText:'QA notification'}).waitFor({state:'hidden'});
   }
   await account().click();const hub=page.locator('#accountHubSection');await hub.waitFor();await capture('account',hub);await fits(hub,'account');
   pass(await hub.getByRole('button',{name:/My orders/i}).count()===1&&await hub.getByRole('button',{name:/My store/i}).count()===1&&await hub.getByRole('button',{name:/Help centre/i}).count()===1,'account navigation keeps original actions');
   await hub.getByRole('button',{name:/My orders/i}).click();const order=page.locator('#myOrdersSection');await order.locator('.ka-orders-card').first().waitFor();pass(await order.locator('.ka-orders-card').count()===3,'order centre shows real fixture records');await capture('orders',order);await fits(order,'orders');
   const search=order.getByRole('searchbox');await search.fill('weekender');pass(await order.locator('.ka-orders-card').count()===1,'order search preserved');await search.fill('');
   await account().click();await hub.getByRole('button',{name:/My store/i}).click();const store=page.locator('#myStoreSection');await store.locator('#kaListingStudio:not([hidden])').waitFor();
   pass(await store.locator('#kaInventoryDesk').isVisible()&&await store.locator('#kaListingStudio').isVisible(),'seller modules present');
   await capture('seller',store);await fits(store,'seller');
   await store.locator('#kaInventoryDesk').getByRole('button',{name:/1 Sold out/}).click();pass(await store.locator('#kaInventoryDesk li').count()===1,'real inventory filter preserved');await fits(store.locator('#kaInventoryDesk'),'inventory');
   await store.locator('#kaInventoryDesk summary').click();await capture('seller-expanded',store);
   pass(writes.length===0,'cart review, accounts and seller UI did not mutate a server');pass(errors.length===0,'no uncaught browser errors: '+errors);
   await ctx.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
