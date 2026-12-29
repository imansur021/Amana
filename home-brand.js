/* Responsive home chrome; moves the existing language control instead of cloning
 * it, and reflects the actual visible navigation view. No API/feature changes. */
(function(){
 'use strict';
 function init(){
  const utility=document.querySelector('.ka-utilities>.ka-container'),header=document.querySelector('.ka-header'),language=document.getElementById('kaLanguage'),actions=document.querySelector('.ka-header .ka-actions');
  const media=window.matchMedia('(max-width: 780px)');
  if(utility&&header&&language&&actions){
   const anchor=document.createComment('Amana: stable location for the existing language selector');
   utility.insertBefore(anchor,language);
   function layout(){
    const focus=language.contains(document.activeElement)?document.activeElement:null;
    if(media.matches&&language.parentElement!==header)header.insertBefore(language,actions);
    else if(!media.matches&&language.parentElement!==utility)anchor.parentNode.insertBefore(language,anchor.nextSibling);
    if(focus?.isConnected)focus.focus({preventScroll:true});
    if(typeof window.syncHeaderHeight==='function')window.syncHeaderHeight();
   }
   layout();media.addEventListener?.('change',layout);
  }
  const nav=document.querySelector('.bottom-nav'),market=document.getElementById('panelMarket'),sell=document.getElementById('panelSell');
  if(!nav||!market||!sell)return;
  const panels={
   cart:['cartSection'],
   sellers:['sellerSearchSection','sellerProfileSection'],
   inbox:['myMessagesSection','messageThreadSection'],
   account:['accountHubSection','myOrdersSection','myOffersSection','myStoreSection','myProfileSection','savedItemsSection','buyerProfileSection']
  };
  const ids={home:'navHomeBtn',sellers:'navSellersearchBtn',sell:'navSellBtn',cart:'navCartBtn',inbox:'navMessagesBtn',account:'navProfileBtn'};
  const visible=id=>{const n=document.getElementById(id);return !!(n&&n.style.display!=='none'&&n.getClientRects().length);};
  function sync(){
   let current='home';
   if(sell.classList.contains('active'))current='sell';
   else if(market.classList.contains('active')){
    for(const [kind,list] of Object.entries(panels))if(list.some(visible)){current=kind;break;}
   }
   for(const [kind,id] of Object.entries(ids)){
    const b=document.getElementById(id);if(!b)continue;
    b.classList.toggle('active',kind===current);
    if(kind===current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
   }
  }
  let queued=false;function queue(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;sync();});}
  const observer=new MutationObserver(queue);
  for(const id of ['panelMarket','panelSell','browse','listingDetailSection',...Object.values(panels).flat()]){
   const node=document.getElementById(id);if(node)observer.observe(node,{attributes:true,attributeFilter:['style','class','hidden']});
  }
  nav.addEventListener('click',queue);media.addEventListener?.('change',queue);sync();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
