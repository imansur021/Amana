/* Amana's public, local-only help content and accessible native-dialog navigator.
 * No AI calls, analytics, account data, search persistence or support sends.
 * Hausa copy is a translation draft pending native-speaker review. */
(function(g){
'use strict';
const topics={
 all:{en:'All topics',ha:'Duk batutuwa'},
 shopping:{en:'Shopping',ha:'Sayayya'},
 delivery:{en:'Delivery & orders',ha:'Isar da kaya da oda'},
 payment:{en:'Payment',ha:'Biya'},
 protection:{en:'Problems & refunds',ha:'Matsala da mayar da kuɗi'},
 account:{en:'Account & selling',ha:'Asusu da sayarwa'}
};
const C={
 en:{title:'Help centre',eyebrow:'KASUWAR AMANA · SUPPORT',intro:'Find clear answers before you shop, pay or contact support.',search:'Search help articles',placeholder:'Try “refund”, “delivery” or “payment”',no:'No matching articles',tryAgain:'Try a shorter word or choose another topic. If you still need help, contact support.',clear:'Clear search',back:'Back to articles',close:'Close help centre',choose:'Choose an article',select:'Select an answer to view practical steps.',result:'articles',topic:'Help topics',contact:'Contact support',contactNote:'Opens WhatsApp with a generic draft. Nothing is sent automatically.',contactFallback:'Open contact information',terms:'Buyer terms',articles:'Help articles',privacy:'Your search stays on this page. No AI or account information is needed.',go:'Open marketplace',orders:'Open order tracking',cart:'Open cart',seller:'Open seller area',saved:'Open saved items',messages:'Open messages',policy:'Read buyer terms',support:'Contact support'},
 ha:{title:'Cibiyar taimako',eyebrow:'KASUWAR AMANA · TAIMAKO',intro:'Nemo amsoshi kafin sayayya, biya ko tuntuɓar masu taimako.',search:'Nemi bayanin taimako',placeholder:'Gwada “kuɗi”, “isar da kaya” ko “oda”',no:'Ba a sami bayanin da ya dace ba',tryAgain:'Gwada wata kalma ko zaɓi wani batu. Idan kana bukatar taimako, tuntuɓi Amana.',clear:'Goge bincike',back:'Komawa ga batutuwa',close:'Rufe cibiyar taimako',choose:'Zaɓi bayani',select:'Zaɓi tambaya don ganin matakan da za ka bi.',result:'batutuwa',topic:'Batutuwa na taimako',contact:'Tuntuɓi Amana',contactNote:'Zai buɗe WhatsApp da saƙon farko kawai. Ba a aika komai kai tsaye ba.',contactFallback:'Duba hanyar tuntuɓa',terms:'Sharuɗɗan sayayya',articles:'Bayanan taimako',privacy:'Bincikenka yana nan a wannan shafin. Ba a bukatar AI ko bayanan asusu.',go:'Buɗe kasuwa',orders:'Buɗe bin diddigin oda',cart:'Buɗe kwando',seller:'Buɗe sashen mai sayarwa',saved:'Buɗe kayan da ka ajiye',messages:'Buɗe saƙonni',policy:'Karanta sharuɗɗa',support:'Tuntuɓi Amana'}
};
const A=[
 {id:'find',topic:'shopping',keywords:'search category color filter specs compare comparison nama bincike launi nauin kaya',action:'go',en:['How do I find and compare products?','Search by name, category, colour or specification. Use filters to narrow results; read the listing rather than relying on photos alone.','Select Compare on up to four loaded products to see differences. Check the real listing and selected option before buying.'],ha:['Yaya zan nemo in kwatanta kaya?','Yi bincike da sunan kaya, rukuni, launi ko siffofinsa. Yi amfani da tacewa; karanta bayanin kayan, ba hoto kaɗai ba.','Zaɓi Compare don kwatanta kaya har huɗu da aka ɗora. Ka duba bayanin kayan da zaɓin da ka yi kafin saye.']},
 {id:'variant',topic:'shopping',keywords:'size variant SKU colour color price quantity stock model iri girma adadi farashi launi',action:'go',en:['How do I choose a colour, size or model?','Open the item and select the actual colour, size or other option. Read the selected option’s price and stock, not just the price range on the card.','Choose a quantity within available stock. Your cart and checkout show the selected options and totals; review them before confirming.'],ha:['Yaya zan zaɓi launi, girma ko iri?','Buɗe kayan ka zaɓi launi, girma ko sauran iri. Duba farashi da adadin da ake da shi na zaɓin, ba iyakar farashin da ke jikin katin kawai ba.','Zaɓi adadin da bai wuce kayan da ake da su ba. Duba zaɓuɓɓuka da jimillar kuɗi a kwando kafin tabbatarwa.']},
 {id:'saved',topic:'shopping',keywords:'wishlist saved favorites favourite save heart recent recently viewed history ajiye baya dubawa',action:'saved',en:['Where can I find saved items?','Use the heart on an item and open Saved items from your account. You may need to verify your email. This is separate from recently viewed items.','Recently viewed products are kept for this visit; clear the list if you no longer want it. Open the listing to check current stock and price.'],ha:['A ina zan ga kayan da na ajiye?','Latsa alamar zuciya a jikin kaya sannan buɗe Saved items a asusunka. Za a iya neman ka tabbatar da imel. Wannan ya bambanta da kayanka da ka duba kwanan nan.','Kayan da ka duba kwanan nan suna cikin wannan ziyarar. Ka goge jerin idan ba ka so. Buɗe shafin kayan don duba farashi da adadinsu na yanzu.']},
 {id:'delivery-area',topic:'delivery',keywords:'shipping ship local nationwide state Katsina Nigeria delivery area outside isar da kaya jiha jigila waje',action:'go',en:['Can I order outside Katsina?','Check the seller’s delivery area on the listing. “Katsina only” is for local delivery; “Nationwide” listings require delivery arrangements with the seller.','Do not assume nationwide delivery is free or already included. Confirm availability, shipping cost and method with the seller before placing an order.'],ha:['Zan iya yin oda daga wajen Katsina?','Duba yankin isar da kaya da mai sayarwa ya nuna. “Katsina only” na isarwa a Katsina ne; “Nationwide” na bukatar ka tattauna tsarin jigila da mai sayarwa.','Kada ka ɗauka cewa isarwa zuwa wasu jihohi kyauta ce ko an haɗa kuɗinta. Tabbatar da samuwar kayan, kuɗin jigila da hanyar isarwa kafin oda.']},
 {id:'delivery-fee',topic:'delivery',keywords:'rider local fee cost shipping estimate Katsina LGA multiple seller fees postage kuɗin jigila dan acaba karamar hukuma',action:'cart',en:['How are delivery charges shown?','For local rider orders, review the delivery charge for your address and seller trips at checkout. The order review is the place to check the actual total.','For nationwide delivery, arrangements can be separate with the seller. Ask for the full cost and delivery method first. Do not treat an estimate as a guarantee.'],ha:['Ta yaya zan san kuɗin isar da kaya?','Idan an yi oda ta direban isar da kaya a Katsina, duba kuɗin isarwa bisa wurin da kake da yawan tafiye-tafiyen masu sayarwa a wajen tabbatar da oda. Duba jimillar kuɗi kafin biya.','Idan za a aika kaya wajen Katsina, tsarin jigila na iya zama na daban da mai sayarwa. Tambayi cikakken kuɗi da hanyar jigila kafin oda. Hasashen lokaci ba alkawari ba ne.']},
 {id:'track',topic:'delivery',keywords:'order status tracking rider late missing arrived not received confirm handoff ga oda bin diddigi jinkiri isowa lambar karba',action:'orders',en:['How do I track or confirm arrival?','Open My orders or Track your order and sign in using the email on your order. Check the status and tracking details; a location or delivery time may not always be available.','Confirm arrival only after you physically receive and check the item. If marked arrived but not received, use order help when available or contact support; do not reveal the handoff code before receiving the order.'],ha:['Yaya zan bi diddigin oda ko tabbatar da isowarsa?','Buɗe My orders ko Track your order, sannan shiga da imel ɗin da ka yi oda da shi. Duba matsayin oda da bayanan bin diddigi; wani lokaci ba za a ga wurin da kaya suke ko lokacin isowarsu ba.','Ka tabbatar da isowar kaya ne kawai bayan ka karɓa kuma ka duba su. Idan an nuna sun iso amma ba ka karɓa ba, yi amfani da taimakon oda idan yana samuwa ko tuntuɓi Amana. Kada ka bayyana lambar karɓa kafin ka karɓi kayan.']},
 {id:'payment',topic:'payment',keywords:'paystack paid charge card transfer bank pending failed retry verify receipt transaction biyan kudi biya banki cire kudi',action:'orders',en:['My payment is pending or failed. What next?','Open your existing order and check its payment status. If money was deducted but payment is not confirmed, do not pay again solely because the status is delayed.','Keep the payment reference and proof privately. Contact Amana through its existing support channel when the order does not confirm; never send a password, OTP or full card information.'],ha:['Biyata tana jiran tabbaci ko ta gaza. Me zan yi?','Buɗe odarka ka duba matsayin biyan kuɗi. Idan an cire kuɗi amma ba a tabbatar da biya ba, kada ka sake biya kawai saboda jinkirin nuna matsayi.','Ajiye lambar biyan kuɗi da shaidar biya a sirrance. Tuntuɓi Amana idan ba a tabbatar da odar ba; kada ka aika kalmar sirri, OTP ko cikakkun bayanan katin banki.']},
 {id:'group',topic:'payment',keywords:'multiple grouped order group cart checkout resume payment reference sellers combined pay separately kwando oda da yawa hada biya',action:'orders',en:['I placed a combined order. Can I pay for each item separately?','A combined order is paid as a group. A child order cannot be paid separately through its individual order screen. Review the group and its total, and follow any payment actions displayed there.','If you already started payment or sent a transfer, check its status before attempting payment again. If the correct group action is unavailable, contact support with the group reference.'],ha:['Na yi oda a haɗe. Zan iya biyan kowanne kaya daban?','Ana biyan odar da aka haɗa gaba ɗaya. Ba za ka biya ɗaya daga cikin ododin ta shafin kayansa daban ba. Duba odar da jimilla sannan bi hanyar biya da aka nuna.','Idan ka riga ka fara biya ko ka tura kuɗi, duba matsayinsu kafin sake biya. Idan ba ka ga hanyar biyan odar ba, tuntuɓi Amana da lambar odar haɗe.']},
 {id:'dispute',topic:'protection',keywords:'dispute issue wrong item damaged defective not as described missing parts proof deadline return refund protection matsala lalacewa mayar da kaya karo tabbatacce shaida',action:'orders',en:['The item is damaged or does not match the listing.','Open the relevant order and Help with this order. Use Report an issue if it is available; the order shows its specific cutoff when it can establish one. Choose a category and describe what happened.','Keep photos of the item, packaging, labels and relevant listing or messages. The form currently sends a description, not evidence files. A report starts review; it does not guarantee a refund. If the form is unavailable, contact support promptly.'],ha:['Kayan sun lalace ko ba su dace da bayanin da aka bayar ba.','Buɗe odar da ta dace sannan Help with this order. Yi amfani da Report an issue idan yana samuwa; idan lokacin ƙarewa ya bayyana, ka bi lokacin da ke wannan odar. Zaɓi nau’in matsala ka bayyana abin da ya faru.','Ajiye hotunan kaya, marufi, lakabi da saƙonnin da suka shafi oda. A yanzu fom ɗin yana aika bayanin rubutu ne, ba hotuna ba. Rahoton matsala zai fara bincike; ba tabbacin mayar da kuɗi ba ne. Idan fom ba ya samuwa, tuntuɓi Amana da wuri.']},
 {id:'refund',topic:'protection',keywords:'refund refunded money back reimbursement transfer bookkeeping refund status receipt mayar da kudi dawo da kudina',action:'orders',en:['Does “Refund status recorded” mean money has arrived?','No. The current order screen may show a recorded refund status, but it does not verify a refund transfer, its amount or receipt.','If you have not received the funds, check your payment records privately and contact support. There is no universal refund deadline or guaranteed free return stated by this help centre.'],ha:['Shin “Refund status recorded” yana nufin kuɗin sun dawo?','A’a. Shafin oda na iya nuna an rubuta matsayin mayar da kuɗi, amma bai tabbatar da tura kuɗin, adadinsu ko karɓarsu ba.','Idan ba ka karɓi kuɗi ba, duba bayanan biyanka a sirrance sannan tuntuɓi Amana. Wannan cibiyar ba ta bada takamaiman lokacin dawo da kuɗi ko tabbacin mayar da kaya kyauta ga kowa ba.']},
 {id:'reviews',topic:'shopping',keywords:'review stars rating seller questions Q&A helpful feedback reviews message product sharhi tambaya kimantawa taurari',action:'go',en:['How do I ask a seller or read reviews?','Open the listing to see available product information and reviews. Where the question or message control is available, use it to ask about specifications, availability or delivery.','After a real purchase, eligible orders can show review actions. Give honest feedback about your experience. Do not share private payment or identity information in public reviews or questions.'],ha:['Yaya zan yi tambaya ga mai sayarwa ko in karanta sharhi?','Buɗe shafin kayan don duba bayanansa da sharhi idan akwai. Idan hanyar tambaya ko saƙo tana samuwa, tambayi siffofin kaya, samuwarsu ko isarwa.','Bayan saye na gaskiya, odar da ta dace na iya nuna hanyar rubuta sharhi. Ka faɗi gaskiya game da abin da ka fuskanta. Kada ka saka bayanan biyan kuɗi ko shaidar kai a sharhin jama’a.']},
 {id:'account',topic:'account',keywords:'login log in sign in email code OTP password account forgot verification privacy security asusu imel kalmar sirri shigowa lambar',action:'orders',en:['I cannot sign in or get my verification code.','Use the same email as your existing account or order. Check your inbox and spam folder, use resend when available, or use the password-reset/code option on the sign-in screen.','Do not share a verification code or password with anyone. If you cannot regain access, contact support using the official link; the help centre itself never asks you for identity documents.'],ha:['Ba zan iya shiga asusu ko samun lambar tabbatarwa ba.','Yi amfani da imel ɗin asusunka ko odarka. Duba akwatin saƙon imel da spam, nemi a sake aika lambar idan akwai ko zaɓi hanyar sake saita kalmar sirri.','Kada ka ba kowa lambar tabbatarwa ko kalmar sirri. Idan ba ka iya dawo da asusunka ba, tuntuɓi Amana ta hanyar da aka nuna; cibiyar taimako ba ta neman takardun shaida.']},
 {id:'sell',topic:'account',keywords:'sell seller register application verified shop store upload product inventory stock seller onboarding sayarwa mai sayarwa shago kaya rajista',action:'seller',en:['How do I sell on Kasuwar Amana?','Open Sell an item. The seller area guides you through the actual application and approval steps; provide required information only through the appropriate signed-in form.','Once eligible, create accurate listings with genuine photos, descriptions, prices and variant stock. Keep inventory up to date, and handle orders through your seller area. Do not assume approval is automatic.'],ha:['Yaya zan fara sayarwa a Kasuwar Amana?','Buɗe Sell an item. Sashen mai sayarwa yana nuna matakan neman shiga da amincewa; saka bayanan da ake bukata kawai ta fom ɗin asusun da ka shiga.','Idan ka cancanta, saka kayan da hotuna na gaskiya, bayani, farashi da adadin kowane iri. Sabunta adadin kaya kuma kula da oda ta sashen mai sayarwa. Kada ka ɗauka cewa amincewa za ta zo kai tsaye.']},
 {id:'contact',topic:'account',keywords:'support help contact whatsapp customer service assistance hotline taimako tuntuɓa tuntuba samun taimako',action:'support',en:['How do I contact Amana safely?','Use the existing Contact support link to open the official WhatsApp channel. The help centre opens a generic draft only; it never sends a message or attaches files.','Keep your order reference available if needed, but never share passwords, verification codes or card details. For urgent order concerns, do not wait for a help article to resolve them.'],ha:['Yaya zan tuntuɓi Amana cikin aminci?','Yi amfani da Contact support don buɗe hanyar WhatsApp ta Amana. Cibiyar taimako tana buɗe saƙon farko kawai; ba ta aika saƙo ko haɗa takardu da kanta.','Ajiye lambar odarka idan an bukata, amma kada ka raba kalmomin sirri, lambobin tabbatarwa ko bayanan kati. Idan matsalar oda tana bukatar gaggawa, tuntuɓi Amana.']}
];
const normalize=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[Ɓɓ]/g,'b').replace(/[Ɗɗ]/g,'d').replace(/[Ƙƙ]/g,'k').replace(/[Ƴƴ]/g,'y').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function search(q,topic='all'){
 const words=normalize(q).split(' ').filter(Boolean).slice(0,15);
 const list=A.filter(a=>topic==='all'||a.topic===topic).map((a,index)=>{
  const title=normalize(a.en[0]+' '+a.ha[0]),kw=normalize(a.keywords),body=normalize(a.en.slice(1).join(' ')+' '+a.ha.slice(1).join(' '));
  const score=words.reduce((sum,w)=>sum+(title.includes(w)?6:kw.includes(w)?4:body.includes(w)?1:0),0);
  return {a,index,match:!words.length||words.every(w=>title.includes(w)||kw.includes(w)||body.includes(w)),score};
 });
 return list.filter(r=>r.match).sort((a,b)=>b.score-a.score||a.index-b.index).map(r=>r.a);
}
function byId(id){return A.find(a=>a.id===id);}
const safeTopic=t=>Object.hasOwn(topics,t)?t:'all';
const el=(tag,classes,text)=>{const n=g.document.createElement(tag);if(classes)n.className=classes;if(text!==undefined)n.textContent=text;return n;};
let d,lang='en',topic='all',selected=null,trigger=null,initialised=false,returnFocus=true;
function supportURL(){try{const candidate=g.waLink?.('Hi Kasuwar Amana, I need help.');return /^https:\/\/wa\.me\/\d+(?:\?text=[^\s]*)?$/.test(candidate)?candidate:'terms.html#contact';}catch(_){return 'terms.html#contact';}}
function activeText(){return C[lang];}
function labelAction(action){
 const map={go:'go',orders:'orders',cart:'cart',seller:'seller',saved:'saved',messages:'messages',policy:'policy',support:'support'};
 return activeText()[map[action]||'support'];
}
function inMarketplace(){return !!g.document.getElementById('panelMarket');}
function close(restore=true){returnFocus=restore;if(d?.open)d.close();}
function navigate(action){
 const onMarket=inMarketplace();
 close(false);
 if(action==='orders'&&g.document.getElementById('ordersPanel')){
  const panel=g.document.getElementById('ordersPanel');
  const dest=panel.style.display==='none'?['emailInput','passwordInput','codeInput','newPasswordInput'].map(id=>g.document.getElementById(id)).find(n=>n&&n.getClientRects().length):panel;
  if(dest){dest.setAttribute('tabindex',dest===panel?'-1':'0');dest.focus();dest.scrollIntoView({block:'start'});}
  return;
 }
 if(onMarket){
  if(action==='go'&&typeof g.handleBottomNavClick==='function'){g.handleBottomNavClick('home');g.document.getElementById('products')?.focus();return;}
  if(action==='orders'&&typeof g.switchTab==='function'&&typeof g.toggleMyOrders==='function'){g.switchTab('market');g.toggleMyOrders();focusPanel('myOrdersSection');return;}
  if(action==='saved'&&typeof g.switchTab==='function'&&typeof g.toggleSavedItems==='function'){g.switchTab('market');g.toggleSavedItems();focusPanel('savedItemsSection');return;}
  if(action==='cart'&&typeof g.handleBottomNavClick==='function'){g.handleBottomNavClick('cart');focusPanel('cartSection');return;}
  if(action==='seller'&&typeof g.handleBottomNavClick==='function'){g.handleBottomNavClick('sell');focusPanel('panelSell');return;}
 }
 const dest={orders:'status.html',seller:'app.html#sell',policy:'terms.html#escrow',go:'./',cart:'./',saved:'./',messages:'./'}[action]||'./';
 g.location.href=dest;
}
function focusPanel(id){let n=g.document.getElementById(id);if(!n?.getClientRects().length){const modal=g.document.querySelector('#orderOverlay.open');n=modal?.querySelector('input:not([type=hidden]),button,select,textarea')||modal?.querySelector('#orderModal');}if(n&&n.getClientRects().length){if(!n.matches('input,button,select,textarea,a,[tabindex]'))n.setAttribute('tabindex','-1');n.focus({preventScroll:true});}}
function paintChrome(){
 const c=activeText();d.lang=lang;
 d.querySelector('#kaHelpTitle').textContent=c.title;d.querySelector('.ka-help-eyebrow').textContent=c.eyebrow;
 d.querySelector('.ka-help-intro').textContent=c.intro;
 d.querySelector('label[for=kaHelpSearch]').textContent=c.search;
 const q=d.querySelector('#kaHelpSearch');q.placeholder=c.placeholder;
 d.querySelector('[data-help-clear]').textContent=c.clear;
 d.querySelector('[data-help-clear]').hidden=!q.value;
 d.querySelector('[data-help-close]').setAttribute('aria-label',c.close);
 d.querySelector('.ka-help-topics').setAttribute('aria-label',c.topic);
 d.querySelector('.ka-help-results').setAttribute('aria-label',c.articles);
 d.querySelector('.ka-help-privacy').textContent=c.privacy;
 const support=d.querySelector('[data-help-support]'),url=supportURL();
 support.textContent=url.startsWith('https:')?c.contact:c.contactFallback;support.href=url;
 d.querySelector('.ka-help-contact-note').textContent=url.startsWith('https:')?c.contactNote:'';
 d.querySelector('[data-help-terms]').textContent=c.terms;
 for(const b of d.querySelectorAll('[data-help-lang]'))b.setAttribute('aria-pressed',String(b.dataset.helpLang===lang));
}
function paint(){
 paintChrome();
 const c=activeText(),chips=d.querySelector('.ka-help-topics');
 chips.replaceChildren();
 for(const [key,labels] of Object.entries(topics)){
  const b=el('button','ka-help-topic',labels[lang]);b.type='button';b.dataset.helpTopic=key;b.setAttribute('aria-pressed',String(topic===key));chips.append(b);
 }
 const found=search(d.querySelector('#kaHelpSearch').value,topic);
 d.querySelector('.ka-help-count').textContent=found.length+' '+c.result;
 const host=d.querySelector('.ka-help-results');host.replaceChildren();
 if(!found.length){const empty=el('div','ka-help-empty');empty.append(el('strong','',c.no),el('p','',c.tryAgain));host.append(empty);}
 for(const a of found){
  const b=el('button','ka-help-row');b.type='button';b.dataset.helpArticle=a.id;b.setAttribute('aria-current',selected===a.id?'true':'false');
  const group=el('span','ka-help-row-topic',topics[a.topic][lang]);const title=el('strong','',a[lang][0]);const arrow=el('span','ka-help-arrow','›');arrow.setAttribute('aria-hidden','true');b.append(group,title,arrow);host.append(b);
 }
 drawArticle();
}
function drawArticle(){
 const c=activeText(),host=d.querySelector('.ka-help-article'),a=byId(selected);host.replaceChildren();d.dataset.selected=a?'yes':'no';
 if(!a){const empty=el('div','ka-help-welcome');empty.append(el('div','ka-help-welcome-mark','?'),el('h3','',c.choose),el('p','',c.select));host.append(empty);return;}
 const back=el('button','ka-help-back','← '+c.back);back.type='button';back.dataset.helpBack='1';host.append(back);
 host.append(el('p','ka-help-row-topic',topics[a.topic][lang]));
 const heading=el('h3','ka-help-article-title',a[lang][0]);heading.id='kaHelpArticleTitle';heading.tabIndex=-1;host.append(heading);
 const steps=el('ol','ka-help-steps');for(const p of a[lang].slice(1)){const li=el('li');li.append(el('p','',p));steps.append(li);}host.append(steps);
 if(a.action==='support'){const url=supportURL();const link=el('a','ka-help-primary',url.startsWith('https:')?c.contact:c.contactFallback);link.href=url;link.target='_blank';link.rel='noopener noreferrer';host.append(link);}
 else if(!inMarketplace()&&['saved','cart','messages'].includes(a.action)){const b=el('button','ka-help-primary',c.go);b.type='button';b.dataset.helpAction='go';host.append(b);}
 else {const b=el('button','ka-help-primary',labelAction(a.action));b.type='button';b.dataset.helpAction=a.action;host.append(b);}
}
function showArticle(id){if(!byId(id))return;selected=id;paint();d.querySelector('.ka-help-article')?.scrollTo({top:0,behavior:'instant'});d.querySelector('#kaHelpArticleTitle')?.focus();}
function reopenResults(){const prior=selected;selected=null;paint();const b=[...d.querySelectorAll('[data-help-article]')].find(x=>x.dataset.helpArticle===prior);(b||d.querySelector('#kaHelpSearch')).focus();}
function relabelLaunchers(){const ha=g.KasuwaramanaI18n?.getLang?.()==='ha'||g.document.documentElement.lang==='ha';for(const n of g.document.querySelectorAll('[data-help-launch-text]'))n.textContent=ha?C.ha.title:C.en.title;}
function init(){
 if(initialised||!g.document?.body)return;initialised=true;d=el('dialog','ka-help-dialog');d.id='kaHelpDialog';d.setAttribute('aria-labelledby','kaHelpTitle');
 d.innerHTML='<div class="ka-help-frame"><header class="ka-help-head"><div><small class="ka-help-eyebrow"></small><h2 id="kaHelpTitle"></h2><p class="ka-help-intro"></p></div><button type="button" class="ka-help-close" data-help-close>×</button></header><div class="ka-help-lang" role="group" aria-label="Language"><button type="button" data-help-lang="en" lang="en">English</button><button type="button" data-help-lang="ha" lang="ha">Hausa</button></div><div class="ka-help-browse"><label for="kaHelpSearch"></label><div class="ka-help-search-row"><input id="kaHelpSearch" type="search" autocomplete="off" maxlength="120" /><button type="button" data-help-clear hidden></button></div><div class="ka-help-topics" role="group"></div><p class="ka-help-count" role="status" aria-live="polite"></p></div><div class="ka-help-body"><nav class="ka-help-results"></nav><section class="ka-help-article"></section></div><footer class="ka-help-foot"><div><p class="ka-help-privacy"></p><p class="ka-help-contact-note"></p></div><div class="ka-help-foot-links"><a data-help-support target="_blank" rel="noopener noreferrer"></a><a href="terms.html#escrow" data-help-terms target="_blank" rel="noopener noreferrer"></a></div></footer></div>';
 g.document.body.append(d);relabelLaunchers();g.document.addEventListener('kasuwaramana:langchange',relabelLaunchers);
 d.addEventListener('input',e=>{if(e.target.id==='kaHelpSearch'){selected=null;paint();}});
 d.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-help-close'))close();
  else if(b.hasAttribute('data-help-clear')){d.querySelector('#kaHelpSearch').value='';selected=null;paint();d.querySelector('#kaHelpSearch').focus();}
  else if(b.dataset.helpLang==='en'||b.dataset.helpLang==='ha'){lang=b.dataset.helpLang;paint();d.querySelector('[data-help-lang="'+lang+'"]').focus();}
  else if(b.dataset.helpTopic){topic=safeTopic(b.dataset.helpTopic);selected=null;paint();d.querySelector('[data-help-topic="'+topic+'"]').focus();}
  else if(b.dataset.helpArticle)showArticle(b.dataset.helpArticle);
  else if(b.hasAttribute('data-help-back'))reopenResults();
  else if(b.dataset.helpAction)navigate(b.dataset.helpAction);
 });
 // The existing marketplace has document-wide Escape and Tab handlers
 // for its older custom panels. Keep this top-layer dialog's Escape/Tab
 // contained so closing help never also closes the buyer's account panel
 // or steals keyboard focus. Native Tab behaviour remains intact.
 d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.key==='Tab')e.stopPropagation();});
 d.addEventListener('cancel',e=>{e.preventDefault();close();});
 d.addEventListener('close',()=>{if(returnFocus&&trigger?.isConnected)trigger.focus();trigger=null;});
 g.document.addEventListener('click',e=>{const b=e.target.closest('[data-ka-help-open]');if(!b)return;e.preventDefault();open(b.dataset.kaHelpOpen,b);});
}
function open(context='all',source){
 init();if(!d||d.open)return;trigger=source||g.document.activeElement;returnFocus=true;
 lang=g.KasuwaramanaI18n?.getLang?.()==='ha'||g.document.documentElement.lang==='ha'?'ha':(lang==='ha'?'ha':'en');
 topic=safeTopic(context);selected=null;d.querySelector('#kaHelpSearch').value='';paint();d.showModal();d.querySelector('#kaHelpSearch').focus();
}
const api={articles:A,topics,search,normalize,byId,open};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(g){g.KAHelp=api;if(g.document)g.document.addEventListener('DOMContentLoaded',init);}
})(typeof window!=='undefined'?window:globalThis);
