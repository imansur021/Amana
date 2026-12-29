// Uses the existing admin API wrapper, credentials and sign-out lifecycle.
window.KAFeedbackAdmin=(() => {
 const render=(root,api)=>{
   if(!root)return;
   const out=root.querySelector('[data-review-queue]');let busy=false;
   const el=(tag,s)=>{const a=document.createElement(tag);a.textContent=s;return a;};
   const load=async(kind='reviews')=>{
     if(busy)return;busy=true;out.textContent='Loading pending '+(kind==='reviews'?'reviews':'seller replies')+'…';const session=out.dataset.session;
     const route=kind==='reviews'?'/reviews/admin/item-feedback':'/reviews/admin/item-replies';
     try{
       const data=await api(route);if(out.dataset.session!==session)return;out.replaceChildren();
       const rows=kind==='reviews'?data.reviews:data.replies;
       out.append(el('p',rows.length?'Oldest pending first. Publish genuine feedback regardless of star rating. Reject private details or abusive content.':kind==='reviews'?'No item reviews waiting.':'No seller replies waiting.'));
       for(const r of rows){
         const row=el('article','');row.append(el('strong',r.item_name+' · '+r.rating+'/5'),el('p',[r.title,r.comment].filter(Boolean).join(' · ')||'Rating only.'));
         if(kind==='replies')row.append(el('strong','Seller reply awaiting moderation'),el('p',r.reply));
         for(const state of ['approved','rejected']){const b=el('button',state==='approved'?'Approve':'Reject');b.type='button';b.onclick=async()=>{
           row.querySelectorAll('button').forEach(x=>x.disabled=true);
           try{await api(route+'/'+encodeURIComponent(r.id),{method:'PATCH',body:JSON.stringify(kind==='replies'?{state,revision:r.revision}:{state})});if(out.dataset.session===session)await load(kind);}
           catch{if(out.dataset.session===session){row.append(el('p','Could not save. Refresh the queue before retrying.'));}}
         };row.append(b);}out.append(row);}
     }catch{if(out.dataset.session===session)out.textContent='Could not load feedback. Check your session and retry.';}finally{busy=false;}
   };
   root.querySelector('button').addEventListener('click',()=>load('reviews'));
   const replies=el('button','Load seller replies');replies.type='button';replies.addEventListener('click',()=>load('replies'));root.insertBefore(replies,out);
 };return {render};
})();
