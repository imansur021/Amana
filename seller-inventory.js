// Uses the authenticated My Store response. No network, persistence, or catalog mutations here.
(function(root){
  'use strict';
  const PAGE = 12, LOW = 3;
  const states={out:'Sold out',low:'Low stock',ready:'In stock',always:'Always stocked',unknown:'Not reported'};
  const numeric = value => (typeof value==='number' || (typeof value==='string' && value.trim()!=='')) &&
    Number.isFinite(Number(value)) && Number(value)>=0 ? Number(value) : null;
  const integer = value => { const n=numeric(value);return Number.isSafeInteger(n)?n:null; };
  const str = v => v==null?'':String(v);
  const key = (...ids)=>JSON.stringify(ids);
  function rowsFor(listings){
    const rows=[], seen=new Set();
    for(const l of listings){
      if(!l || l.id==null || !str(l.id))continue;
      const variants=Array.isArray(l.stock_variants)&&l.stock_variants.length?l.stock_variants:[null];
      for(const v of variants){
        if(v && v.id==null)continue;
        const listingId=str(l.id), variantId=v?str(v.id):null, id=key(listingId,variantId);
        if(seen.has(id))continue;
        seen.add(id);
        const always=!v && (l.always_in_stock===true || l.always_in_stock===1);
        const qty=always?null:integer(v?v.stock_qty:l.stock_qty);
        const state=always?'always':qty===null?'unknown':qty===0?'out':qty<=LOW?'low':'ready';
        const attrs=v&&v.attributes&&typeof v.attributes==='object'?Object.entries(v.attributes)
          .filter(([,value])=>value!=null&&typeof value!=='object'): [];
        const option=v?attrs.map(([k,t])=>k+': '+t).join(' · ')||'Stock option':'Standard listing';
        const sku=str(v?.sku||''), title=str(l.item_name||'Untitled item');
        rows.push({id,listingId,variantId,title,option,sku,qty,state,
          price:numeric(v?.price_ngn??l.price_ngn),status:str(l.review_status||'not_reported'),
          category:str(l.category), match:[title,listingId,variantId,sku,option,l.category].join(' ').toLocaleLowerCase()});
      }
    }
    return rows;
  }
  function matches(rows,q='',state='',status=''){
    const words=q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter(r=>(!state||r.state===state)&&(!status||r.status===status)&&words.every(w=>r.match.includes(w)));
  }
  function replenish(rows,selected,rawTarget){
    const target=integer(rawTarget);
    if(target===null || target>1000000)return null;
    return rows.filter(r=>r.qty!==null && selected.has(r.id))
      .map(r=>({...r,target,add:Math.max(0,target-r.qty)}));
  }
  function cell(v){
    let s=str(v);
    if(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  function worksheet(plan){
    const header=['listing_id','option_id','item','option','sku','review_status','last_reported_qty','target_qty','units_to_add','unit_price_ngn'];
    return '\uFEFF'+[header,...plan.map(r=>[r.listingId,r.variantId,r.title,r.option,r.sku,r.status,r.qty,r.target,r.add,r.price])].map(a=>a.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  const logic={rowsFor,matches,replenish,worksheet,states};
  if(typeof module!=='undefined' && module.exports)module.exports=logic;
  if(typeof document==='undefined')return;
  let revision=0;
  function clear(){
    const el=document.getElementById('kaInventoryDesk');
    if(el){el.hidden=true;el.replaceChildren();}
    return ++revision;
  }
  const node = (tag,txt,cls) => {const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;};
  function button(txt,fn,cls){const b=node('button',txt,cls);b.type='button';b.addEventListener('click',fn);return b;}
  const human=s=>s.replace(/_/g,' ');
  function choose(items, name){const s=node('select');s.setAttribute('aria-label',name);
    for(const [v,label] of items){const o=node('option',label);o.value=v;s.append(o);}return s;}
  function textField(label,input){const l=node('label',label);l.append(input);return l;}
  const money=new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:2,minimumFractionDigits:0});
  function focusControls(r,message){
    const manager=Array.from(document.querySelectorAll('#myListingsList .ka-variant-manager')).find(e=>e.dataset.listing===r.listingId);
    const card=manager?.closest('.my-listing-card');
    const option=r.variantId!==null && manager && Array.from(manager.querySelectorAll('form[data-variant]')).find(e=>e.dataset.variant===r.variantId);
    const target=option?.querySelector?.('input[name=stock_qty]') || (r.variantId===null && card?.querySelector('.stock-row button'));
    if(!target){message.textContent='Listing controls changed. Reopen My store to refresh.';return;}
    if(option)manager.open=true;
    target.scrollIntoView({block:'center'});target.focus({preventScroll:true});
  }
  function show(ticket,listings){
    if(ticket!==revision)return;
    const el=document.getElementById('kaInventoryDesk');if(!el)return;
    const rows=rowsFor(listings), selected=new Set();
    let page=0,filtered=rows;
    el.replaceChildren();el.hidden=false;
    const head=node('div',undefined,'ki-head');
    head.append(node('span','MY STORE / STOCKROOM','ki-kicker'),node('h3','Inventory desk'),node('p','Find the exact option that needs attention. Build a restock list without changing your shop.'));
    el.append(head);
    if(!rows.length){el.append(node('p','No inventory to inspect yet. Your stock lines will appear here when your first listing is saved.','ki-empty'));return;}
    const counts=node('div',undefined,'ki-tiles');
    const byState={};rows.forEach(r=>byState[r.state]=(byState[r.state]||0)+1);
    const search=node('input');search.type='search';search.placeholder='Item, SKU, colour, size…';
    const state=choose([['','All stock'],...Object.entries(states)],'Stock level');
    const statuses=[...new Set(rows.map(r=>r.status))].sort();
    const status=choose([['','All review statuses'],...statuses.map(s=>[s,human(s)])],'Review status');
    const details=node('details',undefined,'ki-workspace'), summary=node('summary','Inspect stock & plan a restock');details.append(summary);
    const tileButtons=[];
    for(const [k,label,value] of [['','Stock lines',rows.length],['out','Sold out',byState.out||0],['low','Low (1–3)',byState.low||0]]){
      const b=button('',()=>{state.value=k;status.value='';search.value='';details.open=true;page=0;render();},'ki-tile');
      b.append(node('b',String(value)),node('span',label));tileButtons.push([k,b]);counts.append(b);
    }
    const filters=node('div',undefined,'ki-filters');filters.append(textField('Find an item or option',search),textField('Stock level',state),textField('Review status',status));
    const change=()=>{page=0;render();};state.onchange=change;status.onchange=change;search.oninput=change;
    const lineCount=node('p','','ki-count');lineCount.setAttribute('role','status');
    const list=node('ul',undefined,'ki-rows');list.setAttribute('aria-label','Stock lines');
    const prev=button('Previous',()=>{if(page>0){page--;render();}}),next=button('Next',()=>{if((page+1)*PAGE<filtered.length){page++;render();}}),pager=node('div',undefined,'ki-pages');
    pager.append(prev,next);
    const planner=node('div',undefined,'ki-plan');
    const target=node('input');target.type='number';target.min='0';target.max='1000000';target.step='1';target.value='10';target.inputMode='numeric';
    const planStats=node('p','');planStats.setAttribute('role','status');
    const pick=button('Select matching tracked rows',()=>{filtered.filter(r=>r.qty!==null).forEach(r=>selected.add(r.id));render();});
    const none=button('Clear selection',()=>{selected.clear();render();});
    const download=button('Download restock CSV',()=>{
      const plan=replenish(rows,selected,target.value);if(!plan?.length)return;
      const u=URL.createObjectURL(new Blob([worksheet(plan)],{type:'text/csv;charset=utf-8'})),a=node('a');
      a.href=u;a.download='kasuwar-amana-restock-plan.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
    },'ki-download');
    function tally(){
      const plan=replenish(rows,selected,target.value);
      const valid=plan!==null;target.setAttribute('aria-invalid',String(!valid));
      planStats.textContent=!valid?'Enter a whole target between 0 and 1,000,000.':selected.size+' selected · '+plan.reduce((a,r)=>a+r.add,0).toLocaleString('en-NG')+' units to add across your selection.';
      download.disabled=!plan?.length;none.disabled=!selected.size;
    }
    target.oninput=tally;
    const selActions=node('div',undefined,'ki-actions');selActions.append(pick,none);
    planner.append(node('h4','Restock worksheet'),node('p','Choose tracked rows, then set a target per row. Held only on this page; no update is sent to your store.'),selActions,textField('Target units per selected row',target),planStats,download);
    function render(){
      filtered=matches(rows,search.value,state.value,status.value);
      page=Math.min(page,Math.max(0,Math.ceil(filtered.length/PAGE)-1));
      const start=page*PAGE,items=filtered.slice(start,start+PAGE);
      lineCount.textContent=filtered.length?'Showing '+(start+1)+'–'+(start+items.length)+' of '+filtered.length+' matching stock lines.':'No stock lines match these filters.';
      for(const [k,b] of tileButtons)b.setAttribute('aria-pressed',String(state.value===k));
      prev.disabled=!page;next.disabled=start+PAGE>=filtered.length;pager.hidden=filtered.length<=PAGE;
      pick.disabled=!filtered.some(r=>r.qty!==null);
      list.replaceChildren();
      for(const r of items){
        const row=node('li',undefined,'ki-row'),chk=node('input');chk.type='checkbox';chk.checked=selected.has(r.id);chk.disabled=r.qty===null;
        chk.setAttribute('aria-label','Select '+r.title+', '+r.option);chk.onchange=()=>{if(chk.checked)selected.add(r.id);else selected.delete(r.id);tally();};
        const desc=node('div',undefined,'ki-desc');desc.append(node('b',r.title),node('span',r.option),node('small',[r.sku?'SKU '+r.sku:null,human(r.status),r.price===null?'Price not reported':money.format(r.price)].filter(Boolean).join(' · ')));
        const right=node('div',undefined,'ki-right');right.append(node('span',states[r.state]+(r.qty===null?'':' · '+r.qty),'ki-level ki-'+r.state),button('Listing controls',()=>focusControls(r,lineCount),'ki-link'));
        row.append(chk,desc,right);list.append(row);
      }
      tally();
    }
    details.append(filters,lineCount,list,pager,planner);el.append(counts,details);render();
  }
  root.KAInventory={clear,current:t=>t===revision,show};
})(typeof window!=='undefined'?window:globalThis);
