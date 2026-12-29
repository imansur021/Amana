/* Opt-in browser-local exact-option watchlist. Never calls an account,
   analytics, payment, stock mutation or notification endpoint. The only
   network operation is the user's explicit public status check. */
(function (global) {
  'use strict';
  const KEY = 'ka_exact_watch_v1', LIMIT = 24;
  const validId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(v);
  const style = v => typeof v === 'string' && v.length <= 100 && v.trim() && !/[\u0000-\u001f\u007f]/.test(v) ? v : '';
  const clean = (v, max = 140) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : typeof v === 'number' && Number.isFinite(v) ? String(v).slice(0, max) : '';
  // Public prices are decimal Naira. Compare exact integer kobo, never float.
  function money(raw) {
    const text = typeof raw === 'number' || typeof raw === 'string' ? String(raw) : '';
    const m = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(text);
    if (!m) return null;
    const n = Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'));
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }
  function quantity(raw) {
    if (typeof raw === 'string' && /^\d+$/.test(raw)) raw = Number(raw);
    return Number.isSafeInteger(raw) && raw >= 0 ? raw : null;
  }
  const keyFor = (id, option, color) => JSON.stringify([id, option || '', color || '']);
  function attributes(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return [];
    return Object.entries(v).filter(([k, value]) => !['__proto__', 'constructor', 'prototype'].includes(k) && clean(k, 30) && clean(value, 65)).slice(0, 8);
  }
  // Invalid/missing data can never be treated as an exact base option.
  function inspect(listing, wanted = {}) {
    if (!listing || !validId(listing.id) || !clean(listing.item_name)) return { state: 'unknown', reason: 'Listing information is unavailable.' };
    if (!Array.isArray(listing.stock_variants) || !Array.isArray(listing.variants)) return { state: 'unknown', reason: 'Option information is incomplete.' };
    const optionId = wanted.variantId || '', selectedColor = wanted.color || '';
    if (optionId && !validId(optionId) || selectedColor && !style(selectedColor)) return { state: 'changed', reason: 'This option is no longer identifiable.' };
    const stockOptions = listing.stock_variants, styles = listing.variants;
    if (stockOptions.length && !optionId) return { state: 'choose', reason: 'Select an exact stock option to watch its price.' };
    if (styles.length && !selectedColor) return { state: 'choose', reason: 'Select a colour or style to watch this price.' };
    const chosenOptions = stockOptions.filter(v => v && v.id === optionId);
    const chosenStyles = styles.filter(v => v && v.color === selectedColor);
    if (optionId && chosenOptions.length !== 1 || selectedColor && chosenStyles.length !== 1)
      return { state: 'changed', reason: 'The saved option is no longer listed.' };
    const option = chosenOptions[0] || null;
    const variantColor = option?.attributes?.color;
    if (selectedColor && variantColor && selectedColor !== variantColor)
      return { state: 'changed', reason: 'Select a matching colour and stock option.' };
    const price = money(option ? (Object.hasOwn(option,'price_ngn') && option.price_ngn===null ? listing.price_ngn : option.price_ngn) : listing.price_ngn);
    if (price === null) return { state: 'unknown', reason: 'An exact price is not provided.' };
    const count = quantity(option ? option.stock_qty : listing.stock_qty);
    const managed = !option && (listing.always_in_stock === true || listing.always_in_stock === 1);
    const state = listing.in_stock === false || !managed && count === 0 ? 'sold_out' : managed || count !== null && count > 0 ? 'available' : 'unknown';
    const parts = attributes(option?.attributes).map(([k, v]) => clean(k, 30) + ': ' + clean(v, 65));
    if (selectedColor && !attributes(option?.attributes).some(([k, v]) => k.toLowerCase() === 'color' && v === selectedColor)) parts.unshift(selectedColor);
    return { id: listing.id, variantId: optionId, color: selectedColor, key: keyFor(listing.id, optionId, selectedColor), name: clean(listing.item_name), label: clean(parts.join(' · ') || 'Standard item', 180), state, price };
  }
  const states = new Set(['available','sold_out','unknown','changed','not_found','check_failed']);
  const safeTime = t => Number.isSafeInteger(t) && t >= 0 && t <= 8640000000000000;
  const safePrice = n => Number.isSafeInteger(n) && n > 0;
  function normalize(record) {
    if (!record || !validId(record.id) || typeof record.variantId !== 'string' || record.variantId && !validId(record.variantId) || typeof record.color !== 'string' || record.color && !style(record.color) || !clean(record.name) || !clean(record.label, 180) || !safePrice(record.savedPrice) || !safeTime(record.addedAt) || typeof record.token !== 'string' || !/^[A-Za-z0-9_-]{6,80}$/.test(record.token)) return null;
    const data = {id:record.id, variantId:record.variantId, color:record.color, key:keyFor(record.id,record.variantId,record.color), name:clean(record.name), label:clean(record.label,180), savedPrice:record.savedPrice, addedAt:record.addedAt, token:record.token, lastAttemptAt:null, last:null};
    if (record.lastAttemptAt != null) {
      if (!safeTime(record.lastAttemptAt)) return null;
      data.lastAttemptAt = record.lastAttemptAt;
    }
    if (record.last != null) {
      const l=record.last;
      if (!states.has(l.state) || l.state==='check_failed' || !safeTime(l.checkedAt) || l.price!=null && !safePrice(l.price)) return null;
      data.last={state:l.state,checkedAt:l.checkedAt,price:l.price??null};
    }
    return data;
  }
  function createStore(storage, opts = {}) {
    const now=opts.now || Date.now;
    const token=opts.token || (()=>global.crypto?.randomUUID?.().replaceAll('-','') || ('watch'+now().toString(36)+Math.random().toString(36).slice(2)));
    function read() {
      try {
        const raw=storage.getItem(KEY);
        if(raw===null) return {ok:true,records:[]};
        const rows=JSON.parse(raw);
        if(!Array.isArray(rows)||rows.length>LIMIT) throw new Error();
        const records=rows.map(normalize), keys=records.map(r=>r?.key);
        if(records.some(r=>!r)||new Set(keys).size!==keys.length) throw new Error();
        return {ok:true,records};
      } catch { return {ok:false,records:[],error:'The local watchlist cannot be read. You can clear it on this device and start again.'}; }
    }
    function write(records) {
      try {storage.setItem(KEY,JSON.stringify(records)); return {ok:true,records};}
      catch {return {ok:false,error:'The watchlist could not be saved on this device.'};}
    }
    function add(info) {
      const s=read(); if(!s.ok) return s;
      if(!info?.key||!safePrice(info.price)) return {ok:false,error:'Choose an exact option with a known price.'};
      if(s.records.some(r=>r.key===info.key)) return {ok:true,records:s.records,unchanged:true};
      if(s.records.length>=LIMIT) return {ok:false,error:'Your watchlist is full. Remove one item first (24 maximum).'};
      const r=normalize({id:info.id,variantId:info.variantId,color:info.color,name:info.name,label:info.label,savedPrice:info.price,addedAt:now(),token:token()});
      if(!r) return {ok:false,error:'The selected option could not be saved.'};
      return write([...s.records,r]);
    }
    function remove(key) {const s=read(); if(!s.ok)return s;return write(s.records.filter(r=>r.key!==key));}
    function clear() {try{storage.removeItem(KEY);return{ok:true,records:[]};}catch{return{ok:false,error:'Could not clear local watchlist.'};}}
    // Apply only to records that still exist and have the exact original
    // token + key. A removal/re-add or a different tab is never overwritten.
    function settle(snapshot, results, checkedAt=now()) {
      const s=read(); if(!s.ok)return s; const original=new Map(snapshot.map(r=>[r.key,r.token]));
      let changed=false;
      const rows=s.records.map(r=>{
        if(original.get(r.key)!==r.token || r.lastAttemptAt!==null && r.lastAttemptAt>checkedAt || !results.has(r.key)) return r;
        changed=true; const next=results.get(r.key);
        if(next.state==='check_failed') return {...r,lastAttemptAt:checkedAt};
        return {...r,lastAttemptAt:checkedAt,last:{state:states.has(next.state)?next.state:'unknown',checkedAt,price:safePrice(next.price)?next.price:null}};
      });
      return changed?write(rows):{ok:true,records:rows};
    }
    return {read,add,remove,clear,settle};
  }
  function observe(record, listing) {
    if (!listing) return {state:'not_found',price:null};
    if (listing.id!==record.id) return {state:'check_failed'};
    const out=inspect(listing,{variantId:record.variantId,color:record.color});
    if(out.state==='choose'||out.state==='changed') return {state:'changed',price:null};
    return {state:out.state,price:out.price??null};
  }
  async function fetchPublicStatus(ids, fetcher=global.fetch) {
    const unique=[...new Set(ids)];
    if(!unique.length||unique.length>LIMIT || unique.some(i=>!validId(i))) throw new Error('Invalid public listing IDs');
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const response=await fetcher('/api/watchlist/status?'+new URLSearchParams({ids:unique.join(',')}),{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:controller.signal});
      if(!response.ok) throw new Error('Status check unavailable');
      const data=await response.json();
      if(!Array.isArray(data?.listings)||data.listings.length>unique.length)throw new Error('Invalid response');
      const result=new Map();
      for(const row of data.listings){
        if(!row||!validId(row.id)||!unique.includes(row.id)||result.has(row.id))throw new Error('Invalid response');
        result.set(row.id,row);
      }
      return result;
    } finally {clearTimeout(timeout);}
  }
  async function refresh(store, fetcher, now=Date.now) {
    const current=store.read();if(!current.ok||!current.records.length)return current;
    const started=now(),snapshot=current.records;
    let data;
    try{data=await fetchPublicStatus(snapshot.map(r=>r.id),fetcher);}
    catch{const result=store.settle(snapshot,new Map(snapshot.map(r=>[r.key,{state:'check_failed'}])),started);return {...result,fetchFailed:true};}
    return store.settle(snapshot,new Map(snapshot.map(r=>[r.key,observe(r,data.get(r.id))])),started);
  }
  const format = kobo => '₦'+(kobo/100).toLocaleString('en-NG',{minimumFractionDigits:kobo%100?2:0,maximumFractionDigits:2});
  function statusText(r) {
    if(!r.last) return r.lastAttemptAt!==null?'Refresh didn’t complete. No verified price check yet.':'Not checked yet. Refresh when you want an update.';
    const label={available:'In stock when checked',sold_out:'Sold out when checked',unknown:'Stock or price unconfirmed',changed:'Saved option changed; select a new one',not_found:'Listing no longer publicly available'}[r.last.state]||'Unconfirmed';
    return r.lastAttemptAt>r.last.checkedAt?'Refresh failed · previous observation: '+label:label;
  }
  function priceDifference(r) {
    if(!r.last || r.lastAttemptAt!==r.last.checkedAt || r.last.state!=='available' || !safePrice(r.last.price))return '';
    const diff=r.savedPrice-r.last.price;
    return diff>0?format(diff)+' below saved price':diff<0?format(-diff)+' above saved price':'Same price as saved';
  }
  const api={KEY,LIMIT,money,quantity,keyFor,inspect,normalize,createStore,observe,fetchPublicStatus,refresh,statusText,priceDifference,format};
  if(typeof module==='object'&&module.exports){module.exports=api;return;}
  if(!global.document)return;
  // No storage read causes network activity. This watchlist is intentionally
  // device-only, distinct from the signed-in server-backed wishlist.
  const doc=global.document;
  const store=createStore({getItem:k=>global.localStorage.getItem(k),setItem:(k,v)=>global.localStorage.setItem(k,v),removeItem:k=>global.localStorage.removeItem(k)});
  const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const button=(text,cls,fn)=>{const n=el('button',cls,text);n.type='button';n.addEventListener('click',fn);return n;};
  let chosen=null,dialog=null,rowsEl,notice,refreshBtn,clearBtn,opener,working=false,armed=false;
  function syncCount() {
    const s=store.read(),count=s.ok?s.records.length:0;
    doc.querySelectorAll('[data-watch-count]').forEach(n=>{n.textContent=count?' ('+count+')':'';});
  }
  function syncDetail(message='') {
    if(!chosen?.host?.isConnected)return;
    const info=inspect(chosen.listing,chosen.selection),s=store.read(),saved=s.ok&&info.key&&s.records.some(r=>r.key===info.key);
    chosen.action.textContent=saved?'Stop watching this option':'Watch this price';
    chosen.action.disabled=!s.ok||!info.key||!safePrice(info.price);
    chosen.action.setAttribute('aria-pressed',String(!!saved));
    chosen.hint.textContent=info.key?info.label+' · '+format(info.price):info.reason;
    chosen.message.textContent=message||(!s.ok?s.error:saved?'Saved on this browser. Refresh manually for updates.':'');
    syncCount();
  }
  function mount(host,listing,selection={}) {
    if(!host)return;const head=el('div','ka-watch-inline-head'),copy=el('div','');
    copy.append(el('small','ka-watch-kicker','SAVE FOR LATER'),el('h4','','Price watch'));
    const openBtn=button('View watchlist','ka-watch-link',()=>open(openBtn));head.append(copy,openBtn);
    const hint=el('p','ka-watch-hint'),action=button('Watch this price','ka-watch-action',()=>{
      if(!chosen||chosen.host!==host)return;const info=inspect(chosen.listing,chosen.selection),s=store.read();
      if(!info.key||!s.ok){syncDetail(s.error||'Choose an exact item option.');return;}
      const saved=s.records.some(r=>r.key===info.key),out=saved?store.remove(info.key):store.add(info);
      syncDetail(out.ok?(saved?'Removed from watchlist.':'Added to this browser’s watchlist.'):out.error);
      if(dialog?.open)renderDialog();
    });
    const message=el('p','ka-watch-message');message.setAttribute('role','status');
    host.replaceChildren(head,hint,action,message);
    chosen={host,listing,selection,action,hint,message};syncDetail();
  }
  function update(listing,variantId,color) {
    if(!chosen?.host?.isConnected||chosen.listing.id!==listing.id)return;
    chosen.listing=listing;chosen.selection={variantId:variantId||'',color:color||''};syncDetail();
  }
  function makeDialog() {
    const d=el('dialog','ka-watch-dialog');d.setAttribute('aria-labelledby','kaWatchTitle');
    const header=el('div','ka-watch-dialog-head'),copy=el('div','');
    copy.append(el('small','ka-watch-kicker','YOUR SHOPPING LIST'),el('h2','','Price watchlist'));
    copy.lastChild.id='kaWatchTitle';const close=button('Close','ka-watch-close',()=>d.close());close.setAttribute('aria-label','Close price watchlist');header.append(copy,close);
    const privacy=el('p','ka-watch-privacy','Only on this browser, not linked to your account. Refresh sends the public listing IDs only. No automatic alerts or background checks. Clear the list on a shared device.');
    refreshBtn=button('Check current prices','ka-watch-action',async()=>{
      if(working)return;working=true;armed=false;renderDialog();notice.textContent='Checking public prices…';
      const out=await refresh(store,global.fetch.bind(global));working=false;renderDialog(out.fetchFailed?'Could not refresh. Previous observations are kept. Please try again.':out.ok?'Price check complete. Prices and stock may change before checkout.':out.error);
      syncDetail();
    });
    clearBtn=button('Clear all','ka-watch-secondary',()=>{
      if(!armed){armed=true;renderDialog('Select Confirm clear to remove the entire local list.');return;}
      const out=store.clear();armed=false;renderDialog(out.ok?'Watchlist cleared on this browser.':out.error);syncDetail();
    });
    const tools=el('div','ka-watch-toolbar');tools.append(refreshBtn,clearBtn);
    notice=el('p','ka-watch-status');notice.setAttribute('role','status');rowsEl=el('div','ka-watch-list');d.append(header,privacy,tools,notice,rowsEl);
    // Keep the marketplace's global Escape handler from closing the
    // underlying product/account panel; native Tab focus stays trapped.
    d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();d.close();}else if(e.key==='Tab')e.stopPropagation();});
    d.addEventListener('close',()=>{armed=false;if(opener?.isConnected)opener.focus({preventScroll:true});});
    doc.body.append(d);return d;
  }
  function renderDialog(message='') {
    if(!dialog)return;
    const s=store.read(),records=s.records;rowsEl.replaceChildren();
    refreshBtn.disabled=working||!s.ok||!records.length;
    clearBtn.disabled=working||s.ok&&!records.length;clearBtn.textContent=armed?'Confirm clear':'Clear all';
    notice.textContent=message||(!s.ok?s.error:working?'Checking public prices…':records.length+' of 24 watched options');
    if(!records.length){rowsEl.append(el('p','ka-watch-empty',s.ok?'Nothing watched yet. Open a product, choose its exact option and select Watch this price.':'Your stored watchlist is unavailable. Use Clear all to reset it if you wish.'));syncCount();return;}
    for(const r of records) {
      const row=el('article','ka-watch-card'),title=el('h3','',r.name),options=el('p','ka-watch-option',r.label);
      const prices=el('dl','ka-watch-prices');
      const pair=(label,value)=>{const div=el('div','');div.append(el('dt','',label),el('dd','',value));prices.append(div);};
      pair('Saved price',format(r.savedPrice));pair('Price at last check',r.last?.price!=null?format(r.last.price):'—');
      const readStatus=el('p','ka-watch-observation',statusText(r));const diff=priceDifference(r);if(diff)readStatus.append(el('b','ka-watch-difference',' · '+diff));
      const checked=el('small','ka-watch-date',r.last?'Checked '+new Date(r.last.checkedAt).toLocaleString('en-NG'):'Saved '+new Date(r.addedAt).toLocaleString('en-NG'));
      const actions=el('div','ka-watch-row-actions'),link=el('a','ka-watch-link','View item');
      link.href='?item='+encodeURIComponent(r.id);
      link.setAttribute('aria-label','View item: '+r.name+' · '+r.label);
      const remove=button('Remove','ka-watch-secondary',()=>{const out=store.remove(r.key);armed=false;renderDialog(out.ok?'Option removed.':out.error);syncDetail();(refreshBtn.disabled?dialog.querySelector('.ka-watch-close'):refreshBtn).focus({preventScroll:true});});remove.setAttribute('aria-label','Remove '+r.name+' · '+r.label);
      actions.append(link,remove);row.append(title,options,prices,readStatus,checked,actions);rowsEl.append(row);
    }
    syncCount();
  }
  function open(source) {
    if(!dialog)dialog=makeDialog();opener=source||doc.activeElement;armed=false;renderDialog(); if(!dialog.open)dialog.showModal();
  }
  doc.addEventListener('click',e=>{const b=e.target.closest?.('[data-watch-open]');if(b){e.preventDefault();open(b);}});
  global.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){syncDetail();if(dialog?.open)renderDialog();}});
  syncCount();
  global.KAWatch={...api,mount,update,open,syncCount};
})(typeof window!=='undefined'?window:globalThis);
