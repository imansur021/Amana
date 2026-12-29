/* Kasuwar Amana order history and cart selection UI.
 * No storage, checkout calls or payment decisions. The authenticated order
 * response remains the only authority for recorded status and amounts. */
(function (root) {
  'use strict';
  const tabs = [
    ['all','All orders'], ['pay','To pay'], ['checking','Payment check'],
    ['shipping','To ship'], ['transit','On the way'], ['delivered','Delivered'],
    ['issues','Help needed'], ['closed','Closed']
  ];
  const s = value => typeof value === 'string' ? value : '';
  const validId = id => /^[A-Za-z0-9_-]{1,100}$/.test(s(id));
  const knownStatus = new Set(['pending','ordered','shipped','arrived','cancelled']);
  const money = value => typeof value === 'number' || (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value)) ? Number(value) : NaN;
  const formatMoney = value => Number.isFinite(money(value)) && money(value)>=0
    ? new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',minimumFractionDigits:0,maximumFractionDigits:2}).format(money(value)) : 'Amount unavailable';
  function classify(o) {
    if (o.payout_status === 'refunded') return ['closed','Refund recorded','View order record'];
    if (o.disputed_at) return ['issues','Dispute recorded','Check dispute details'];
    if (o.status === 'cancelled') return ['closed','Cancelled','View order record'];
    if (!knownStatus.has(o.status) || !['unpaid','paid'].includes(o.payment_status)) return ['issues','Status unclear','Review order details'];
    if (o.payment_status === 'unpaid') {
      if (o.status !== 'pending') return ['issues','Status needs checking','Review order details'];
      return o.claimed_paid_at ? ['checking','Payment claimed','Await payment verification']
        : ['pay','Awaiting payment',o.order_group_id ? 'Combined payment · view details' : 'View payment options'];
    }
    if (o.status === 'arrived') return ['delivered','Delivered',o.order_type==='marketplace' && !o.review_id ? 'Delivery details · review seller' : 'Delivery details'];
    if (o.status === 'shipped') return ['transit','Shipped',o.buyer_arrival_confirmed_at ? 'Awaiting delivery confirmation' : 'View tracking'];
    return ['shipping',o.status==='pending'?'Payment received':'Order placed',o.status==='pending'?'Await order processing':'Await shipment'];
  }
  function variantText(o) {
    let attrs = o.variant_attributes_json;
    if (typeof attrs === 'string') { try {attrs=JSON.parse(attrs);}catch{attrs=null;} }
    return [...new Set([s(o.variant_color),s(o.variant_size),...(
      attrs && typeof attrs==='object' && !Array.isArray(attrs) ? Object.values(attrs).filter(v=>typeof v==='string') : []
    )].filter(Boolean))].slice(0,6).join(' · ');
  }
  function rowsFrom(orders) {
    return (Array.isArray(orders)?orders:[]).filter(o=>o && typeof o==='object' && validId(o.id));
  }
  function filterOrders(orders, tab, query) {
    const terms=s(query).trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return rowsFrom(orders).filter(o=>{
      const blob=[o.item_name,o.id,o.order_group_id,variantText(o)].map(s).join(' ').toLocaleLowerCase();
      return (tab==='all'||classify(o)[0]===tab) && terms.every(term=>blob.includes(term));
    });
  }
  function counts(orders) {
    const result=Object.fromEntries(tabs.map(([key])=>[key,0]));
    for(const o of rowsFrom(orders)){ result.all++; result[classify(o)[0]]++; }
    return result;
  }
  function formatDate(raw){
    if(typeof raw!=='string'||!raw) return '';
    const iso=raw.replace(' ','T');
    const d=new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso)?iso:iso+'Z');
    return Number.isFinite(+d)?new Intl.DateTimeFormat('en-NG',{day:'numeric',month:'short',year:'numeric'}).format(d):'';
  }
  function el(tag, cls, text) {
    const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
  }
  function mount(host, orders, open, refresh) {
    const rows=rowsFrom(orders);
    const totals=counts(rows), frame=el('div','ka-orders-centre');
    const top=el('div','ka-orders-intro'), headline=el('div');
    headline.append(el('strong','ka-orders-title','Order centre'),el('p','ka-orders-caption','Track orders, payments and delivery records.'));
    const retry=el('button','ka-orders-secondary','Refresh');retry.type='button';retry.addEventListener('click',refresh);
    top.append(headline,retry);
    const buttons=el('div','ka-orders-tabs');buttons.setAttribute('role','group');buttons.setAttribute('aria-label','Filter orders by status');
    const search=el('input','ka-orders-search');search.type='search';search.placeholder='Search item or order reference';search.setAttribute('aria-label',search.placeholder);
    const result=el('p','ka-orders-result');result.setAttribute('role','status');result.setAttribute('aria-live','polite');
    const cards=el('div','ka-orders-cards');
    let active='all';
    function draw(){
      for(const b of buttons.children)b.setAttribute('aria-pressed',String(b.dataset.bucket===active));
      const visible=filterOrders(rows,active,search.value);
      result.textContent=visible.length===1?'1 order shown':visible.length+' orders shown';
      cards.replaceChildren();
      if(!visible.length){cards.append(el('p','ka-orders-empty',rows.length?'No orders match this filter. Try another search or status.':'No orders yet. Your orders will appear here.'));return;}
      const groupSeen=new Set(), groupCounts=Object.create(null);
      for(const o of rows) if(validId(o.order_group_id)) groupCounts[o.order_group_id]=(groupCounts[o.order_group_id]||0)+1;
      for(const o of visible){
        const groupId=validId(o.order_group_id)?o.order_group_id:null;
        if(groupId&&!groupSeen.has(groupId)){
          groupSeen.add(groupId);
          const g=el('div','ka-orders-group','Combined order '+groupId+' · '+groupCounts[groupId]+' item'+(groupCounts[groupId]===1?'':'s')+' in this checkout');
          cards.append(g);
        }
        const [bucket,label,action]=classify(o), card=el('article','ka-orders-card');
        const head=el('div','ka-orders-card-head'), info=el('div','ka-orders-card-name');
        info.append(el('h4','',s(o.item_name)||'Order'),el('div','ka-orders-ref','Order '+o.id+(formatDate(o.created_at)?' · '+formatDate(o.created_at):'')));
        const badge=el('span','ka-orders-pill ka-orders-pill--'+bucket,label);
        head.append(info,badge);card.append(head);
        const variant=variantText(o);if(variant)card.append(el('p','ka-orders-variant',variant));
        if(groupId)card.append(el('p','ka-orders-ref','Checkout reference: '+groupId));
        const bottom=el('div','ka-orders-bottom');
        const price=el('div','ka-orders-amount');price.append(el('small','','Recorded total'),el('strong','',formatMoney(o.total_ngn)));
        const next=el('div','ka-orders-next'), view=el('button','ka-orders-secondary',bucket==='transit'?'Track order':'View details');
        view.type='button';view.setAttribute('aria-label',view.textContent+' '+o.id);view.addEventListener('click',()=>open(o.id));
        next.append(el('small','',action),view);bottom.append(price,next);card.append(bottom);
        cards.append(card);
      }
    }
    for(const [key,label] of tabs){
      const b=el('button','ka-orders-tab',label+' ('+totals[key]+')');b.type='button';b.dataset.bucket=key;
      b.addEventListener('click',()=>{active=key;draw();});buttons.append(b);
    }
    search.addEventListener('input',draw);
    frame.append(top,buttons,search,result,cards);host.replaceChildren(frame);draw();
  }
  function checkoutSummary(ids,lines,selection) {
    const chosen=ids.map((id,i)=>({id,line:lines[i]})).filter(v=>selection[v.id]);
    const available=chosen.filter(v=>v.line && !v.line.warning && Number.isFinite(v.line.amount) && v.line.amount>0);
    const valid=available.length===chosen.length;
    return {rows:chosen.length,units:chosen.reduce((a,v)=>a+(v.line?.quantity||0),0),
      sellers:new Set(available.map(v=>v.line.item.seller_email)).size,
      total:available.reduce((a,v)=>a+v.line.amount,0),
      unresolved:chosen.length-available.length,complete:valid};
  }
  function groupControl(lines, selection) {
    const ids=lines.map(l=>l.item.id);
    return {all:ids.length>0&&ids.every(id=>selection[id]),some:ids.some(id=>selection[id])};
  }
  function syncCartGroups(host, selection) {
    if(!host)return;
    for(const box of host.querySelectorAll('input[data-cart-seller]')){
      const ids=[...box.closest('.cart-seller-group').querySelectorAll('[data-line]')].map(n=>n.dataset.line);
      box.checked=ids.length>0&&ids.every(id=>selection[id]);
      box.indeterminate=!box.checked&&ids.some(id=>selection[id]);
    }
  }
  if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>{
    const host=document.getElementById('cartList');if(!host)return;
    host.addEventListener('change',e=>{
      if(!e.target.matches('input[data-cart-seller]'))return;
      for(const line of e.target.closest('.cart-seller-group').querySelectorAll('[data-line]'))cartSelection[line.dataset.line]=e.target.checked;
      renderCart();
    });
  });
  root.KAOrders={classify,variantText,filterOrders,counts,formatDate,formatMoney,mount,checkoutSummary,groupControl,syncCartGroups,rowsFrom};
  if(typeof module!=='undefined')module.exports=root.KAOrders;
})(typeof window==='undefined'?globalThis:window);
