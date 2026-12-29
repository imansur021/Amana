/* Public seller mini-store, driven only by the existing public seller and review APIs. */
(function(global){
 'use strict';
 const U=global.KAItemUI,D=global.KADiscovery,K=global.KasuwarAmana,esc=U.esc;
 let state=null,request=0,detailOrigin=false,previousListing=null;
 const clean=v=>typeof v==='string'?v.trim():'';
 const count=v=>v!=null&&v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):null;
 const dateLabel=v=>{const d=new Date(v);return v&&!isNaN(d.getTime())?d.toLocaleDateString('en-NG',{month:'short',year:'numeric'}):'';};
 function metadata(s,listings){const sold=count(s.itemsSold),reviews=count(s.reviewCount),rating=s.avgRating!=null?Number(s.avgRating):NaN;return{title:clean(s.displayName)||'Marketplace seller',sold,reviews,rating:Number.isFinite(rating)&&rating>0&&rating<=5&&reviews>0?rating.toFixed(1):null,member:dateLabel(s.memberSince),verified:s.verified===true,products:listings.length};}
 function filterItems(list,q,category,stock,sort){let rows=list.filter(l=>(!category||l.category===category)&&(!stock||D.available(l)));if(clean(q))rows=global.KASearch.rank(rows,q,rows.length);if(sort==='price_asc')rows=D.sortByDisplayedPrice(rows);else if(sort==='price_desc')rows=D.sortByDisplayedPrice(rows,true);return rows;}
 function render(data){
   const host=document.getElementById('sellerProfileContent');if(!host||!state)return;
   const s=data.seller||{},listings=Array.isArray(data.listings)?data.listings.filter(l=>l&&typeof l.id==='string'):[],m=metadata(s,listings),logo=U.safeMedia(s.logoUrl);
   state.listings=listings;state.metadata=m;listings.filter(l=>Array.isArray(l.stock_variants)).forEach(global.cacheMarketItem);
   const categories=[...new Set(listings.map(l=>l.category).filter(Boolean))];
   const metric=(label,value)=>value==null?'':'<div><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span></div>';
   host.innerHTML='<section class="ka-store-hero"><div class="ka-store-hero-top"><span>SELLER STOREFRONT</span>'+(m.verified?'<span class="ka-store-verified">✓ Verified seller</span>':'')+'</div><div class="ka-store-ident"><span class="ka-store-avatar">'+(logo?'<img src="'+esc(logo)+'" alt="">':esc(m.title.slice(0,2).toUpperCase()))+'</span><div><h2>'+esc(m.title)+'</h2>'+(m.member?'<p>Member since '+esc(m.member)+'</p>':'')+'</div></div><div class="ka-store-metrics">'+metric('Listed products',m.products)+metric('Completed sales',m.sold)+metric('Seller rating',m.rating?'★ '+m.rating:'No rating yet')+metric('Reviews',m.reviews)+'</div></section>'+
     '<div class="ka-store-nav" role="group" aria-label="Store sections"><button type="button" data-store-tab="products" aria-pressed="true">Products</button><button type="button" data-store-tab="reviews" aria-pressed="false">Reviews'+(m.reviews!=null?' ('+m.reviews+')':'')+'</button><button type="button" data-compare-open>Compare selected</button></div>'+
     '<section id="kaStoreProducts"><div class="ka-store-tools"><label><span>Search this shop</span><input type="search" id="kaStoreQuery" placeholder="Name, colour, specs…" autocomplete="off"></label><label><span>Category</span><select id="kaStoreCategory"><option value="">All categories</option>'+categories.map(c=>'<option value="'+esc(c)+'">'+esc(K.categoryLabel(c))+'</option>').join('')+'</select></label><label><span>Sort</span><select id="kaStoreSort"><option value="">Store order</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></label><label class="ka-store-stock"><input type="checkbox" id="kaStoreInStock"> In stock only</label></div><div class="ka-store-results"><strong id="kaStoreResultCount" aria-live="polite"></strong><button type="button" id="kaStoreReset">Reset filters</button></div><div id="kaStoreGrid" class="ka-store-grid"></div></section><section id="kaStoreReviews" hidden></section>';
   for(const id of ['kaStoreQuery','kaStoreCategory','kaStoreSort','kaStoreInStock'])host.querySelector('#'+id).addEventListener(id==='kaStoreQuery'?'input':'change',renderProducts);
   host.querySelector('#kaStoreReset').addEventListener('click',()=>{host.querySelector('#kaStoreQuery').value='';host.querySelector('#kaStoreCategory').value='';host.querySelector('#kaStoreSort').value='';host.querySelector('#kaStoreInStock').checked=false;renderProducts();});
   host.querySelectorAll('[data-store-tab]').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.storeTab)));
   renderProducts();
 }
 function renderProducts(){
   const host=document.getElementById('sellerProfileContent');if(!state||!host.querySelector('#kaStoreGrid'))return;
   const rows=filterItems(state.listings,host.querySelector('#kaStoreQuery').value,host.querySelector('#kaStoreCategory').value,host.querySelector('#kaStoreInStock').checked,host.querySelector('#kaStoreSort').value);
   host.querySelector('#kaStoreResultCount').textContent=rows.length+' '+(rows.length===1?'product':'products');
   const grid=host.querySelector('#kaStoreGrid');
   grid.innerHTML=rows.length?rows.map(l=>{const pic=U.safePhotos(l.photo_urls).find(u=>! /\.(mp4|mov|webm)(\?|$)/i.test(u)),complete=Array.isArray(l.stock_variants),available=complete?U.availability(l,null):{tone:'neutral',label:'Check item stock'},saved=global.isSavedLocally(l.id);return '<article class="ka-store-card"><button type="button" class="ka-store-item-open" data-store-item="'+esc(l.id)+'"><div class="ka-store-photo">'+(pic?'<img src="'+esc(pic)+'" alt="" loading="lazy">':'<span>No photo provided</span>')+'<small class="ka-store-stock-badge '+esc(available.tone)+'">'+esc(available.label)+'</small></div><span class="ka-store-cond">'+esc(l.condition?K.conditionLabel(l.condition):K.categoryLabel(l.category))+'</span><h3>'+esc(l.item_name)+'</h3><strong>'+esc(complete?U.moneyDescription(l,null).price:'Base price · '+U.moneyDescription(l,null).price)+'</strong></button><div class="ka-store-card-actions">'+(complete?D.compareButton(l.id,'store'):'<small>Open to see options</small>')+'<button type="button" data-store-save="'+esc(l.id)+'" aria-label="'+(saved?'Remove from saved items':'Save this item')+'" aria-pressed="'+saved+'">'+(saved?'♥':'♡')+'</button></div></article>';}).join(''):'<p class="ka-store-empty">No matching shop items. Try clearing the filters.</p>';
   grid.querySelectorAll('[data-store-item]').forEach(b=>b.addEventListener('click',()=>openProduct(b.dataset.storeItem)));
   grid.querySelectorAll('[data-store-save]').forEach(b=>b.addEventListener('click',()=>global.toggleWishlist(b.dataset.storeSave,b)));
   D.updateToggles();
 }
 async function openProduct(id){const active=state;if(!active)return;const l=active.listings.find(x=>x.id===id);if(!l)return;
   if(Array.isArray(l.stock_variants)){global.cacheMarketItem(l);global.openListingDetail(id,true);return;}
   try{const r=await fetch(global.API_BASE+'/listings/'+encodeURIComponent(id),{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Listing unavailable');const data=await r.json();if(state!==active||document.getElementById('sellerProfileSection').style.display==='none')return;if(!data.listing||data.listing.id!==id||!Array.isArray(data.listing.stock_variants))throw Error('Item details unavailable');global.cacheMarketItem(data.listing);global.openListingDetail(id,true);}catch{global.toast?.error('Could not refresh this product. Please try again.');}
 }
 async function tab(name){
   const host=document.getElementById('sellerProfileContent');if(!state)return;
   host.querySelectorAll('[data-store-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.storeTab===name)));
   host.querySelector('#kaStoreProducts').hidden=name!=='products';const panel=host.querySelector('#kaStoreReviews');panel.hidden=name!=='reviews';if(name!=='reviews')return;
   const active=state;if(active.reviews){renderReviews(panel,active.reviews);return;}panel.innerHTML='<p class="ka-store-empty">Loading seller reviews…</p>';
   try{const r=await fetch(global.API_BASE+'/sellers/'+encodeURIComponent(active.email)+'/reviews',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Could not load reviews');const data=await r.json();if(state!==active)return;active.reviews=Array.isArray(data.reviews)?data.reviews:[];renderReviews(panel,active.reviews);}catch{if(state===active)panel.innerHTML='<p class="ka-store-empty">Could not load reviews. Switch back and retry.</p>';}
 }
 function renderReviews(panel,reviews){
   if(!reviews.length){panel.innerHTML='<p class="ka-store-empty">No public seller reviews yet.</p>';return;}
   panel.innerHTML='<h3 class="ka-store-review-heading">Public seller reviews</h3><p class="ka-fb-sub">Feedback about shopping with this seller, not ratings of a particular item.'+(reviews.length>=100?' Showing the latest 100.':'')+'</p><div class="ka-fb-controls"><label class="ka-fb-field"><span>Seller rating</span><select data-shop-star><option value="">All stars</option>'+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+n+' star'+(n===1?'':'s')+'</option>').join('')+'</select></label><label class="ka-fb-field"><span>Sort feedback</span><select data-shop-sort><option value="newest">Newest first</option><option value="highest">Highest first</option><option value="lowest">Lowest first</option></select></label><label class="ka-fb-check"><input type="checkbox" data-shop-written> With comments</label></div><p class="ka-fb-status" role="status"></p><div class="ka-fb-feed"></div><div class="ka-fb-pager"></div>';
   const star=panel.querySelector('[data-shop-star]'),sort=panel.querySelector('[data-shop-sort]'),written=panel.querySelector('[data-shop-written]');let limit=8;
   function draw(){const rows=reviews.filter(r=>Number.isInteger(Number(r.rating))&&Number(r.rating)>=1&&Number(r.rating)<=5&&(!star.value||Number(star.value)===Number(r.rating))&&(!written.checked||clean(r.comment))).sort((a,b)=>(sort.value==='highest'?b.rating-a.rating:sort.value==='lowest'?a.rating-b.rating:0)||String(b.created_at).localeCompare(String(a.created_at)));
      panel.querySelector('.ka-fb-status').textContent=rows.length?'Showing '+Math.min(limit,rows.length)+' of '+rows.length+' seller review'+(rows.length===1?'':'s'):'No seller reviews match these filters.';
      panel.querySelector('.ka-fb-feed').innerHTML=rows.slice(0,limit).map(r=>'<article class="ka-store-review"><strong>★ '+Number(r.rating).toFixed(1)+' / 5</strong><small>'+esc(dateLabel(r.created_at))+'</small>'+(clean(r.comment)?'<p>'+esc(r.comment)+'</p>':'<small>Rating only</small>')+'</article>').join('');
      const pager=panel.querySelector('.ka-fb-pager');pager.replaceChildren();if(rows.length>limit){const more=document.createElement('button');more.type='button';more.textContent='More seller reviews';more.onclick=()=>{limit+=8;draw();};pager.append(more);}
    }[star,sort,written].forEach(e=>e.onchange=()=>{limit=8;draw();});draw();
 }
 async function open(email){
   const section=document.getElementById('sellerProfileSection'),host=document.getElementById('sellerProfileContent'),detail=document.getElementById('listingDetailSection');previousListing=detail.style.display==='block'?detail.dataset.activeListing:null;
   global.hideMarketSidePanels();section.style.display='block';host.innerHTML='<p class="ka-store-empty">Loading shop…</p>';const token=++request;state={email,listings:[],reviews:null};
   try{const r=await fetch(global.API_BASE+'/sellers/'+encodeURIComponent(email),{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Could not load store');const data=await r.json();if(token!==request||section.style.display==='none')return;render(data);}
   catch{if(token===request&&section.style.display!=='none')host.innerHTML='<p class="ka-store-empty">Could not load this seller. Please go back and retry.</p>';}
 }
 function noteDetailOrigin(fromStore){detailOrigin=Boolean(fromStore);}
 function restore(){if(!detailOrigin||!state)return false;detailOrigin=false;document.getElementById('sellerProfileSection').style.display='block';D.updateToggles();return true;}
 function close(){request++;document.getElementById('sellerProfileSection').style.display='none';if(previousListing&&global.marketListingCache[previousListing]){const id=previousListing;previousListing=null;global.openListingDetail(id);}else document.getElementById('sellerSearchSection').style.display='block';}
 global.KAStore={metadata,filterItems,open,close,noteDetailOrigin,restore};
})(typeof window!=='undefined'?window:globalThis);
