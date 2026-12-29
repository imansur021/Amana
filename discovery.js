/* Session-only comparison using public listing data already loaded by the marketplace. */
(function(global){
 'use strict';
 const U=global.KAItemUI,K=global.KasuwarAmana,esc=U.esc;
 const ids=[];let differencesOnly=false,returnFocus=null;
 const missing='Not provided';
 const clean=v=>typeof v==='string'?v.trim():typeof v==='number'&&Number.isFinite(v)?String(v):'';
 const listing=id=>Object.hasOwn(global.marketListingCache||{},id)?global.marketListingCache[id]:null;
 const selected=()=>ids.map(listing).filter(Boolean);
 function attributes(l){
   const vals=new Map();
   for(const [label,value] of U.specs(l)){const key=label.trim().toLowerCase();if(!vals.has(key))vals.set(key,{label,value});}
   // Treat actual variant axes as provided information, not missing specs.
   const axes=new Map();
   for(const variant of U.variants(l))for(const [raw,value] of U.attrEntries(variant.attributes)){
     const label=U.label(raw),key=label.toLowerCase(),records=axes.get(key)||{label,values:new Map()};
     const v=clean(value);if(v)records.values.set(v,Boolean(records.values.get(v)||U.stock(variant.stock_qty)>0));
     axes.set(key,records);
   }
   for(const [key,record] of axes)if(!vals.has(key)&&record.values.size)vals.set(key,{label:record.label,value:[...record.values].map(([v,inStock])=>v+(inStock?'':' (sold out)')).join(' / ')+' · options'});
   const visual=U.visualVariants(l),visualLabel=K.itemDetailSchemaFor(l.category,l.subcategory).variantLabel||'Style',visualKey=visualLabel.toLowerCase();
   if(visual.length&&!vals.has(visualKey)&&!(visualKey==='color'&&vals.has('colour')))vals.set(visualKey,{label:visualLabel,value:visual.map(x=>x.color).join(' / ')+' · styles'});
   return vals;
 }
 function optionSummary(l){
   const v=U.variants(l),visual=U.visualVariants(l);
   const groups=new Map();
   for(const row of v)for(const [key,value] of U.attrEntries(row.attributes)){
     const name=U.label(key),values=groups.get(name)||new Set();values.add(clean(value));groups.set(name,values);
   }
   const words=[...groups].map(([name,values])=>name+': '+[...values].filter(Boolean).join(', '));
   if(visual.length&&!groups.has('Colour'))words.unshift((K.itemDetailSchemaFor(l.category,l.subcategory).variantLabel||'Style')+': '+visual.map(x=>x.color).join(', '));
   return words.join(' · ');
 }
 function rows(items){
   const attrMaps=items.map(attributes),keys=new Map();
   for(const map of attrMaps)for(const [key,record] of map)if(!keys.has(key))keys.set(key,record.label);
   const fields=[
     ['Price',l=>U.moneyDescription(l,null).price],
     ['Availability',l=>U.availability(l,null).label],
     ['Condition',l=>clean(l.condition)?K.conditionLabel(l.condition):''],
     ['Category',l=>clean(l.category)?K.categoryLabel(l.category):''],
     ['Subcategory',l=>clean(l.subcategory)?K.subcategoryLabel(l.subcategory):''],
     ['Delivery area',l=>clean(l.delivery_area)?K.deliveryAreaLabel(l.delivery_area):''],
     ['Seller',l=>clean(l.seller?.display_name)],
     ['Seller verification',l=>l.seller?.verified===true?'Verified seller':'Not marked verified'],
     ['Seller reviews',l=>Number.isFinite(l.seller?.avg_rating)&&l.seller?.rating_count>0?l.seller.avg_rating.toFixed(1)+' / 5 ('+l.seller.rating_count+' reviews)':''],
     ['Listed choices',optionSummary]
   ].map(([label,get])=>({label,values:items.map(l=>clean(get(l))||missing)}));
   const specRows=[...keys].map(([key,label])=>({label,values:attrMaps.map(map=>map.get(key)?.value||missing)}));
   fields.splice(3,0,...specRows);
   return fields.map(row=>({...row,different:new Set(row.values.map(x=>String(x).trim().toLowerCase())).size>1}));
 }
 function priceFloor(l){const v=U.variants(l).filter(x=>U.stock(x.stock_qty)>0).map(x=>Number(x.price_ngn??l.price_ngn)).filter(n=>Number.isFinite(n)&&n>0);const base=Number(l.price_ngn);return v.length?Math.min(...v):Number.isFinite(base)&&base>0?base:null;}
 function available(l){return ['in','low'].includes(U.availability(l,null).tone);}
 function sortByDisplayedPrice(items,descending=false){return items.slice().sort((a,b)=>{const av=priceFloor(a),bv=priceFloor(b);if(av===null)return bv===null?0:1;if(bv===null)return -1;return descending?bv-av:av-bv;});}
 function compareButton(id,kind='card'){
   const compact=kind==='card',chosen=ids.includes(id);
   const label=global.KasuwaramanaI18n.t(chosen?'compare.selected':'compare.action');
   return '<button type="button" class="ka-compare-toggle '+(compact?'ka-compare-card':'ka-compare-detail')+'" data-compare-id="'+esc(id)+'" aria-pressed="'+chosen+'" aria-label="'+label+'" title="'+label+'">'+(compact?global.marketIcon('compare'):(chosen?'✓ ':'+ ')+label)+'</button>';
 }
 function updateToggles(){
   const t=global.KasuwaramanaI18n.t;
   document.querySelectorAll('[data-compare-id]').forEach(b=>{
     const chosen=ids.includes(b.dataset.compareId), label=t(chosen?'compare.selected':'compare.action');
     b.setAttribute('aria-pressed',String(chosen));b.setAttribute('aria-label',label);b.title=label;
     if(!b.classList.contains('ka-compare-card'))b.textContent=(chosen?'✓ ':'+ ')+label;
   });
   const shelf=document.getElementById('kaCompareShelf'),head=document.getElementById('kaCompareHead'),detail=document.getElementById('kaCompareDetailOpen');
   if(head){head.textContent=t('compare.action')+(ids.length?' ('+ids.length+')':'');head.hidden=head.disabled=ids.length===0;}
   if(detail){detail.hidden=ids.length===0;detail.textContent=t('compare.view')+' ('+ids.length+')';}
   if(shelf){shelf.hidden=!ids.length;shelf.querySelector('[data-compare-count]').textContent=t('compare.count',{count:ids.length});shelf.querySelector('[data-compare-open]').disabled=ids.length===0;shelf.querySelector('[data-compare-thumbs]').innerHTML=selected().map(l=>{const pic=U.safePhotos(l.photo_urls)[0];return '<span class="ka-compare-mini" title="'+esc(l.item_name)+'">'+(pic?'<img src="'+esc(pic)+'" alt="">':esc(clean(l.item_name).slice(0,2).toUpperCase()))+'</span>';}).join('');}
 }
 function toggle(id){
   if(!listing(id))return;const idx=ids.indexOf(id);
   if(idx>=0)ids.splice(idx,1);else if(ids.length<4)ids.push(id);else{global.toast?.error('Compare up to four products. Remove one to add another.');return;}
   updateToggles();if(document.getElementById('kaCompareDialog')?.open)renderDialog();
 }
 function clear(){ids.splice(0);updateToggles();if(document.getElementById('kaCompareDialog')?.open)renderDialog();}
 function suggestions(items,cache){if(items.length!==1)return[];const first=items[0];if(!first.category)return[];const exclude=new Set(items.map(l=>l.id));return Object.values(cache||{}).filter(l=>l&&typeof l.id==='string'&&!exclude.has(l.id)&&l.category===first.category&&(!first.subcategory||l.subcategory===first.subcategory)).slice(0,5);}
 function suggestionHtml(items){const candidates=suggestions(items,global.marketListingCache);if(!candidates.length)return '';return '<section class="ka-compare-suggestions"><div><strong>More in this category</strong><small>Products already loaded into the marketplace</small></div><div class="ka-compare-suggestion-row">'+candidates.map(l=>{const p=U.safePhotos(l.photo_urls)[0];return '<button type="button" data-compare-suggest="'+esc(l.id)+'"><span class="ka-suggestion-img">'+(p?'<img src="'+esc(p)+'" alt="">':'No photo')+'</span><span><b>'+esc(l.item_name)+'</b><small>'+esc(U.moneyDescription(l,null).price)+'</small></span><span class="ka-suggestion-plus" aria-hidden="true">+</span></button>';}).join('')+'</div></section>';}
 function renderDialog(){
   const d=document.getElementById('kaCompareDialog');if(!d)return;
   const items=selected(),host=d.querySelector('#kaCompareContent'),count=d.querySelector('#kaCompareCount');
   count.textContent=items.length+' of 4 products';
   const difference=d.querySelector('#kaDifferencesOnly');difference.checked=differencesOnly;difference.disabled=items.length<2;
   if(!items.length){host.innerHTML='<div class="ka-compare-empty"><b>Nothing to compare yet</b><p>Choose up to four products from the marketplace.</p></div>';return;}
   const all=rows(items),visible=differencesOnly&&items.length>1?all.filter(r=>r.different):all;
   const header=items.map(l=>{const pic=U.safePhotos(l.photo_urls)[0];return '<th scope="col"><div class="ka-compare-product">'+(pic?'<img src="'+esc(pic)+'" alt="">':'<div class="ka-compare-placeholder">No photo</div>')+'<b>'+esc(l.item_name)+'</b><button type="button" data-compare-view="'+esc(l.id)+'">View item</button><button type="button" class="ka-compare-remove" data-compare-remove="'+esc(l.id)+'" aria-label="Remove '+esc(l.item_name)+'">Remove</button></div></th>';}).join('');
   host.innerHTML=suggestionHtml(items)+'<p class="ka-compare-explain">'+(items.length<2?'Add another product to compare differences.':'Compare real listing information side by side. Swipe across to see every product.')+' Prices may vary by option; delivery is calculated separately.</p><div class="ka-compare-scroll" tabindex="0" aria-label="Scrollable comparison table"><table class="ka-compare-table"><thead><tr><th scope="col">Compare</th>'+header+'</tr></thead><tbody>'+visible.map(r=>'<tr'+(r.different?' class="ka-compare-different"':'')+'><th scope="row">'+esc(r.label)+'</th>'+r.values.map(v=>'<td'+(v===missing?' class="ka-compare-missing"':'')+'>'+esc(v)+'</td>').join('')+'</tr>').join('')+(visible.length?'':'<tr><td colspan="'+(items.length+1)+'">No differences in the information provided.</td></tr>')+'</tbody></table></div>';
   host.querySelectorAll('[data-compare-suggest]').forEach(b=>b.addEventListener('click',()=>{toggle(b.dataset.compareSuggest);d.querySelector('[data-compare-close]').focus();}));
   host.querySelectorAll('[data-compare-remove]').forEach(b=>b.addEventListener('click',()=>{toggle(b.dataset.compareRemove);d.querySelector('[data-compare-close]').focus();}));
   host.querySelectorAll('[data-compare-view]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.compareView;close(false);global.openListingDetail(id);}));
 }
 function close(restore=true){const d=document.getElementById('kaCompareDialog');if(!d?.open)return;d.close();if(restore&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
 function open(){const d=document.getElementById('kaCompareDialog');if(!d||d.open)return;returnFocus=document.activeElement;differencesOnly=false;renderDialog();d.showModal();d.querySelector('[data-compare-close]').focus();}
 function init(){
   document.addEventListener('click',e=>{const b=e.target.closest('[data-compare-id]');if(b){e.preventDefault();toggle(b.dataset.compareId);return;}if(e.target.closest('[data-compare-open]'))open();else if(e.target.closest('[data-compare-clear]'))clear();else if(e.target.closest('[data-compare-close]'))close();});
   const d=document.getElementById('kaCompareDialog');if(!d)return;
   d.querySelector('#kaDifferencesOnly').addEventListener('change',e=>{differencesOnly=e.target.checked;renderDialog();});
   d.addEventListener('cancel',e=>{e.preventDefault();close();});
   document.addEventListener('keydown',e=>{if(d.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}},true);
   updateToggles();
 }
 global.KADiscovery={rows,optionSummary,suggestions,priceFloor,available,sortByDisplayedPrice,compareButton,updateToggles,toggle,clear,open,close};
 if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',init);
})(typeof window!=='undefined'?window:globalThis);
