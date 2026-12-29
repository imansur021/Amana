/* Foreground navigation for existing market side panels.
 * Does not open/close panels, change orders, or override real modal traps. */
(function(root){
'use strict';
const FALLBACK_IDS=['accountHubSection','myOrdersSection','myOffersSection','myStoreSection',
  'myMessagesSection','messageThreadSection','myProfileSection','savedItemsSection','sellerSearchSection',
  'sellerProfileSection','listingDetailSection','buyerProfileSection','cartSection'];
const CONTROL='button,a[href],input:not([type=hidden]),select,textarea,[tabindex],[contenteditable="true"]';
const ROOTS=['.ka-skip','.ka-utilities','.site-header','.ka-footer','.float-stack','#browse','#panelSell'];
function init(doc){
  if(!doc||!doc.body||!doc.getElementById('panelMarket'))return;
  const ids=Array.isArray(root.MARKET_SIDE_PANEL_IDS)?root.MARKET_SIDE_PANEL_IDS:FALLBACK_IDS;
  const panels=ids.map(id=>doc.getElementById(id)).filter(Boolean);
  const nav=doc.querySelector('.bottom-nav');
  let foreground=null,origin=null,journeyOrigin=null,lastActivation=null,queued=false;
  let temporaryTabs=new Set(),ownedInert=new Set();
  function visible(el){
    if(!el||!el.isConnected||el.hidden||el.style?.display==='none'||!el.getClientRects().length)return false;
    const style=root.getComputedStyle(el);
    return style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse';
  }
  function enabled(el){return !!el&&!el.disabled&&!el.closest('[inert],[aria-hidden="true"]');}
  function currentPanel(){
    // Existing handlers set exactly one market panel visible. Trust final
    // visibility after their class/style observers, not a click's intent.
    const visiblePanels=panels.filter(visible);
    return visiblePanels.find(p=>p.classList.contains('mobile-overlay-panel'))||visiblePanels[0]||null;
  }
  function covers(panel){return visible(panel)&&panel.classList.contains('mobile-overlay-panel');}
  function navVisible(){return visible(nav)&&!doc.body.classList.contains('listing-detail-open');}
  function modalOpen(){
    if(doc.querySelector('dialog[open],#orderOverlay.open,#kaLightboxRoot.open'))return true;
    return [...doc.querySelectorAll('[role="dialog"][aria-modal="true"]')].some(el=>el!==foreground&&visible(el));
  }
  function scopeAllows(el,panel=foreground){
    return !!el&&!!panel&&(panel.contains(el)||(covers(panel)&&navVisible()&&nav.contains(el)));
  }
  function captureRecord(el){
    if(!el||el===doc.body||el===doc.documentElement)return null;
    const card=el.closest?.('[data-id].ka-item,[data-id].ka-feature,[data-id].ka-store-item');
    return {node:el,id:el.id||null,cardId:card?.dataset.id||null,action:el.dataset?.action||'open'};
  }
  function restoreCandidate(record){
    if(!record)return null;
    const good=el=>visible(el)&&enabled(el)&&typeof el.focus==='function'&&el!==doc.body;
    if(good(record.node))return record.node;
    if(record.id){const e=doc.getElementById(record.id);if(good(e))return e;}
    if(record.cardId){
      const cards=doc.querySelectorAll('[data-id].ka-item,[data-id].ka-feature,[data-id].ka-store-item');
      for(const card of cards){
        if(card.dataset.id!==record.cardId)continue;
        const control=[...card.querySelectorAll('[data-action]')].find(e=>e.dataset.action===record.action&&good(e))||
          card.querySelector('[data-action="open"]');
        if(good(control))return control;
      }
    }
    return null;
  }
  function activeTrigger(){
    const fresh=lastActivation&&Date.now()-lastActivation.at<2000?lastActivation.record:null;
    return fresh||captureRecord(doc.activeElement);
  }
  function rememberActivation(e){
    const el=e.target.closest?.(CONTROL)||doc.activeElement;
    if(el&&el!==doc.body)lastActivation={record:captureRecord(el),at:Date.now()};
  }
  function recordTemporaryTab(el){
    if(el&&!el.hasAttribute('tabindex')&&el.tabIndex<0){
      el.setAttribute('tabindex','-1');temporaryTabs.add(el);
    }
  }
  function discardTemporaryTabs(){
    for(const el of temporaryTabs)if(el.isConnected&&el.getAttribute('tabindex')==='-1')el.removeAttribute('tabindex');
    temporaryTabs.clear();
  }
  function hitVisible(el){
    if(!visible(el)||!enabled(el))return false;
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(x<0||x>=root.innerWidth||y<0||y>=root.innerHeight)return false;
    const top=doc.elementFromPoint(x,y);return !!top&&el.contains(top);
  }
  function focus(el,restore=false){
    if(!visible(el)||!enabled(el))return false;
    recordTemporaryTab(el);
    if(restore&&!hitVisible(el))el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    try{el.focus({preventScroll:true});}catch{return false;}
    return doc.activeElement===el;
  }
  function candidates(panel){
    if(!panel)return [];
    const nodes=[...panel.querySelectorAll(CONTROL)];
    if(covers(panel)&&navVisible())nodes.push(...nav.querySelectorAll(CONTROL));
    return nodes.filter(e=>e.tabIndex>=0&&visible(e)&&enabled(e));
  }
  function focusPanel(panel){
    if(!panel||modalOpen())return false;
    if(panel.id==='listingDetailSection'&&focus(panel.querySelector('.listing-detail-back')))return true;
    // Give keyboard users context on full-screen and inline buyer panels,
    // without interrupting a specific input that its existing handler focused.
    const title=panel.querySelector('.cart-page-title,.account-hub-name,h1,h2,h3,[id$="Heading"]');
    if(title&&focus(title))return true;
    for(const e of candidates(panel))if(focus(e))return true;
    return focus(panel);
  }
  function desiredInert(panel){
    const result=new Set();
    if(!covers(panel))return result;
    for(const selector of ROOTS)for(const el of doc.querySelectorAll(selector))
      if(el!==panel&&!el.contains(panel)&&!panel.contains(el))result.add(el);
    // Restrict covered market siblings, but never inert the main ancestor
    // or a top-layer native/custom modal. Hidden siblings already do not
    // participate; avoid making a newly opened panel temporarily inert.
    for(const el of panel.parentElement?.children||[])
      if(el!==panel&&visible(el)&&el.classList.contains('my-listings'))result.add(el);
    if(nav&&!navVisible())result.add(nav);
    return result;
  }
  function applyBackground(panel){
    const wanted=desiredInert(panel);
    for(const el of [...ownedInert]){
      if(!wanted.has(el)){el.removeAttribute('inert');ownedInert.delete(el);}
    }
    for(const el of wanted)if(!el.hasAttribute('inert')){
      el.setAttribute('inert','');ownedInert.add(el);
    }
  }
  function fallback(){
    const choices=[doc.querySelector('.bottom-nav .bottom-nav-item.active'),doc.getElementById('marketSearchInput'),
      doc.getElementById('products'),doc.getElementById('panelSell')];
    return choices.find(e=>visible(e)&&enabled(e))||null;
  }
  let contentObserver=null;
  function observeContent(panel){
    contentObserver?.disconnect();
    if(panel&&root.MutationObserver){
      contentObserver=new root.MutationObserver(()=>schedule());
      contentObserver.observe(panel,{childList:true,subtree:true});
    }
  }
  function sync(){
    queued=false;
    const next=currentPanel(),previous=foreground;
    if(next===previous){
      applyBackground(next);
      // Dynamic carts/orders can replace the focused row. Keep focus in
      // the visible overlay without stealing focus from native dialogs,
      // its own live controls, or the intentionally visible bottom nav.
      if(covers(next)&&!modalOpen()&&!scopeAllows(doc.activeElement,next))focusPanel(next);
      return;
    }
    const trigger=activeTrigger(),previousOrigin=origin;
    lastActivation=null;
    discardTemporaryTabs();
    foreground=next;
    applyBackground(next);
    observeContent(next);
    if(next){
      if(!previous)journeyOrigin=trigger;
      else if(trigger?.node&&visible(trigger.node)&&!previous.contains(trigger.node)&&nav?.contains(trigger.node))journeyOrigin=trigger;
      origin=trigger;
      if(modalOpen())return;
      // Returning from a product to its original seller panel, for
      // example: restore that original visible product control, not an
      // arbitrary heading, if it belongs to the new foreground.
      if(doc.activeElement&&next.contains(doc.activeElement)&&visible(doc.activeElement))return;
      const returning=restoreCandidate(previousOrigin);
      if(returning&&next.contains(returning)&&focus(returning,true))return;
      focusPanel(next);
      return;
    }
    // Leaving a panel must not override checkout/help/lightbox focus
    // management, or a deliberate visible nav click asking to go home.
    origin=null;
    if(modalOpen()){journeyOrigin=null;return;}
    const current=doc.activeElement;
    if(current&&current!==doc.body&&visible(current)&&enabled(current)&&!previous?.contains(current)&&hitVisible(current)){
      journeyOrigin=null;return;
    }
    const restore=restoreCandidate(previousOrigin)||restoreCandidate(journeyOrigin)||fallback();
    journeyOrigin=null;
    if(restore)focus(restore,true);
  }
  function schedule(){
    if(queued)return;queued=true;
    root.queueMicrotask(sync);
  }
  doc.addEventListener('click',rememberActivation,true);
  doc.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){rememberActivation(e);return;}
    // Native help/compare/watchlist dialogs, checkout and photo viewer
    // keep their existing focus management. Only wrap Tab for a market
    // overlay; desktop inline pages should retain native document order.
    if(e.key!=='Tab'||e.defaultPrevented||!covers(foreground)||modalOpen())return;
    const items=candidates(foreground),active=doc.activeElement;
    if(!items.length){e.preventDefault();focusPanel(foreground);return;}
    const index=items.indexOf(active);
    if(index<0){
      e.preventDefault();focus(items[e.shiftKey?items.length-1:0],true);return;
    }
    if((e.shiftKey&&index===0)||(!e.shiftKey&&index===items.length-1)){
      e.preventDefault();focus(items[e.shiftKey?items.length-1:0],true);
    }
  },true);
  doc.addEventListener('focusin',()=>{
    if(covers(foreground)&&!modalOpen()&&!scopeAllows(doc.activeElement))schedule();
  });
  const observer=new root.MutationObserver(schedule);
  for(const el of panels)observer.observe(el,{attributes:true,attributeFilter:['class','style','hidden']});
  observer.observe(doc.body,{attributes:true,attributeFilter:['class']});
  const market=doc.getElementById('panelMarket');
  if(market)observer.observe(market,{attributes:true,attributeFilter:['class','style','hidden']});
  root.addEventListener('resize',schedule,{passive:true});
  schedule();
}
root.KAPanelFocus={init};
if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>init(document),{once:true});
  else init(document);
}
})(typeof window==='undefined'?globalThis:window);
