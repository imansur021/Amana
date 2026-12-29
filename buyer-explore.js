/* Marketplace query tools: transparent budget/delivery matching, explicit local saved searches. */
(function(g){
'use strict';
const key='ka_buyer_saved_queries_v1',cap=8,deliveryChoices=['','nationwide','katsina_only'],sortChoices=['','newest','price_asc','price_desc'];
const conditionChoices=['new','like_new','good','fair'];
const niceDelivery={'nationwide':'Nationwide','katsina_only':'Katsina only'};
const clean=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
const n=s=>s==null||s===''?null:Number(s);
const amount=s=>{const value=n(s);return Number.isFinite(value)&&value>0?value:null;};
const budgetValue=s=>{const value=n(s);return Number.isFinite(value)&&value>=0?String(value):'';};
function normalize(state){
 const val=state&&typeof state==='object'?state:{};
 const rawQ=clean(val.q,120),q=rawQ.split(/\s+/u).slice(0,8).join(' ');
 const category=clean(val.category,60),sub=category?clean(val.subcategory,80):'';
 return {q,category,subcategory:sub,min:budgetValue(val.min),max:budgetValue(val.max),delivery:deliveryChoices.includes(val.delivery)?val.delivery:'',sort:sortChoices.includes(val.sort)?val.sort:'',condition:[...new Set(Array.isArray(val.condition)?val.condition.filter(c=>conditionChoices.includes(c)):[])].sort(),inStock:val.inStock===true};
}
function validState(s){return !(s.min&&s.max&&Number(s.min)>Number(s.max));}
function meaningful(s){return !!(s.q||s.category||s.min||s.max||s.delivery||s.sort||s.condition.length||s.inStock);}
function stateKey(s){return JSON.stringify(normalize(s));}
function matchingOptions(l,s){
 if(l?.in_stock===false)return[];
 const variants=Array.isArray(l?.stock_variants)?l.stock_variants:[];
 const lo=s.min===''?null:amount(s.min),hi=s.max===''?null:Number(s.max);
 if(variants.length){
   return variants.filter(v=>v&&v.id&&Number.isSafeInteger(Number(v.stock_qty))&&Number(v.stock_qty)>0)
   .map(v=>({v,price:amount(v.price_ngn??l.price_ngn)})).filter(o=>o.price!==null&&(lo===null||o.price>=lo)&&(hi===null||o.price<=hi));
 }
 const price=amount(l?.price_ngn);return price!==null&&(lo===null||price>=lo)&&(hi===null||price<=hi)?[{v:null,price}]:[];
}
function filter(items,s){
 let result=items.filter(l=>!s.delivery||l.delivery_area===s.delivery);
 if(s.min||s.max)result=result.filter(l=>matchingOptions(l,s).length);
 if((s.min||s.max)&&['price_asc','price_desc'].includes(s.sort)){result=result.slice().sort((a,b)=>{
    const floor=l=>Math.min(...matchingOptions(l,s).map(o=>o.price));
    return s.sort==='price_asc'?floor(a)-floor(b):floor(b)-floor(a);
 });}
 return result;
}
function describeState(s,labelFor){
 const out=[];
 if(s.q)out.push('“'+s.q+'”');if(s.category)out.push(labelFor('category',s.category));if(s.subcategory)out.push(labelFor('subcategory',s.subcategory));
 if(s.min||s.max)out.push((s.min?'₦'+Number(s.min).toLocaleString('en-NG'):'Any min')+' – '+(s.max?'₦'+Number(s.max).toLocaleString('en-NG'):'Any max'));
 if(s.delivery)out.push(niceDelivery[s.delivery]);if(s.condition.length)out.push(s.condition.map(c=>labelFor('condition',c)).join(', '));if(s.inStock)out.push('In stock');if(s.sort)out.push(s.sort==='newest'?'Newest first':s.sort==='price_asc'?'Price ↑':'Price ↓');
 return out.join(' · ');
}
function loadRecords(storage){try{
 const raw=JSON.parse(storage.getItem(key)||'[]');
 if(!Array.isArray(raw))return[];
 const records=[];for(const item of raw.slice(0,cap)){const state=normalize(item);if(meaningful(state)&&validState(state)&&!records.some(s=>stateKey(s)===stateKey(state)))records.push(state);}
 return records;
 }catch{return[];}}
if(typeof module!=='undefined'&&module.exports){module.exports={normalize,matchingOptions,filter,validState,meaningful,describeState,loadRecords,stateKey};return;}
const $=id=>document.getElementById(id),U=g.KAItemUI,esc=U.esc;
const getValue=id=>$(id)?.value||'';
let records=[],volatile=false,lastMatch=null,lastIDs=new Set();
function state(){const f=g.KAEnhancements.collectActiveFilters();return normalize({q:getValue('marketSearchInput'),category:g.selectedMarketCategory,subcategory:g.selectedMarketSubcategory,min:getValue('marketMinPrice'),max:getValue('marketMaxPrice'),delivery:getValue('kaExploreDelivery'),sort:f.sort,condition:f.condition,inStock:f.inStockOnly});}
function labelFor(type,value){const K=g.KasuwarAmana;return type==='category'?K.categoryLabel(value):type==='subcategory'?K.subcategoryLabel(value):K.conditionLabel(value);}
function notify(message){if($('kaExploreStatus'))$('kaExploreStatus').textContent=message;}
function persist(){try{if(records.length)localStorage.setItem(key,JSON.stringify(records));else localStorage.removeItem(key);}catch{volatile=true;}renderSaved();}
function newButton(label,cls,handler){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.addEventListener('click',handler);return b;}
function syncShortcuts(){
 const save=$('kaExploreSave'),saved=$('kaExploreSaved'),bar=save.closest('.ka-explore-bar');
 saved.hidden=!records.length;
 if(saved.hidden)saved.open=false;
 save.hidden=save.disabled;
 save.parentElement.hidden=save.disabled&&!$('kaExploreStatus').textContent;
 bar.hidden=save.parentElement.hidden&&saved.hidden&&$('kaExploreChips').hidden;
}
function renderSaved(){
 const list=$('kaExploreSavedList');if(!list)return;
 list.replaceChildren();
 records.forEach(s=>{
   const row=document.createElement('div');row.className='ka-explore-saved-row';
   row.append(newButton(describeState(s,labelFor),'ka-explore-recall',()=>applySearch(s)),newButton('Remove','ka-explore-delete',()=>{records=records.filter(x=>stateKey(x)!==stateKey(s));persist();notify('Saved search removed.');}));
   list.append(row);
 });
 $('kaExploreSavedCount').textContent=String(records.length);
 $('kaExploreClearSaved').hidden=!records.length;
 syncShortcuts();
 $('kaExploreSavedScope').textContent=volatile?'Your browser blocks storage; saved searches last only for this visit.':'Only searches you choose to save are retained on this browser. No alerts or account sync.';
 if(!records.length){const p=document.createElement('p');p.textContent='No saved searches yet.';list.append(p);}
}
function applySearch(s){
 clearTimeout(g.marketFilterDebounce);if(g.KASearch)g.KASearch.close();
 const categories=g.KasuwarAmana.CATEGORIES||[];
 const category=categories.some(c=>c.value===s.category)?s.category:'';
 const sub=category&&g.KasuwarAmana.subcategoriesFor(category).some(x=>x.value===s.subcategory)?s.subcategory:'';
 g.selectedMarketCategory=category;g.selectedMarketSubcategory=sub;
 $('marketSearchInput').value=s.q;$('marketMinPrice').value=s.min;$('marketMaxPrice').value=s.max;$('kaExploreDelivery').value=s.delivery;
 const panel=$('marketAdvancedFilters');if(!panel.dataset.built){panel.innerHTML=g.KAEnhancements.renderAdvancedFilters();panel.dataset.built='1';}
 $('kaSortSelect').value=s.sort;$('kaInStockOnly').checked=s.inStock;
 document.querySelectorAll('.ka-af-condition').forEach(el=>{el.checked=s.condition.includes(el.value);});
 g.renderMarketCategoryPills();g.renderMarketSubcategoryPills();g.KAEnhancements.renderActiveFilterTags(g.KAEnhancements.collectActiveFilters());
 g.switchTab('market');g.loadMarketplace();
 notify('Saved search restored. Results are being refreshed.');$('products').focus({preventScroll:true});
}
function updateChips(){
 const host=$('kaExploreChips');if(!host)return;
 const s=state();host.replaceChildren();
 const chip=(text,clear,isServer=true)=>{const b=newButton(text+' ×','ka-explore-chip',()=>{clear();if(isServer){if(g.KASearch)g.KASearch.close();g.handleMarketFilterChange();g.updateMarketHeading();}else g.KAEnhancements.applyAdvancedFilters();});b.setAttribute('aria-label','Remove filter: '+text);host.append(b);};
 if(s.q)chip('Search: '+s.q,()=>$('marketSearchInput').value='');
 if(s.category)chip(labelFor('category',s.category),()=>{g.selectedMarketCategory='';g.selectedMarketSubcategory='';g.renderMarketCategoryPills();g.renderMarketSubcategoryPills();});
 if(s.subcategory)chip(labelFor('subcategory',s.subcategory),()=>{g.selectedMarketSubcategory='';g.renderMarketSubcategoryPills();});
 if(s.min)chip('Min ₦'+Number(s.min).toLocaleString('en-NG'),()=>$('marketMinPrice').value='');
 if(s.max)chip('Max ₦'+Number(s.max).toLocaleString('en-NG'),()=>$('marketMaxPrice').value='');
 if(s.delivery)chip(niceDelivery[s.delivery],()=>$('kaExploreDelivery').value='');
 if(s.sort)chip(s.sort==='newest'?'Newest first':s.sort==='price_asc'?'Price ↑':'Price ↓',()=>$('kaSortSelect').value='',false);
 for(const c of s.condition)chip(labelFor('condition',c),()=>{document.querySelectorAll('.ka-af-condition').forEach(b=>{if(b.value===c)b.checked=false;});},false);
 if(s.inStock)chip('In stock',()=>$('kaInStockOnly').checked=false,false);
 host.hidden=!host.childElementCount;
 $('kaExploreSave').disabled=!meaningful(s)||!validState(s)||getValue('marketSearchInput').trim().length>120||getValue('marketSearchInput').trim().split(/\s+/u).length>8;
 syncShortcuts();
}
function apply(items){lastMatch=state();const lists=validState(lastMatch)?filter(items,lastMatch):[];lastIDs=new Set(lists.map(l=>l.id));return lists;}
function budgetInfo(l){const s=lastMatch;if(!s||!lastIDs.has(l.id)||!(s.min||s.max)||!Array.isArray(l.stock_variants)||!l.stock_variants.length)return [];return matchingOptions(l,s);}
function cardBudget(l){const rows=budgetInfo(l);return rows.length?'<span class="ka-explore-budget-card">'+rows.length+' budget-matching '+(rows.length===1?'option':'options')+'</span>':'';}
function detailBudget(l){const rows=budgetInfo(l);if(!rows.length)return '';return '<section class="ka-info-card ka-explore-budget-detail"><div class="ka-section-heading"><h4>Options in your search budget</h4><span>'+rows.length+' MATCHING</span></div><p>Check the details of each option before choosing. Prices shown exclude delivery.</p><ul>'+rows.map(o=>'<li><span>'+esc(U.attrEntries(o.v.attributes).map(([k,v])=>U.label(k)+': '+v).join(' · ')||'Listed option')+'</span><strong>'+esc(g.formatNGN(o.price))+'</strong></li>').join('')+'</ul></section>';}
function delivery(){return getValue('kaExploreDelivery');}
function clearDelivery(){if($('kaExploreDelivery'))$('kaExploreDelivery').value='';}
function init(){
 if(!$('kaExploreSavedList'))return;
 try{records=loadRecords(localStorage);}catch{records=[];volatile=true;}
 renderSaved();updateChips();
 $('kaExploreDelivery').addEventListener('change',()=>{g.handleMarketFilterChange();g.updateMarketHeading();});
 $('kaExploreSave').addEventListener('click',()=>{const s=state();if(!meaningful(s)||!validState(s)||$('kaExploreSave').disabled)return;records=[s,...records.filter(x=>stateKey(x)!==stateKey(s))].slice(0,cap);persist();$('kaExploreSaved').open=true;notify('Search saved '+(volatile?'for this visit.':'on this browser.'));});
 $('kaExploreClearSaved').addEventListener('click',()=>{records=[];persist();notify('Saved searches cleared.');});
}
g.KABuyerExplore={delivery,clearDelivery,updateChips,apply,cardBudget,detailBudget,clearResults:()=>{lastMatch=null;lastIDs.clear();}};
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',init);
})(typeof window!=='undefined'?window:globalThis);

