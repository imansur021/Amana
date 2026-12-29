/* Smart discovery: use the same ranked catalog response already fetched
   by the storefront. No second typeahead request or new tracking. Cached
   local category and typo suggestions remain available while loading. */
(function(global){
 'use strict';
 const U=global.KAItemUI,K=global.KasuwarAmana,D=global.KADiscovery,esc=U.esc;
 const MAX_INDEX=300,index=new Map(),history=[];
 const aliases={
   fashion:['tufafi','dress','clothes','clothing','shoes','takalma','bag','jaka','hula','kaftan'],
   electronics:['lantarki','electronics','gadget','phone','waya','computer','laptop'],
   vehicles:['motoci','mota','car','vehicle','motorcycle','motorbike','babur'],
   food:['abinci','food','snack','rice','shinkafa','spices'],
   home:['gida','kitchen','furniture','home','kayan gida'],
   beauty:['kwalliya','turare','perfume','fragrance','cosmetic','skincare'],
   baby_kids:['yara','jarirai','kids','baby'],
   sports_outdoors:['wasanni','sport','football','kwallo'],
   books_hobbies:['littattafai','littafi','book','music'],
   services:['ayyuka','service'],
   building_construction:['gini','construction','building'],
   agriculture:['noma','farming','farm','agriculture'],
   real_estate:['gidaje','filaye','land','house','property'],
   phone_accessories:['phone case','charger','power bank','earphone','phone accessory','cable'],
   mobile_phones:['waya','wayoyin hannu','phone','smartphone','mobile','cellphone'],
   laptops_computers:['kwamfuta','computer','laptop','desktop'],
   mens_clothing:['tufafin maza','mens wear','kaftan'],womens_clothing:['tufafin mata','womens wear','dress'],
   shoes:['takalma','shoe','shoes','sneaker'],bags_accessories:['jaka','jakunkuna','handbag','bag']
 };
 function normalize(v){return String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ɓ/g,'b').replace(/ɗ/g,'d').replace(/ƙ/g,'k').replace(/ƴ/g,'y').replace(/([0-9])([a-z])/g,'$1 $2').replace(/[^a-z0-9]+/g,' ').trim();}
 function words(s){return normalize(s).split(' ').filter(Boolean).slice(0,14);}
 function distanceOne(a,b){if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;if(a.length===b.length){let n=0,first=-1,last=-1;for(let i=0;i<a.length;i++)if(a[i]!==b[i]){n++;if(first<0)first=i;last=i;}return n===1||(n===2&&last===first+1&&a[first]===b[last]&&a[last]===b[first]);}if(a.length>b.length)[a,b]=[b,a];let i=0,j=0,miss=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;}else{if(++miss>1)return false;j++;}}return true;}
 function tokenScore(q,hay){let best=0;for(const t of hay){if(q===t)return 12;if(t.startsWith(q)&&q.length>=2)best=Math.max(best,8);else if(q.length>=4&&t.length>=4&&/^[a-z]+$/.test(q)&&/^[a-z]+$/.test(t)&&distanceOne(q,t))best=Math.max(best,4);}return best;}
 function textForCategory(c){return [c.label,c.label_ha,...(aliases[c.value]||[])].join(' ');}
 function productIndex(l){
   const cats=K.CATEGORIES.find(c=>c.value===l.category),sub=(K.SUBCATEGORIES[l.category]||[]).find(c=>c.value===l.subcategory);
   const detail=[...U.specs(l).flat(),...U.variants(l).flatMap(v=>U.attrEntries(v.attributes).flat()),...U.visualVariants(l).map(v=>v.color)];
   return {name:words(l.item_name),all:words([l.item_name,l.seller?.display_name,cats?.label,cats?.label_ha,sub?.label,sub?.label_ha].join(' ')).concat(words((aliases[l.category]||[]).join(' ')),words((aliases[l.subcategory]||[]).join(' ')),normalize(detail.join(' ')).split(' ').filter(Boolean).slice(0,100))};
 }
 function rank(products,query,max=6){const q=words(query);if(!q.length)return[];return products.filter(l=>l&&typeof l.id==='string').map(l=>{const d=productIndex(l);let score=0;for(const token of q){const name=tokenScore(token,d.name),all=tokenScore(token,d.all);if(!all&&!name)return {l,score:-1};score+=Math.max(name*3,all);}if(normalize(l.item_name).includes(normalize(query)))score+=35;return{l,score};}).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||Number(D.available(b.l))-Number(D.available(a.l))).slice(0,max).map(r=>r.l);}
 function categoryMatches(query){const q=words(query);if(!q.length)return[];const options=[];for(const c of K.CATEGORIES){options.push({category:c.value,subcategory:'',label:c.label,localized:c.label_ha,text:textForCategory(c)});for(const sub of K.SUBCATEGORIES[c.value]||[])options.push({category:c.value,subcategory:sub.value,label:sub.label,localized:sub.label_ha,text:textForCategory(sub)});}
   return options.map(o=>{const tokens=normalize(o.text).split(' ');const scores=q.map(t=>tokenScore(t,tokens));return {o,score:scores.every(Boolean)?scores.reduce((a,b)=>a+b,0)+(normalize(o.label)===normalize(query)||normalize(o.localized)===normalize(query)?30:0)+(o.subcategory?1:0):-1};}).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(r=>r.o);
 }
 function remember(listings){for(const l of listings||[]){if(!l||typeof l.id!=='string')continue;index.delete(l.id);index.set(l.id,l);}while(index.size>MAX_INDEX)index.delete(index.keys().next().value);if(canRefresh())render();}
 function rememberQuery(q){q=String(q||'').trim().slice(0,140);if(!q)return;const existing=history.findIndex(x=>normalize(x)===normalize(q));if(existing>=0)history.splice(existing,1);history.unshift(q);history.splice(6);}
 let input,popup,options=[],active=-1,openToken=0;
 let catalog={query:'',rows:[],ready:false};
 function canRefresh(){return !!(input&&popup&&!popup.hidden&&document.activeElement===input&&active<0);}
 function clearCatalog(){catalog={query:'',rows:[],ready:false};if(canRefresh())render();}
 function noteCatalog(query,rows,unavailable=false){catalog={query:String(query||'').trim(),rows:(Array.isArray(rows)?rows:[]).filter(x=>x&&typeof x.id==='string').slice(0,6),ready:true,unavailable};if(canRefresh())render();}
 function suggestionGroups(query,cached,catalogRows,ready,max=6){
   const seen=new Set(),top=[],local=[];
   function add(list,out){for(const x of list){if(!x||typeof x.id!=='string'||seen.has(x.id))continue;seen.add(x.id);out.push(x);if(top.length+local.length===max)break;}}
   if(ready)add(catalogRows,top);
   if(top.length<max)add(rank(cached,query,max),local);
   return {top,local};
 }

 function fullSearch(q){openToken++;input.value=q;rememberQuery(q);close();global.switchTab('market');clearTimeout(global.marketFilterDebounce);global.loadMarketplace();input.blur();global.scrollToId('products');}
 function categorySearch(c){openToken++;input.value='';close();global.switchTab('market');global.selectedMarketCategory=c.category;global.selectedMarketSubcategory=c.subcategory;global.renderMarketCategoryPills();global.renderMarketSubcategoryPills();clearTimeout(global.marketFilterDebounce);global.loadMarketplace();input.blur();global.scrollToId('products');}
 async function openItem(id){const selected=index.get(id)||global.marketListingCache?.[id];if(!selected)return;const token=++openToken;rememberQuery(input.value);close();input.blur();try{
     const res=await fetch(global.API_BASE+'/listings/'+encodeURIComponent(id),{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('Unavailable');const data=await res.json();if(!data.listing||data.listing.id!==id)throw Error('Unavailable');if(token!==openToken)return;global.cacheMarketItem(data.listing);index.set(id,data.listing);global.switchTab('market');global.openListingDetail(id);
   }catch{if(token===openToken)global.toast?.error('Could not refresh this listing. Try it again from the marketplace.');}
 }
 function optionHTML(o,i){let heading,sub,media='';
   if(o.kind==='product'){const l=o.listing,p=U.safePhotos(l.photo_urls)[0];heading=l.item_name;sub=U.moneyDescription(l,null).price+' · '+(l.seller?.display_name||K.categoryLabel(l.category));media='<span class="ka-search-thumb">'+(p?'<img src="'+esc(p)+'" alt="">':'<svg class="ka-icon" aria-hidden="true"><use href="assets/icons.svg#bag"/></svg>')+'</span>';}
   else if(o.kind==='category'){heading=o.value.label;sub=o.value.localized||'Browse category';media='<span class="ka-search-symbol">↗</span>';}
   else {heading=o.value;sub=o.kind==='history'?'Recent search':'Search the marketplace';media='<span class="ka-search-symbol">'+(o.kind==='history'?'◷':'⌕')+'</span>';}
   return '<div role="option" id="kaSearchOption'+i+'" data-search-option="'+i+'" aria-selected="false" class="ka-search-option">'+media+'<span class="ka-search-option-text"><strong>'+esc(heading)+'</strong><small>'+esc(sub)+'</small></span><span aria-hidden="true" class="ka-search-forward">›</span></div>';
 }
 function render(){if(!popup||!input)return;const query=input.value.trim();options=[];active=-1;let html='';
   if(query){
     const cats=categoryMatches(query),ready=catalog.ready&&catalog.query===query;
     const groups=suggestionGroups(query,[...index.values()],catalog.rows,ready);
     if(groups.top.length){html+='<div class="ka-search-group" data-catalog-suggestions>Catalog matches · current filters</div>';groups.top.forEach(listing=>{const o={kind:'product',listing};html+=optionHTML(o,options.push(o)-1);});}
     if(cats.length){html+='<div class="ka-search-group">Browse categories</div>';cats.forEach(value=>{const o={kind:'category',value};html+=optionHTML(o,options.push(o)-1);});}
     if(groups.local.length){html+='<div class="ka-search-group">Related previously loaded · may differ from filters</div>';groups.local.forEach(listing=>{const o={kind:'product',listing};html+=optionHTML(o,options.push(o)-1);});}
     if(!ready&&query.length<=120&&query.split(/\s+/u).length<=8)html+='<p class="ka-search-empty" data-catalog-search-wait>Searching the current catalog…</p>';
     else if(ready&&catalog.unavailable)html+='<p class="ka-search-empty">Catalog results unavailable. Previously loaded suggestions only.</p>';else if(ready&&!groups.top.length)html+='<p class="ka-search-empty">No catalog matches with these filters.</p>';
    const o={kind:'search',value:query};html+=optionHTML(o,options.push(o)-1);
   }else{
     if(history.length){html+='<div class="ka-search-group">Recent searches · this visit</div>';history.forEach(value=>{const o={kind:'history',value};html+=optionHTML(o,options.push(o)-1);});}
     html+='<div class="ka-search-group">Explore categories</div>';K.CATEGORIES.slice(0,5).forEach(c=>{const o={kind:'category',value:{category:c.value,subcategory:'',label:c.label,localized:c.label_ha}};html+=optionHTML(o,options.push(o)-1);});
   }
   popup.innerHTML=html;popup.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');document.getElementById('kaSearchHistoryClear').hidden=!history.length;
 }
 function close(){if(!popup)return;popup.hidden=true;document.getElementById('kaSearchHistoryClear').hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
 function select(i){const o=options[i];if(!o)return;if(o.kind==='product')openItem(o.listing.id);else if(o.kind==='category')categorySearch(o.value);else fullSearch(o.value);}
 function move(delta){if(popup.hidden)render();if(!options.length)return;active=active<0?(delta>0?0:options.length-1):(active+delta+options.length)%options.length;popup.querySelectorAll('[role=option]').forEach((el,i)=>el.setAttribute('aria-selected',String(i===active)));const row=document.getElementById('kaSearchOption'+active);input.setAttribute('aria-activedescendant',row.id);row.scrollIntoView({block:'nearest'});}
 function renderMatches(){const host=document.getElementById('kaSmartMatches'),query=document.getElementById('marketSearchInput').value.trim();if(!host)return;const f=global.KAEnhancements.collectActiveFilters(),filtered=global.selectedMarketCategory||global.selectedMarketSubcategory||document.getElementById('marketMinPrice').value||document.getElementById('marketMaxPrice').value||f.condition.length||f.inStockOnly;
   const matches=query&&!filtered&&!(global.lastMarketListings||[]).length?rank([...index.values()],query):[];host.hidden=!matches.length;if(host.hidden)return;
   host.querySelector('.ka-continue-row').innerHTML=matches.map(l=>{const p=U.safePhotos(l.photo_urls)[0];return '<button type="button" data-smart-match="'+esc(l.id)+'"><span>'+(p?'<img src="'+esc(p)+'" alt="">':'No photo')+'</span><b>'+esc(l.item_name)+'</b><small>'+esc(U.moneyDescription(l,null).price)+'</small></button>';}).join('');host.querySelectorAll('[data-smart-match]').forEach(b=>b.addEventListener('click',()=>openItem(b.dataset.smartMatch)));
 }
 function renderHub(){renderMatches();const host=document.getElementById('kaContinueShopping');if(!host)return;const query=document.getElementById('marketSearchInput').value.trim();const recent=(global.recentItemIds||[]).map(id=>global.marketListingCache?.[id]).filter(Boolean).slice(0,8);host.hidden=!!query||!!global.selectedMarketCategory||!recent.length;if(host.hidden)return;host.querySelector('.ka-continue-row').innerHTML=recent.map(l=>{const p=U.safePhotos(l.photo_urls)[0];return '<button type="button" data-continue-id="'+esc(l.id)+'"><span>'+(p?'<img src="'+esc(p)+'" alt="">':'No photo')+'</span><b>'+esc(l.item_name)+'</b><small>'+esc(U.moneyDescription(l,null).price)+'</small></button>';}).join('');host.querySelectorAll('[data-continue-id]').forEach(b=>b.addEventListener('click',()=>openItem(b.dataset.continueId)));}
 function init(){input=document.getElementById('marketSearchInput');popup=document.getElementById('kaSearchOptions');if(!input||!popup)return;
   input.addEventListener('focus',render);input.addEventListener('input',()=>{openToken++;catalog={query:'',rows:[],ready:false};render();});
   input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();move(1);}else if(e.key==='ArrowUp'){e.preventDefault();move(-1);}else if(e.key==='Enter'&&!popup.hidden&&active>=0){e.preventDefault();select(active);}else if(e.key==='Escape'&&!popup.hidden){e.preventDefault();e.stopPropagation();close();}});
   input.addEventListener('blur',()=>setTimeout(()=>{if(!document.getElementById('storeSearch').contains(document.activeElement))close();},100));
   popup.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault();});popup.addEventListener('click',e=>{const row=e.target.closest('[data-search-option]');if(row)select(Number(row.dataset.searchOption));});
   document.addEventListener('pointerdown',e=>{if(!e.target.closest('#storeSearch'))close();});
   document.getElementById('storeSearch').addEventListener('submit',()=>{openToken++;rememberQuery(input.value);close();},true);
   document.getElementById('kaSearchHistoryClear').addEventListener('click',()=>{history.splice(0);input.focus();render();});
   document.getElementById('kaContinueClear').addEventListener('click',()=>{global.recentItemIds=[];renderHub();});
 }
 global.KASearch={normalize,distanceOne,tokenScore,rank,categoryMatches,remember,renderHub,rememberQuery,close,noteCatalog,clearCatalog,suggestionGroups};
 if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',init);
})(typeof window!=='undefined'?window:globalThis);
