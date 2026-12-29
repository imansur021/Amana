/* Rich listing presentation, using only data supplied by the listing API.
   The existing server/cart validation remains authoritative. */
(function(global){
 'use strict';
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const asArray=v=>Array.isArray(v)?v:[];
 const text=v=>typeof v==='string'?v.trim():typeof v==='number'&&Number.isFinite(v)?String(v):'';
 const stock=v=>{if(v==null||v==='')return null;const n=Number(v);return Number.isSafeInteger(n)&&n>=0?n:null};
 const variants=l=>asArray(l?.stock_variants).filter(v=>v&&text(v.id));
 const visualVariants=l=>asArray(l?.variants).filter(v=>v&&text(v.color));
 const validPrice=v=>v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>0;
 const ngn=n=>global.formatNGN?global.formatNGN(Number(n)):'₦'+Number(n).toLocaleString('en-NG');
 const titleCase=v=>{const s=text(v).replace(/[_-]+/g,' '); return s? s[0].toUpperCase()+s.slice(1):'';};
 const label=k=>({color:'Colour',colour:'Colour',size:'Size',ram:'RAM',sku:'SKU',storage:'Storage',capacity:'Capacity',flavor:'Flavour',battery_health:'Battery health',model:'Model',material:'Material',type:'Type',style:'Style',scent:'Scent',volume:'Volume',weight:'Weight'})[text(k).toLowerCase()]||titleCase(k);
 function axisValues(l){const map=new Map();for(const v of variants(l)){for(const [k,value] of attrEntries(v.attributes)){if(!map.has(k))map.set(k,new Set());map.get(k).add(text(value));}}return [...map].filter(([,values])=>values.size>1).map(([key,values])=>[key,[...values]]);}
 function matchesFilters(v,filters){return Object.entries(filters||{}).every(([k,value])=>!value||text(v?.attributes?.[k])===value)}
 function filterHtml(l){const axes=axisValues(l);if(!axes.length)return '';return '<div class="ka-compare-filter"><div class="ka-filter-head"><strong>Find your combination</strong><button type="button" class="ka-clear-combo" data-combo-clear>Reset</button></div><div class="ka-filter-selects">'+axes.map(([key,values])=>'<label><span>'+esc(label(key))+'</span><select data-combo-axis="'+esc(key)+'" aria-label="Filter by '+esc(label(key))+'"><option value="">Any</option>'+values.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select></label>').join('')+'</div><div class="ka-filter-result" aria-live="polite"></div></div>';}
 function refreshFilters(l){const root=document.querySelector('#listingDetailContent .ka-variant-selector');if(!root)return;const filters=Object.fromEntries([...root.querySelectorAll('[data-combo-axis]')].map(el=>[el.dataset.comboAxis,el.value]));let visible=0, available=0;for(const btn of root.querySelectorAll('.ka-option-card')){const variant=variants(l).find(v=>v.id===btn.dataset.variantId),match=matchesFilters(variant,filters);btn.hidden=!match;if(!match&&btn.getAttribute('aria-pressed')==='true'){global.KAEnhancements.clearBuyerVariantSelection(l.id);global.onStockVariantSelected?.(l,null);}if(match){visible++;if(!btn.disabled)available++;}}const result=root.querySelector('.ka-filter-result');if(result)result.textContent=visible?available+' available · '+visible+' matching combination'+(visible===1?'':'s'):'No matching combinations. Try changing a filter.';}
 function bindFilters(l){const root=document.querySelector('#listingDetailContent .ka-variant-selector');if(!root)return;root.querySelectorAll('[data-combo-axis]').forEach(el=>el.addEventListener('change',()=>refreshFilters(l)));root.querySelector('[data-combo-clear]')?.addEventListener('click',()=>{root.querySelectorAll('[data-combo-axis]').forEach(el=>el.value='');refreshFilters(l);});refreshFilters(l);}
 function axisNames(l){const out=new Set();for(const v of variants(l)){for(const [k,val] of Object.entries(v.attributes||{})){if(text(k)&&text(val))out.add(k)}}return [...out].map(label);}
 function attrEntries(a){return a&&typeof a==='object'&&!Array.isArray(a)?Object.entries(a).filter(([k,v])=>text(k)&&text(v)).slice(0,10):[];}
 function specs(l){return asArray(l?.attributes).filter(a=>a&&text(a.label)&&text(a.value)).slice(0,20).map(a=>[text(a.label),text(a.value)])}
 function safeMedia(raw){if(typeof raw!=='string'||!/^https?:\/\//i.test(raw.trim()))return '';try{const u=new URL(raw.trim());if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return '';return u.href}catch{return ''}}
 function safePhotos(rows){return [...new Set(asArray(rows).map(p=>safeMedia(typeof p==='string'?p:p?.url)).filter(Boolean))].slice(0,20)}
 function findVisual(l,color){return visualVariants(l).find(v=>v.color===color)||null}
 function galleryPhotos(l,selectedColor,v){const own=safePhotos(v?.photo_urls); if(own.length)return own; const colored=safePhotos(findVisual(l,selectedColor)?.photos);return colored.length?colored:safePhotos(l?.photo_urls);}
 function galleryHtml(l,photos,saved){
   const pictures=safePhotos(photos), count=pictures.length, id=esc(l.id);
   const icon=n=>global.marketIcon?global.marketIcon(n):'';
   const hero='<div class="gallery-hero" id="galleryHero">'+(count?'<div class="gallery-track" id="galleryTrack">'+pictures.map((url,i)=>'<div class="gallery-slide"><img src="'+esc(url)+'" alt="'+esc(l.item_name)+' · photo '+(i+1)+'" loading="'+(i?'lazy':'eager')+'" data-slide="'+i+'"></div>').join('')+'</div>':'<div class="ka-photo-empty">'+icon('bag')+'<span>No product photos provided</span></div>')+
      (count?'<button type="button" class="ka-photo-expand" data-gallery-action="expand" aria-label="Enlarge photo">⛶ <span>View photos</span></button>':'')+
      (count>1?'<button type="button" class="ka-gallery-arrow ka-gallery-prev" data-gallery-action="prev" aria-label="Previous product photo">‹</button><button type="button" class="ka-gallery-arrow ka-gallery-next" data-gallery-action="next" aria-label="Next product photo">›</button>':'')+
      (count>1?'<span class="gallery-counter" id="galleryCounter">1 / '+count+'</span>':'')+
      '<button type="button" class="gallery-heart'+(saved?' saved':'')+'" id="galleryHeart" data-listing-id="'+id+'" data-gallery-action="save" aria-pressed="'+!!saved+'" aria-label="'+(saved?'Remove from saved items':'Save this item')+'">'+(icon('heart')||(saved?'♥':'♡'))+'</button>'+
      '<button type="button" class="gallery-share" data-gallery-action="share" aria-label="Copy link to this item">'+icon('share')+'</button>'+
      (count>1?'<div class="gallery-dots" id="galleryDots">'+pictures.map((_,i)=>'<span class="'+(i?'':'active')+'"></span>').join('')+'</div>':'')+'</div>';
   return hero+(count>1?'<div class="gallery-thumbs" id="galleryThumbs" aria-label="Product photos">'+pictures.map((u,i)=>'<button type="button" class="gallery-thumb'+(i?'':' active')+'" data-thumb-index="'+i+'" aria-label="View photo '+(i+1)+'"><img src="'+esc(u)+'" alt="" loading="lazy"></button>').join('')+'</div>':'');
 }
 function swatchesHtml(l,selected){const rows=visualVariants(l);if(!rows.length)return '';
   const schema=global.KasuwarAmana.itemDetailSchemaFor(l.category,l.subcategory), name=schema.variantLabel||'Colour';
   return '<section class="ka-option-block variant-swatch-row" data-variant-label="'+esc(name)+'" aria-label="Choose '+esc(name.toLowerCase())+'"><div class="ka-option-heading"><span>'+esc(name)+'</span><strong id="kaVisualSelection">'+esc(selected||'Choose one')+'</strong></div><p class="ka-option-help">Select a '+esc(name.toLowerCase())+' to view its photos and details.</p><div class="ka-swatch-grid" role="group">'+rows.map(v=>{const p=safePhotos(v.photos)[0],chosen=v.color===selected;return '<button type="button" class="variant-swatch-btn'+(chosen?' selected':'')+'" data-listing-id="'+esc(l.id)+'" data-color="'+esc(v.color)+'" aria-label="'+esc(v.color)+'" aria-pressed="'+chosen+'" onclick="selectVariantColor(this.dataset.listingId,this.dataset.color)"><span class="ka-swatch-preview">'+(p?'<img src="'+esc(p)+'" alt="" loading="lazy">':'<span>'+esc(v.color.slice(0,2).toUpperCase())+'</span>')+'</span><span class="ka-swatch-label">'+esc(v.color)+'</span><span class="ka-swatch-check" aria-hidden="true">✓</span></button>'}).join('')+'</div></section>';
 }
 function moneyDescription(l,v){
   if(v&&validPrice(v.price_ngn??l.price_ngn))return{price:ngn(v.price_ngn??l.price_ngn),caption:'Price for selected option'};
   const rows=variants(l).filter(x=>stock(x.stock_qty)>0).map(x=>x.price_ngn??l.price_ngn).filter(validPrice).map(Number);
   if(rows.length){const lo=Math.min(...rows),hi=Math.max(...rows);return{price:lo===hi?ngn(lo):ngn(lo)+' – '+ngn(hi),caption:lo===hi?'Price for available options':'Choose an option for the exact price'};}
   return{price:validPrice(l.price_ngn)?ngn(l.price_ngn):'Price not provided',caption:variants(l).length?'Currently no purchasable options':''};
 }
 function availability(l,v){
   if(l.in_stock===false)return{tone:'out',label:'Sold out',detail:'Currently unavailable'};
   if(v){const n=stock(v.stock_qty);return n==null?{tone:'neutral',label:'Stock not specified',detail:'Ask the seller'}:n===0?{tone:'out',label:'Sold out',detail:'Choose another option'}:{tone:n<=3?'low':'in',label:n+' in stock',detail:'For this option'};}
   const rows=variants(l);
   if(rows.length){const n=rows.filter(x=>stock(x.stock_qty)>0).length;return n?{tone:'in',label:n+' available '+(n===1?'option':'options'),detail:'Select an option to see stock'}:{tone:'out',label:'Sold out',detail:'No available options'};}
   if(l.always_in_stock===true||l.always_in_stock===1)return{tone:'in',label:'In stock',detail:'Seller-managed availability'};
   const count=stock(l.stock_qty);
   if(count===0)return{tone:'out',label:'Sold out',detail:'Currently unavailable'};
   if(count!=null)return{tone:count<=3?'low':'in',label:count+' in stock',detail:'Listing quantity'};
   if(l.in_stock===true)return{tone:'in',label:'In stock',detail:'Quantity not specified'};
   return{tone:'neutral',label:'Ask seller',detail:'Stock not specified'};
 }
 function availabilityHtml(l,v){const a=availability(l,v);return '<span class="ka-availability '+a.tone+'"><i></i><strong>'+esc(a.label)+'</strong></span><small>'+esc(a.detail)+'</small>'}
 function summaryHtml(l){
   const K=global.KasuwarAmana, facts=[];
   if(text(l.condition))facts.push(['tag','Condition',K.conditionLabel(l.condition)]);
   if(text(l.category))facts.push(['grid','Category',l.subcategory?K.subcategoryLabel(l.subcategory):K.categoryLabel(l.category)]);
   if(text(l.delivery_area))facts.push(['location','Delivery area',K.deliveryAreaLabel(l.delivery_area)]);
   const info=specs(l);
   for(const [k,v] of info.slice(0,3))if(!facts.some(x=>x[1].toLowerCase()===k.toLowerCase()))facts.push(['package',k,v]);
   if(!facts.length)return '';
   return '<section class="ka-info-card ka-item-overview" aria-label="Item highlights"><div class="ka-section-heading"><h4>At a glance</h4><span>LISTING INFORMATION</span></div><div class="ka-fact-grid">'+facts.map(([ico,k,v])=>'<div class="ka-fact"><span class="ka-fact-icon">'+(global.marketIcon?global.marketIcon(ico):'')+'</span><div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div></div>').join('')+'</div></section>';
 }
 function specHtml(l){const a=specs(l);if(!a.length)return '';return '<section class="ka-info-card ka-spec-card"><div class="ka-section-heading"><h4>Specifications</h4><span>'+a.length+' PROVIDED</span></div><dl class="ka-spec-list">'+a.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl><p class="ka-spec-note">Details provided by the seller. Ask the seller if you need more information.</p></section>';}
 function selectedInfoHtml(v,color,axis){const entries=attrEntries(v?.attributes);if(color&&!entries.some(([k,val])=>text(k).toLowerCase()==='color'&&val===color))entries.unshift([axis||'Colour',color]);return entries.length?'<div class="ka-choice-summary"><span>YOUR SELECTION</span><div>'+entries.map(([k,val])=>'<span class="ka-choice-tag"><small>'+esc(label(k))+'</small><b>'+esc(val)+'</b></span>').join('')+'</div></div>':''}
 function renderPrice(l,v){const m=moneyDescription(l,v);return '<div class="ka-price-panel"><div><small class="ka-price-eyebrow">ITEM PRICE</small><div class="listing-detail-price">'+esc(m.price)+'</div><span id="kaItemPriceCaption" class="ka-price-caption">'+esc(m.caption)+'</span></div><div class="ka-item-availability" id="kaItemAvailability" aria-live="polite">'+availabilityHtml(l,v)+'</div></div>'}
 function quantityHtml(){return '<section class="ka-quantity-panel" id="kaItemQuantity" data-quantity="1" aria-label="Purchase quantity"><div><strong>Quantity</strong><small id="kaQuantityHint">Choose your options first</small></div><div class="ka-quantity-stepper"><button type="button" data-qty-step="-1" aria-label="Decrease item quantity" disabled>−</button><output id="kaQuantityValue" aria-live="polite">1</output><button type="button" data-qty-step="1" aria-label="Increase item quantity" disabled>+</button></div><div class="ka-quantity-total"><span>Item subtotal</span><strong id="kaQuantitySubtotal">—</strong><small>Delivery calculated at checkout</small></div></section>';}
 function getQuantity(){const n=Number(document.getElementById('kaItemQuantity')?.dataset.quantity);return Number.isSafeInteger(n)&&n>0?n:1;}
 function refreshQuantity(l,v,color,step=0){const root=document.getElementById('kaItemQuantity');if(!root||!global.checkoutItem)return;const line=global.checkoutItem(l.id,1,color,v?.id);const ready=line&&!line.warning;const limit=ready?line.limit:1;const qty=Math.max(1,Math.min(limit,getQuantity()+step));root.dataset.quantity=String(qty);root.querySelector('#kaQuantityValue').textContent=qty;root.querySelector('#kaQuantityHint').textContent=ready?'Up to '+limit+' per purchase':line?.warning||'Choose your options first';root.querySelector('#kaQuantitySubtotal').textContent=ready?ngn(line.price*qty):'—';root.querySelector('[data-qty-step="-1"]').disabled=!ready||qty<=1;root.querySelector('[data-qty-step="1"]').disabled=!ready||qty>=limit;}
 function refreshDynamic(l,v,color){const m=moneyDescription(l,v);document.querySelectorAll('#listingDetailContent .listing-detail-price,#stickyPriceBar .price').forEach(el=>el.textContent=m.price);const pc=document.getElementById('kaItemPriceCaption');if(pc)pc.textContent=m.caption;const a=document.getElementById('kaItemAvailability');if(a)a.innerHTML=availabilityHtml(l,v);const summary=document.getElementById('kaSelectedInfo');if(summary)summary.innerHTML=selectedInfoHtml(v,color,global.KasuwarAmana.itemDetailSchemaFor(l.category,l.subcategory).variantLabel);refreshQuantity(l,v,color);}
 function sellerPreview(rows,styles,axis){const el=document.getElementById('kaSellerInfoPreview');if(!el)return; const a=specs({attributes:rows}),vs=asArray(styles).filter(x=>text(x.color));el.innerHTML='<div class="ka-section-heading"><h4>Buyer preview</h4><span>'+a.length+' DETAIL'+(a.length===1?'':'S')+'</span></div>'+
    (a.length?'<dl class="ka-spec-list">'+a.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'<p class="ka-preview-empty">Complete a detail above to see it here. Empty fields are never published.</p>')+
    (vs.length?'<div class="ka-seller-preview-styles"><small>'+esc(axis||'Style')+' options — add a photo to publish each</small>'+vs.map(v=>'<span>'+esc(v.color)+'</span>').join('')+'</div>':'');}
 global.KAItemUI={esc,stock,quantityHtml,getQuantity,refreshQuantity,axisValues,matchesFilters,filterHtml,refreshFilters,bindFilters,variants,visualVariants,label,axisNames,attrEntries,specs,safeMedia,safePhotos,galleryPhotos,galleryHtml,swatchesHtml,moneyDescription,availability,summaryHtml,specHtml,selectedInfoHtml,renderPrice,refreshDynamic,sellerPreview};
})(typeof window!=='undefined'?window:globalThis);
