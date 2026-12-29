/* Verified item opinions. All user text is inserted as text, not HTML. */
(() => {
 'use strict';
 const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
 const btn=(s,cb,cls='')=>{const b=node('button',cls,s);b.type='button';b.addEventListener('click',cb);return b;};
 const plural=(n,s)=>n+' '+s+(n===1?'':'s');
 const date=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');if(!m)return '';const d=new Date(m[0]+'T00:00:00Z');return Number.isNaN(+d)?'':d.toLocaleDateString('en-NG',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});};
 function field(label,el){const l=node('label','ka-fb-field');l.append(node('span','',label),el);return l;}
 function select(options,value){const s=node('select');for(const [k,v] of options){const o=node('option','',v);o.value=k;s.append(o);}s.value=value;return s;}
 async function mount(host,id,opts){
   if(!host)return;const current=()=>host.isConnected && host.dataset.item===id;
   host.dataset.item=id;
   let page=1,stars='',sort='newest',written=false,seq=0;
   const h=node('h4','','Buyer reviews'),kicker=node('small','ka-fb-kicker','BUYER NOTEBOOK'),sub=node('p','ka-fb-sub','About this item, not the shop. Only paid orders marked as received qualify.');
   const summary=node('div','ka-fb-summary'),filters=node('div','ka-fb-controls'),notice=node('p','ka-fb-status'),feed=node('div','ka-fb-feed'),pager=node('div','ka-fb-pager'),write=node('div','ka-fb-write');
   notice.setAttribute('role','status');
   host.replaceChildren(kicker,h,sub,summary,filters,notice,feed,pager,write);
   async function req(path,params={}){
     const r=await fetch(opts.api+path,{signal:AbortSignal.timeout(12000),...params});
     if(!r.ok){const m=await r.json().catch(()=>({}));throw Error(m.error||'Please try again.');}return r.json();
   }
   let sorting=select([['newest','Newest first'],['oldest','Oldest first'],['rating_high','Highest first'],['rating_low','Lowest first'],['helpful','Most helpful']],sort);
   let starFilter=select([['','All stars'],...Array.from({length:5},(_,i)=>[String(5-i),plural(5-i,'star')])],stars);
   let toggle=node('input');toggle.type='checkbox';let check=node('label','ka-fb-check');check.append(toggle,document.createTextNode('With comments'));
   filters.append(field('Star rating',starFilter),field('Sort by',sorting),check);
   function reset(){page=1;load();}
   starFilter.onchange=()=>{stars=starFilter.value;reset();};sorting.onchange=()=>{sort=sorting.value;reset();};toggle.onchange=()=>{written=toggle.checked;reset();};
   function ratingBoard(stats){
     summary.replaceChildren();const score=node('div','ka-fb-score');
     score.append(node('small','','ITEM RATING'),node('strong','',stats.total_reviews?stats.average_rating.toFixed(1):'—'),node('span','',stats.total_reviews?plural(stats.total_reviews,'review'):'Not rated yet'));
     const dist=node('div','ka-fb-dist');for(let i=5;i>=1;i--){
       const count=stats.distribution[i]||0;const row=btn('',()=>{starFilter.value=String(i);stars=String(i);reset();},'ka-fb-star-row');row.setAttribute('aria-label','Filter '+plural(i,'star')+', '+plural(count,'review'));row.setAttribute('aria-pressed',String(stars===String(i)));
       const track=node('span','ka-fb-track'),fill=node('i');fill.style.width=(stats.total_reviews?Math.min(100,count/stats.total_reviews*100):0)+'%';track.append(fill);
       row.append(node('span','',i+' ★'),track,node('span','',String(count)));dist.append(row);
     }summary.append(score,dist);
   }
   function card(r){
     const a=node('article','ka-fb-card'),meta=node('div','ka-fb-meta');
     const rs=node('strong','ka-fb-stars','★'.repeat(r.rating)+'☆'.repeat(5-r.rating));rs.setAttribute('aria-label',r.rating+' out of 5 stars');
     meta.append(rs,node('small','ka-fb-proof','✓ Verified purchase'),node('time','',date(r.created_at)));a.append(meta);
     if(r.title)a.append(node('h5','',r.title));if(r.review_text)a.append(node('p','',r.review_text));if(!r.title&&!r.review_text)a.append(node('small','ka-fb-muted','Rating only'));
     if(r.seller_response){const reply=node('div','ka-fb-reply');reply.append(node('strong','','Seller reply'),node('p','',r.seller_response));a.append(reply);}
     if(Number.isSafeInteger(r.helpful_count)&&r.helpful_count>=0) {
       a.dataset.feedbackId=r.id;
       const bar=node('div','ka-fb-engagement'),counter=node('span','ka-fb-helpful-count',''),controls=node('span','ka-fb-actions'),message=node('small','ka-fb-engagement-status');
       message.setAttribute('role','status');counter.textContent=plural(r.helpful_count,'buyer')+' found this helpful';
       bar.append(counter,controls,message);a.append(bar);
       if(!verification())controls.append(btn('Sign in to mark helpful',opts.login));
     }
     return a;
   }
   function bindEngagement(card,r,state,token,key){
     const bar=card.querySelector('.ka-fb-engagement');if(!bar)return;
     const controls=bar.querySelector('.ka-fb-actions'),counter=bar.querySelector('.ka-fb-helpful-count'),msg=bar.querySelector('.ka-fb-engagement-status');
     const valid=()=>current()&&card.isConnected&&key===seq&&token===verification();
     if(!state)return;
     const base='/reviews/engagement/'+encodeURIComponent(id)+'/'+encodeURIComponent(r.id);
     if(state.can_vote){
       let selected=state.voted===true;const action=btn('',async()=>{
         if(!valid()||action.disabled)return;action.disabled=true;msg.textContent='';
         try{
           const result=await req(base+'/helpful',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({helpful:!selected})});
           if(!valid())return;
           if(typeof result.voted!=='boolean'||!Number.isSafeInteger(result.helpful_count)||result.helpful_count<0)throw Error('Couldn’t confirm this vote.');
           selected=result.voted;counter.textContent=plural(result.helpful_count,'buyer')+' found this helpful';paint();msg.textContent=selected?'Helpful vote saved.':'Helpful vote removed.';
         }catch(err){if(valid())msg.textContent=err.message;}finally{if(valid())action.disabled=false;}
       });
       function paint(){action.textContent=selected?'✓ Helpful':'Was this helpful?';action.setAttribute('aria-pressed',String(selected));}
       paint();controls.append(action);
     }
     if(state.can_reply){
       if(state.reply_state==='pending')msg.textContent='Your seller reply is awaiting moderation.';
       else if(state.reply_state!=='approved'&&!r.seller_response){
         const respond=btn(state.reply_state==='rejected'?'Revise seller reply':'Reply as seller',()=>{
           if(!valid())return;
           controls.replaceChildren();const form=node('form','ka-fb-response-form'),fieldInput=node('textarea');
           fieldInput.rows=3;fieldInput.maxLength=500;fieldInput.required=true;
           const send=node('button','ka-fb-send','Submit reply for moderation');send.type='submit';const cancel=btn('Cancel',()=>{controls.replaceChildren(respond);});
           form.append(field('Seller reply (up to 500 characters)',fieldInput),node('small','ka-fb-muted','Your reply is reviewed before it can appear publicly. Do not include personal contact details.'),send,cancel);
           form.onsubmit=async event=>{
             event.preventDefault();if(!valid()||send.disabled)return;
             const reply=fieldInput.value.trim();if(!reply){msg.textContent='Write a reply first.';return;}
             send.disabled=cancel.disabled=true;msg.textContent='';
             try{await req(base+'/reply',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({reply})});
               if(valid()){controls.replaceChildren();msg.textContent='Your seller reply is awaiting moderation.';}
             }catch(err){if(valid()){msg.textContent=err.message;send.disabled=cancel.disabled=false;}}
           };controls.append(form);
         });controls.append(respond);
       }
     }
   }
   async function load(){
     const key=++seq;feed.replaceChildren();pager.replaceChildren();notice.textContent='Loading item reviews…';
     try{
       const q=new URLSearchParams({page,sort,rating_filter:stars,written:written?'1':'0'}),data=await req('/reviews/listing/'+encodeURIComponent(id)+'?'+q);
       if(!current()||key!==seq)return;
       if(!data.stats||!Number.isInteger(data.stats.total_reviews)||!data.stats.distribution||!data.pagination||!Array.isArray(data.reviews))throw Error('Invalid response');
       const s=data.stats,pg=data.pagination;
       ratingBoard(s);opts.summary?.(s);filters.hidden=s.total_reviews===0;
       notice.textContent=!s.total_reviews?'No item reviews yet.':!pg.matches?'No reviews match these filters.':'Showing '+((pg.page-1)*pg.page_size+1)+'–'+Math.min(pg.page*pg.page_size,pg.matches)+' of '+plural(pg.matches,'review');
       if(!pg.matches&&(stars||written))pager.append(btn('Clear filters',()=>{stars='';starFilter.value='';written=toggle.checked=false;reset();}));
       const rendered=data.reviews.filter(r=>Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5&&r.verified_purchase===true).map(r=>[r,card(r)]);
       rendered.forEach(([,card])=>feed.append(card));
       const token=verification(),engage=rendered.filter(([r])=>Number.isSafeInteger(r.helpful_count)&&r.helpful_count>=0);
       if(token&&engage.length){
         const ids=new URLSearchParams();engage.forEach(([r])=>ids.append('id',r.id));
         // Public scores/comments paint immediately even if account controls fail.
         req('/reviews/engagement/'+encodeURIComponent(id)+'?'+ids,{headers:{Authorization:'Bearer '+token},cache:'no-store'}).then(result=>{
           if(!current()||key!==seq||token!==verification()||!Array.isArray(result.reviews))return;
           for(const [r,card] of engage)bindEngagement(card,r,result.reviews.find(x=>x.id===r.id),token,key);
         }).catch(()=>{if(current()&&key===seq&&token===verification())engage.forEach(([,card])=>{card.querySelector('.ka-fb-engagement-status').textContent='Couldn’t check your review actions. Refresh to retry.';});});
       }
       if(page>1)pager.append(btn('Previous',()=>{page--;load();}));if(pg.has_more)pager.append(btn('Next reviews',()=>{page++;load();}));
     }catch(e){if(current()&&key===seq){notice.textContent='Item reviews couldn’t load.';pager.append(btn('Try again',load));}}
   }
   function verification(){return opts.token()||'';}
   async function openWriter(){
     const token=verification();if(!token){write.replaceChildren(node('p','ka-fb-muted','Sign in through My orders, then come back to this item.'),btn('Go to My orders',opts.login));return;}
     write.textContent='Checking your purchase…';let e;
     try{e=await req('/reviews/eligibility/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token},cache:'no-store'});}catch{if(current())write.replaceChildren(node('p','','Couldn’t check your purchase.'),btn('Try again',openWriter));return;}
     if(!current()||token!==verification())return;
     if(!e.eligible){write.textContent=e.state==='pending'?'Your review is waiting for moderation.':e.state?'You’ve already submitted an item review.':'You can review this item after a paid order is marked as received.';return;}
     const f=node('form','ka-fb-form'),rating=select([['','Choose stars'],...[5,4,3,2,1].map(n=>[''+n,plural(n,'star')])],'');rating.required=true;
     const ti=node('input');ti.maxLength=80;const message=node('textarea');message.maxLength=500;message.rows=3;
     const send=node('button','ka-fb-send','Submit for moderation');send.type='submit';const result=node('p','ka-fb-muted');result.setAttribute('role','status');
     f.append(node('h5','','Review your item'),field('Your rating',rating),field('Title (optional)',ti),field('Comment (optional)',message),node('small','ka-fb-muted','Your name and order details are not shown. Leave out phone numbers and addresses.'),send,result);
     f.onsubmit=async ev=>{ev.preventDefault();if(!current()||send.disabled)return;if(token!==verification()){result.textContent='Your sign-in changed. Reopen this item before sending.';return;}send.disabled=true;
       try{await req('/reviews',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({listing_id:id,rating:Number(rating.value),title:ti.value.trim(),review_text:message.value.trim()})});if(current())write.textContent='Thanks. Your item review is waiting for moderation.';}
       catch(err){result.textContent=err.message;send.disabled=false;}
     };write.replaceChildren(f);
   }
   write.append(btn('Review this item',openWriter));await load();
 }
 window.KAFeedback={mount};
})();
