/* Bounded, user-triggered catalog loading with stale-response/duplicate protection. */
(function(g){
'use strict';
const PAGE_SIZE=24;
function create(){
 let epoch=0,items=[],seen=new Set(),base='',requests=new Set(),next=null,busy=false,paged=false;
 function clear(){epoch++;items=[];seen=new Set();base='';requests=new Set();next=null;busy=false;paged=false;}
 function append(rows){for(const row of Array.isArray(rows)?rows:[]){if(!row||typeof row.id!=='string'||!row.id||seen.has(row.id))continue;seen.add(row.id);items.push(row);}}
 function nextFrom(data){const m=data?.pagination;paged=!!m&&typeof m.hasMore==='boolean';const v=m?.nextCursor;next=paged&&m.hasMore&&typeof v==='string'&&v.length>0&&v.length<=512&&!requests.has(v)?v:null;}
 function begin(url,data){clear();base=url;append(data?.listings);nextFrom(data);return items.slice();}
 function more(){if(busy||!next)return null;busy=true;return{epoch,cursor:next,url:base+'&cursor='+encodeURIComponent(next)};}
 function finish(request,data){if(!request||request.epoch!==epoch||request.cursor!==next||!busy)return null;requests.add(request.cursor);busy=false;append(data?.listings);nextFrom(data);return items.slice();}
 function fail(request){if(!request||request.epoch!==epoch||request.cursor!==next||!busy)return false;busy=false;return true;}
 function state(){return{paged,busy,hasMore:!!next,count:items.length};}
 return{clear,begin,more,finish,fail,state};
}
if(typeof module!=='undefined'&&module.exports){module.exports={create,PAGE_SIZE};return;}
const pager=create(),el=id=>document.getElementById(id);
function update(status){
 const s=pager.state(),wrap=el('kaCatalogPager'),btn=el('kaMoreProducts'),text=el('kaMoreStatus'),count=el('marketResultCount');
 if(!wrap)return;
 const hadFocus=document.activeElement===btn;
 wrap.hidden=!s.paged||(!s.hasMore&&s.count<=PAGE_SIZE);
 btn.hidden=!s.hasMore&&!s.busy;
 const t=g.KasuwaramanaI18n.t;
 btn.disabled=s.busy||!s.hasMore;btn.textContent=t(s.busy?'catalog.loading':s.hasMore?'catalog.more':'catalog.complete');
 const loaded=t('catalog.loaded',{count:s.count}),suffix=' · '+t(s.hasMore?'catalog.available':'catalog.end');
 text.textContent=status||(s.paged?(s.busy?t('catalog.loadingMore'):loaded+suffix):'');
 if(s.paged&&count)count.textContent=loaded+(s.hasMore?suffix:'');
 if(hadFocus&&!s.hasMore&&!s.busy)text.focus({preventScroll:true});
}
g.KACatalogPager={PAGE_SIZE,clear:()=>{pager.clear();update('');},begin:(url,data)=>{const items=pager.begin(url,data);update('');return items;},more:()=>{const r=pager.more();update('');return r;},finish:(r,d)=>{const rows=pager.finish(r,d);if(rows)update('');return rows;},fail:r=>{if(pager.fail(r))update(g.KasuwaramanaI18n.t('catalog.retry'));},state:pager.state,update};
})(typeof window!=='undefined'?window:globalThis);
