/* Versioned composite cart lines: old cart ID / options maps are read once
 * until the next mutation, but preserved untouched for possible recovery. */
(function(root) {
  'use strict';
  const KEY='kasuwaramana_cart_rows_v2';
  const text=v=>typeof v==='string'&&v.length<=150?v:'';
  const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(v);
  const keyFor=(id,variantId,color)=>encodeURIComponent(JSON.stringify([id,text(variantId),text(color)]));
  function normalized(input) {
    const r={listingId:input?.listingId,variantId:text(input?.variantId),color:text(input?.color),quantity:Number(input?.quantity)};
    if(!validId(r.listingId)||!Number.isSafeInteger(r.quantity)||r.quantity<1||r.quantity>20)return null;
    if(r.variantId&&!validId(r.variantId))return null;
    return {...r,key:keyFor(r.listingId,r.variantId,r.color)};
  }
  function read(storage) {
    try{
      const modern=storage.getItem(KEY);
      if(modern!==null){
        const rows=JSON.parse(modern);
        if(!Array.isArray(rows))return [];
        const result=new Map();
        for(const raw of rows){const r=normalized(raw);if(r&&!result.has(r.key))result.set(r.key,r);}
        return [...result.values()];
      }
      const get=k=>{try{return JSON.parse(storage.getItem(k)||'{}')||{};}catch{return {};}};
      const old=get('kasuwaramana_cart'),colors=get('kasuwaramana_cart_colors'),variants=get('kasuwaramana_cart_variants');
      const entries=Array.isArray(old)?old.map(id=>[id,1]):Object.entries(old);
      const rows=new Map();
      for(const [id,quantity] of entries){
        const r=normalized({listingId:id,quantity:Math.min(Number(quantity),20),color:colors[id],variantId:variants[id]});
        if(r&&!rows.has(r.key))rows.set(r.key,r);
      }
      return [...rows.values()];
    }catch{return [];}
  }
  function write(storage,rows){storage.setItem(KEY,JSON.stringify(rows.map(({listingId,quantity,color,variantId})=>({listingId,variantId,color,quantity}))));}
  function revise(rows,key,changes) {
    const before=rows.find(r=>r.key===key);if(!before)return rows;
    const next=normalized({...before,...changes,listingId:before.listingId});if(!next)return rows;
    const existing=rows.find(r=>r.key===next.key&&r.key!==key);
    if(existing&&existing.quantity+next.quantity>20)return rows;
    return rows.flatMap(r=>r.key===key?(existing?[]:[next]):existing&&r.key===existing.key?[{...existing,quantity:existing.quantity+next.quantity}]:[r]);
  }
  function sharedStockIssue(lines){
    const groups=new Map();
    for(const l of lines){
      if(!l||l.warning)continue;
      const key=keyFor(l.item.id,l.variant?.id,'');
      const g=groups.get(key)||{sum:0,limit:l.limit};
      g.sum+=l.quantity;g.limit=Math.min(g.limit,l.limit);
      groups.set(key,g);
    }
    return [...groups.values()].some(g=>g.sum>g.limit);
  }
  function payload(lines) {return lines.map(l=>({listingId:l.item.id,variantId:l.variant?.id||null,variantColor:l.color||null,quantity:l.quantity}));}
  root.KACartLines={KEY,keyFor,normalized,read,write,revise,sharedStockIssue,payload};
  if(typeof module!=='undefined')module.exports=root.KACartLines;
})(typeof window==='undefined'?globalThis:window);
