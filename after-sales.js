(function (global) {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const issueLabels = Object.freeze({
    wrong:'Wrong item or variant',
    damage:'Damaged or defective',
    incomplete:'Missing parts or quantity',
    mismatch:'Different from the listing',
    notreceived:'Marked arrived but not received',
    other:'Other issue with this order'
  });
  const limit = 1000;
  const pending = new Set();
  function timestamp(value) {
    if(!value) return '';
    const date = String(value).replace(' ','T');
    const t = Date.parse(/(?:Z|[+-]\d\d:\d\d)$/.test(date)?date:date+'Z');
    return Number.isFinite(t)?new Date(t).toLocaleString('en-NG',{timeZone:'Africa/Lagos',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' WAT':'';
  }
  const content = Object.freeze({
    eligible:['Issue reporting available','If this item is not what you ordered, tell us now. Filing starts a review and does not guarantee a refund.'],
    issue_recorded:['Issue submitted','Your issue is recorded. The order does not show a decision or refund confirmation. Keep your evidence and contact support for updates.'],
    refund_recorded:['Refund status recorded','Amana records this payout as refunded. This screen does not verify the money transfer, amount or receipt. If you have not received funds, contact support.'],
    seller_paid:['Seller payout released','The seller payout is marked released. The in-order dispute form is no longer available; contact support if anything remains unresolved.'],
    cancelled:['Order cancelled','Cancellation does not prove a refund. Contact support if you paid or need help.'],
    payment_unconfirmed:['Payment not confirmed','The order is not marked paid. Check your payment status or contact support; avoid paying again solely because a status has not updated.'],
    payout_pending:['Payout needs checking','The payout is processing or requires reconciliation. The issue form is unavailable; contact support.'],
    arrival_pending:['Waiting for recorded arrival','Do not confirm arrival unless you actually received the item. If it has not arrived, is late or was handed over incorrectly, contact support now.'],
    window_closed:['Issue window closed','The recorded dispute window has passed. Contact Kasuwar Amana directly if an issue remains.'],
    not_held:['Payout status needs checking','The payout is not recorded as held. The issue form is unavailable; contact support.'],
    other_order:['Order support','This type of order does not use the marketplace dispute form. Contact support for the applicable process.'],
    eligibility_unknown:['Eligibility unavailable','We cannot confirm whether the issue form is available. Refresh your order or contact support promptly.']
  });
  function state(order, demo, now=Date.now()) {
    const s = order?.after_sales;
    if (demo) return {code:'eligibility_unknown',can_dispute:false,deadline_at:null,demo:true};
    if(!s || s.version!==1 || !Object.hasOwn(content,s.code)) return {code:'eligibility_unknown',can_dispute:false,deadline_at:null};
    if(s.code==='eligible') {
      const t=Date.parse(s.deadline_at);
      if(!Number.isFinite(t)||!s.can_dispute||order.order_type!=='marketplace'||order.payment_status!=='paid'||order.status!=='arrived'||order.payout_status!=='held'||order.disputed_at) return {code:'eligibility_unknown',can_dispute:false,deadline_at:null};
      // A stale open UI never extends the authorization window. Server rechecks.
      if(now>=t) return {code:'window_closed',can_dispute:false,deadline_at:s.deadline_at};
    }
    return {code:s.code,can_dispute:s.code==='eligible'&&s.can_dispute===true,deadline_at:s.deadline_at};
  }
  function timeline(order, s) {
    const rows = [];
    const arrival=timestamp(order.arrived_at);
    if(arrival) rows.push([true,'Arrival recorded',arrival]);
    else if(order.status==='arrived') rows.push([true,'Marked arrived','Time unavailable']);
    else rows.push([false,'Arrival not yet recorded','Check order tracking']);
    if(order.disputed_at) rows.push([true,'Issue recorded',timestamp(order.disputed_at)||'Time unavailable']);
    if(s.code==='refund_recorded') rows.push([true,'Refund bookkeeping flag','Transfer receipt not available']);
    else if(s.code==='seller_paid') rows.push([true,'Seller payout marked released','Release time not shown here']);
    else if(s.code==='issue_recorded') rows.push([false,'Outcome not recorded','Support can advise on review progress']);
    else if(s.code==='eligible') rows.push([false,'Report an issue if needed','Evidence and review required']);
    else rows.push([false,'Contact support if needed','No automatic refund or outcome shown']);
    return rows.map(([done,title,detail])=>'<li class="'+(done?'ka-as-done':'')+'"><span class="ka-as-marker" aria-hidden="true"></span><div><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></div></li>').join('');
  }
  function reasonFor(category,text) {
    const details = String(text??'').trim();
    if(!Object.hasOwn(issueLabels,category)) return {error:'Select the issue category.'};
    if(!details) return {error:'Tell us what happened.'};
    const reason = issueLabels[category]+': '+details;
    return reason.length>limit ? {error:'Please shorten the description to fit the character limit.'} : {reason};
  }
  function render(order, {demo=false, supportHref='terms.html#contact'} = {}) {
    if(!order || !/^[A-Za-z0-9_-]{1,100}$/.test(String(order.id))) return '';
    const id=esc(order.id), s=state(order,demo), meta=content[s.code];
    const cutoff=timestamp(s.deadline_at);
    // Caller supplies the app's existing support action, with a generic message.
    // No order ID, session token or customer detail is embedded in the URL.
    const support=/^https:\/\/wa\.me\/\d+(?:\?text=[^\s]*)?$/.test(supportHref)?supportHref:'terms.html#contact';
    const form=s.can_dispute?'<button type="button" class="ka-as-primary" id="disputeLink-'+id+'" data-as-action="open" aria-controls="disputeForm-'+id+'" aria-expanded="false">Report an issue</button><div class="ka-as-form" id="disputeForm-'+id+'" hidden><label for="disputeCategory-'+id+'">Type of issue</label><select id="disputeCategory-'+id+'"><option value="">Choose the best match</option>'+Object.entries(issueLabels).map(([key,label])=>'<option value="'+key+'">'+esc(label)+'</option>').join('')+'</select><label for="disputeReason-'+id+'">What happened?</label><textarea id="disputeReason-'+id+'" maxlength="1000" placeholder="Describe what you expected and what occurred. Do not include payment or identity details."></textarea><small class="ka-as-count" aria-live="polite" data-as-count>0 / 1000 with category</small><div class="ka-as-error" role="alert" id="disputeError-'+id+'"></div><div class="ka-as-actions"><button type="button" class="ka-as-primary" data-as-action="send">Send issue for review</button><button type="button" class="ka-as-secondary" data-as-action="close">Cancel</button></div></div>':'';
    const prior=order.dispute_reason&&order.disputed_at&&!demo?'<p class="ka-as-reason"><b>Your submitted description</b><br>'+esc(order.dispute_reason)+'</p>':'';
    return '<section class="ka-as" data-as-id="'+id+'" aria-label="Help with this order"><div class="ka-as-header"><div><p class="ka-as-kicker">Buyer protection</p><h4>Help with this order</h4></div><span class="ka-as-badge" data-tone="'+(s.can_dispute||s.code==='issue_recorded'?'ok':'warn')+'">'+esc(demo?'Demo only':meta[0])+'</span></div><p>'+esc(demo?'Illustration only. No action will be submitted.':meta[1])+'</p>'+
      (cutoff?'<div class="ka-as-deadline">'+(s.can_dispute?'Report before ':'Recorded cutoff: ')+esc(cutoff)+'<br><small>Eligibility is rechecked when you submit.</small></div>':'')+
      '<ol class="ka-as-timeline">'+timeline(order,s)+'</ol>'+prior+
      '<details class="ka-as-evidence"><summary>What evidence should I keep?</summary><ul class="ka-as-checklist"><li>Take clear photos of the actual item, packaging, labels and any damage.</li><li>Keep the listing description, order details and relevant messages.</li><li>Keep original files; redact unrelated identity, private address or payment details.</li><li>This form submits a description only. Keep evidence available and ask support how to provide it safely. Do not share passwords, card data or delivery codes.</li></ul></details>'+form+
      '<div class="ka-as-links">'+(!demo?'<a href="'+esc(support)+'" target="_blank" rel="noopener noreferrer">Contact support</a>':'')+'<a href="terms.html#escrow" target="_blank" rel="noopener">Buyer terms</a></div></section>';
  }
  function panelFor(id) {
    const el=global.document?.getElementById('disputeLink-'+id);
    return el?.closest('.ka-as');
  }
  function refreshCount(panel) {
    const sel=panel.querySelector('select'), area=panel.querySelector('textarea');
    if(sel&&area) panel.querySelector('[data-as-count]').textContent=((issueLabels[sel.value]?.length||0)+(sel.value?2:0)+area.value.length)+' / 1000 with category';
  }
  function openPanel(id,focus=true) {
    const p=panelFor(id); if(!p)return;
    const form=p.querySelector('.ka-as-form'), b=p.querySelector('[data-as-action=open]');
    form.hidden=false;b.hidden=true;b.setAttribute('aria-expanded','true');if(focus)p.querySelector('select').focus();refreshCount(p);
  }
  function closePanel(id) {
    const p=panelFor(id);if(!p||pending.has(String(id)))return;
    const form=p.querySelector('.ka-as-form'), b=p.querySelector('[data-as-action=open]');
    form.hidden=true;b.hidden=false;b.setAttribute('aria-expanded','false');b.focus();
  }
  // Keep only transient DOM state through a 20s poll. No localStorage, no data
  // persistence, no cross-account draft recovery; a new page starts clean.
  function snapshot(host) {
    if(!host)return [];
    return Array.from(host.querySelectorAll('.ka-as')).map(p=>{
      const form=p.querySelector('.ka-as-form');
      return {id:p.dataset.asId,evidence:!!p.querySelector('details')?.open,open:!!form&&!form.hidden,
        category:form?.querySelector('select')?.value||'',reason:form?.querySelector('textarea')?.value||'',
        error:form?.querySelector('[role=alert]')?.textContent||'',
        focused:global.document.activeElement?.id||'', selection:form?.querySelector('textarea')?.selectionStart};
    });
  }
  function restore(host, rows=[]) {
    if(!host)return;
    for(const p of host.querySelectorAll('.ka-as')){
      const entry=rows.find(r=>r.id===p.dataset.asId),form=p.querySelector('.ka-as-form');
      if(entry){p.querySelector('details').open=entry.evidence;if(form){
        form.querySelector('select').value=entry.category;form.querySelector('textarea').value=entry.reason;
        form.querySelector('[role=alert]').textContent=entry.error;
        if(entry.open) openPanel(entry.id,false);refreshCount(p);
        if(entry.focused===form.querySelector('textarea').id){form.querySelector('textarea').focus();form.querySelector('textarea').setSelectionRange(entry.selection??0,entry.selection??0);}
        if(entry.focused===form.querySelector('select').id) form.querySelector('select').focus();
      }}
      if(form&&pending.has(p.dataset.asId)){form.querySelector('[data-as-action=send]').disabled=true;form.querySelector('[data-as-action=send]').textContent='Sending…';}
    }
  }
  function setError(id,message) {
    const p=panelFor(id); if(!p)return;
    p.querySelector('[role=alert]').textContent=message;
    const b=p.querySelector('[data-as-action=send]');b.disabled=false;b.textContent='Send issue for review';
  }
  async function submit(id, {apiBase,token,refresh, fetcher=global.fetch}={}) {
    id=String(id); const p=panelFor(id); if(!p||pending.has(id))return;
    const form=p.querySelector('.ka-as-form'); if(!form||form.hidden)return;
    const value=reasonFor(form.querySelector('select').value,form.querySelector('textarea').value);
    if(value.error||!token){setError(id,value.error||'Session expired. Sign in again before submitting.');return;}
    pending.add(id);const b=form.querySelector('[data-as-action=send]');b.disabled=true;b.textContent='Sending…';
    try {
      const res=await fetcher(apiBase+'/orders/'+encodeURIComponent(id)+'/dispute',{
        method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({reason:value.reason})
      });
      let data={};try{data=await res.json();}catch{}
      if(!res.ok||data.ok!==true){
        setError(id,String(data.error||'Could not verify submission. Refresh your order before trying again.'));
        return;
      }
      // No optimistic outcome: use the server's acknowledgement, and refresh
      // authorized data. If refresh fails, keep a confirmed-submission message
      // and require another fresh render rather than offering another submit.
      const current=panelFor(id);
      if(current){current.querySelector('.ka-as-form').hidden=true;current.querySelector('[data-as-action=open]').hidden=true;current.querySelector('.ka-as-badge').textContent='Issue submitted';current.querySelector('.ka-as-header + p').textContent='Your report was accepted. Refresh order details for the recorded status.';}
      if(typeof refresh==='function') await refresh();
    } catch (_) {setError(id,'Unable to verify the result. Refresh the order to check whether the issue was recorded before retrying.');}
    finally {pending.delete(id);}
  }
  function bind(host, getContext) {
    if(!host||host.dataset.asBound)return;
    host.dataset.asBound='1';
    host.addEventListener('click',event=>{
      const b=event.target.closest('[data-as-action]');if(!b||!host.contains(b))return;
      const id=b.closest('.ka-as')?.dataset.asId;if(!id)return;
      if(b.dataset.asAction==='open')openPanel(id);
      if(b.dataset.asAction==='close')closePanel(id);
      if(b.dataset.asAction==='send')submit(id,getContext(id));
    });
    for(const event of ['input','change']) host.addEventListener(event,e=>{const p=e.target.closest('.ka-as-form')?.closest('.ka-as'); if(p)refreshCount(p);});
  }
  const api={render,state,reasonFor,timestamp,snapshot,restore,bind};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  if(global)global.KAAfterSales=api;
})(typeof window!=='undefined'?window:globalThis);
