/* ============================================================
   Kasuwar Amana — Listing Enhancements
   Sale countdown timers, image gallery/lightbox, quick view modal,
   and advanced sort/filter — built against the REAL listing shape
   used by index.html/app.html (item_name, price_ngn, photo_urls,
   category, subcategory, condition, stock_qty, always_in_stock,
   variants, seller, created_at). No field this file needs is
   invented — where a feature depends on data the backend doesn't
   send yet (sale_end_at for the countdown, discount_percent for
   "on sale"), the function checks for it and renders nothing if
   it's missing, instead of faking numbers.
   ============================================================ */
(function(global){
  'use strict';

  function esc(str){
    var d = document.createElement('div');
    d.textContent = (str == null ? '' : String(str));
    return d.innerHTML.replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function ngn(n){
    if(typeof global.formatNGN === 'function') return global.formatNGN(n);
    return '₦' + Number(n || 0).toLocaleString('en-NG');
  }

  /* ---------------------------------------------------------
     1. SALE COUNTDOWN TIMERS
     Opt-in: only renders if listing.sale_end_at is a valid,
     future ISO date. Real listings don't have this field yet —
     add it in the DB/API and these start working with no other
     changes.
     --------------------------------------------------------- */
  var countdownTimers = {};

  function renderSaleCountdown(listing){
    if(!listing || !listing.sale_end_at) return '';
    var end = new Date(listing.sale_end_at).getTime();
    if(isNaN(end) || end <= Date.now()) return '';
    var id = 'saleCountdown-' + listing.id;
    setTimeout(function(){ startCountdown(id, listing.sale_end_at, false); }, 0);
    return '<div class="sale-countdown-full" id="' + id + '">' +
      '<span class="sc-label">&#9200; SALE ENDS IN</span>' +
      '<span class="sc-time">--:--:--</span>' +
    '</div>';
  }

  function renderCompactCountdown(listing){
    if(!listing || !listing.sale_end_at) return '';
    var end = new Date(listing.sale_end_at).getTime();
    if(isNaN(end) || end <= Date.now()) return '';
    var id = 'saleCountdownCompact-' + listing.id;
    setTimeout(function(){ startCountdown(id, listing.sale_end_at, true); }, 0);
    return '<div class="sale-countdown-compact" id="' + id + '">&#9200; …</div>';
  }

  function formatCountdown(msLeft, compact){
    if(msLeft <= 0) return compact ? 'Sale ended' : 'SALE ENDED';
    var totalSec = Math.floor(msLeft / 1000);
    var days = Math.floor(totalSec / 86400);
    var hours = Math.floor((totalSec % 86400) / 3600);
    var mins = Math.floor((totalSec % 3600) / 60);
    var secs = totalSec % 60;
    if(compact){
      if(days >= 1) return days + ' day' + (days === 1 ? '' : 's') + ' left';
      if(hours >= 1) return hours + 'h ' + mins + 'm left';
      return mins + 'm ' + secs + 's left';
    }
    if(days >= 1) return days + 'd ' + hours + 'h ' + mins + 'm';
    return (hours < 10 ? '0' : '') + hours + 'h ' +
           (mins < 10 ? '0' : '') + mins + 'm ' +
           (secs < 10 ? '0' : '') + secs + 's';
  }

  function startCountdown(elementId, endDateStr, compact){
    var end = new Date(endDateStr).getTime();
    if(countdownTimers[elementId]) clearInterval(countdownTimers[elementId]);

    function tick(){
      var el = document.getElementById(elementId);
      if(!el){ clearInterval(countdownTimers[elementId]); delete countdownTimers[elementId]; return; }
      var msLeft = end - Date.now();
      var text = formatCountdown(msLeft, compact);
      if(compact){
        el.innerHTML = '&#9200; ' + esc(text);
      } else {
        var timeEl = el.querySelector('.sc-time');
        if(timeEl) timeEl.textContent = text;
        if(msLeft <= 0) el.classList.add('sc-ended');
      }
      if(msLeft <= 0){ clearInterval(countdownTimers[elementId]); delete countdownTimers[elementId]; }
    }
    tick();
    countdownTimers[elementId] = setInterval(tick, 1000);
  }

  /* ---------------------------------------------------------
     2. IMAGE GALLERY + LIGHTBOX
     A reusable full-screen lightbox that any page can open from
     an existing photo array — used to upgrade the market-card /
     listing-detail photos into a tap-to-zoom viewer without
     touching how those photos are fetched or cached.
     --------------------------------------------------------- */
  var lightboxReturnFocus=null,lightboxPreviousOverflow='';
  var lightboxState = { photos: [], index: 0, name: '', zoomed: false };

  function ensureLightboxRoot(){
    var root = document.getElementById('kaLightboxRoot');
    if(root) return root;
    root = document.createElement('div');
    root.id = 'kaLightboxRoot';
    root.className = 'ka-lightbox';
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Product photo viewer');
    root.innerHTML =
      '<div class="ka-lightbox-backdrop" onclick="KAEnhancements.closeLightbox()"></div>' +
      '<button type="button" class="ka-lightbox-close" aria-label="Close" onclick="KAEnhancements.closeLightbox()">&times;</button>' +
      '<button type="button" class="ka-lightbox-nav prev" aria-label="Previous photo" onclick="KAEnhancements.navigateLightbox(-1)">&#8249;</button>' +
      '<div class="ka-lightbox-frame" id="kaLightboxFrame" ' +
        'ontouchstart="KAEnhancements.lightboxTouchStart(event)" ' +
        'ontouchmove="KAEnhancements.lightboxTouchMove(event)" ' +
        'ontouchend="KAEnhancements.lightboxTouchEnd(event)"></div>' +
      '<button type="button" class="ka-lightbox-nav next" aria-label="Next photo" onclick="KAEnhancements.navigateLightbox(1)">&#8250;</button>' +
      '<div class="ka-lightbox-toolbar"><button type="button" class="ka-lightbox-zoom" aria-pressed="false" onclick="KAEnhancements.toggleLightboxZoom()">Zoom in</button><div class="ka-lightbox-counter" id="kaLightboxCounter" aria-live="polite"></div></div>';
    document.body.appendChild(root);
    return root;
  }

  function isVideoSrc(url){ return /\.(mp4|mov)($|\?)/i.test(url || ''); }

  function openLightbox(photoUrls, startIndex, name){
    if(!photoUrls || !photoUrls.length) return;
    lightboxState.photos = photoUrls;
    lightboxState.index = Math.max(0,Math.min(photoUrls.length-1,Number(startIndex)||0));
    lightboxState.name = name || '';
    lightboxState.zoomed = false;
    var root = ensureLightboxRoot();
    if(!root.classList.contains('open')){lightboxReturnFocus=document.activeElement;lightboxPreviousOverflow=document.body.style.overflow;}
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    renderLightboxFrame();
    root.querySelector('.ka-lightbox-close').focus();
    document.addEventListener('keydown', handleLightboxKeydown,true);
  }

  function closeLightbox(){
    var root = document.getElementById('kaLightboxRoot');
    if(!root?.classList.contains('open'))return;
    root.classList.remove('open');root.querySelector('#kaLightboxFrame').replaceChildren();
    if(lightboxReturnFocus?.isConnected)lightboxReturnFocus.focus();
    root.setAttribute('aria-hidden','true');
    document.body.style.overflow=lightboxPreviousOverflow;
    document.removeEventListener('keydown', handleLightboxKeydown,true);
  }

  function navigateLightbox(direction){
    var n = lightboxState.photos.length;
    if(!n) return;
    lightboxState.index = (lightboxState.index + direction + n) % n;
    lightboxState.zoomed = false;
    renderLightboxFrame();
  }

  // Double-tap (touch) or double-click (desktop) toggles a 2x zoom on
  // the current image — video slides ignore this entirely, since
  // zooming a video doesn't make sense the way it does for a photo.
  function toggleLightboxZoom(){
    if(isVideoSrc(lightboxState.photos[lightboxState.index])) return;
    lightboxState.zoomed = !lightboxState.zoomed;
    var img = document.getElementById('kaLightboxImg');
    if(img) img.classList.toggle('zoomed', lightboxState.zoomed);
    var zoom=document.querySelector('.ka-lightbox-zoom');if(zoom){zoom.textContent=lightboxState.zoomed?'Zoom out':'Zoom in';zoom.setAttribute('aria-pressed',String(lightboxState.zoomed));}
  }

  function renderLightboxFrame(){
    var frame = document.getElementById('kaLightboxFrame');
    var counter = document.getElementById('kaLightboxCounter');
    if(!frame) return;
    var url = lightboxState.photos[lightboxState.index];
    var safeName = esc(lightboxState.name || '');
    frame.innerHTML = isVideoSrc(url)
      ? '<video id="kaLightboxImg" src="' + esc(url) + '" controls playsinline autoplay></video>'
      : '<img id="kaLightboxImg" src="' + esc(url) + '" alt="' + safeName + '" ondblclick="KAEnhancements.toggleLightboxZoom()">';
    if(counter) counter.textContent = (lightboxState.index + 1) + ' / ' + lightboxState.photos.length;
    var zoom=document.querySelector('.ka-lightbox-zoom');if(zoom){zoom.hidden=isVideoSrc(url);zoom.textContent='Zoom in';zoom.setAttribute('aria-pressed','false');}
    document.querySelectorAll('.ka-lightbox-nav').forEach(b=>b.hidden=lightboxState.photos.length<2);
  }

  var lightboxTouch = { startX: 0, startY: 0, lastTap: 0, dragging: false };

  function lightboxTouchStart(e){
    var t = e.touches[0];
    lightboxTouch.startX = t.clientX;
    lightboxTouch.startY = t.clientY;
    lightboxTouch.dragging = false;
    // Simple double-tap detection: two touchstarts within 300ms toggles
    // zoom, same gesture buyers already expect from photo apps.
    var now = Date.now();
    if(now - lightboxTouch.lastTap < 300){
      toggleLightboxZoom();
      lightboxTouch.lastTap = 0;
    } else {
      lightboxTouch.lastTap = now;
    }
  }

  function lightboxTouchMove(e){
    if(lightboxState.zoomed) return; // let a zoomed image pan natively instead of swiping slides
    var t = e.touches[0];
    var dx = t.clientX - lightboxTouch.startX, dy = t.clientY - lightboxTouch.startY;
    if(!lightboxTouch.dragging && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) lightboxTouch.dragging = true;
    if(lightboxTouch.dragging) e.preventDefault();
  }

  function lightboxTouchEnd(e){
    if(!lightboxTouch.dragging) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - lightboxTouch.startX;
    if(Math.abs(dx) > 50) navigateLightbox(dx < 0 ? 1 : -1);
    lightboxTouch.dragging = false;
  }

  function handleLightboxKeydown(e){
    if(['Escape','ArrowLeft','ArrowRight','Tab'].includes(e.key))e.stopImmediatePropagation();
    if(e.key==='Tab'){const nodes=[...document.querySelectorAll('#kaLightboxRoot button:not([hidden]),#kaLightboxFrame video')];const first=nodes[0],last=nodes[nodes.length-1];if(nodes.length&&((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last))){e.preventDefault();(e.shiftKey?last:first).focus();}return;}
    if(e.key === 'Escape'){e.preventDefault();closeLightbox();}
    else if(e.key === 'ArrowLeft'){e.preventDefault();navigateLightbox(-1);}
    else if(e.key === 'ArrowRight'){e.preventDefault();navigateLightbox(1);}
  }

  var galleryIdCounter = 0;

  function renderImageGallery(photoUrls, listingName){
    var photos = (photoUrls && photoUrls.length) ? photoUrls : [];
    if(!photos.length) return '';

    galleryIdCounter += 1;
    var galleryId = 'kaGallery' + galleryIdCounter;
    var safeName = esc(listingName || '');
    var photosJson = JSON.stringify(photos).replace(/"/g, '&quot;');

    var thumbs = photos.length > 1
      ? '<div class="ka-gallery-thumbs">' + photos.map(function(p, i){
          return '<img src="' + esc(p) + '" alt="" class="ka-gallery-thumb' + (i === 0 ? ' active' : '') + '" ' +
            'data-idx="' + i + '" onclick="KAEnhancements.changeGalleryImage(\'' + galleryId + '\', ' + i + ')">';
        }).join('') + '</div>'
      : '';

    return '<div class="ka-gallery" id="' + galleryId + '" data-photos="' + photosJson + '" data-name="' + safeName + '" data-active="0">' +
      '<div class="ka-gallery-main">' +
        '<img src="' + esc(photos[0]) + '" alt="' + safeName + '" id="' + galleryId + 'Img" class="ka-gallery-main-img" ' +
          'onclick="KAEnhancements.openGalleryLightbox(\'' + galleryId + '\')">' +
        (photos.length > 1 ? '<div class="ka-gallery-counter" id="' + galleryId + 'Counter">1 / ' + photos.length + '</div>' : '') +
      '</div>' +
      thumbs +
    '</div>';
  }

  function openGalleryLightbox(galleryId){
    var root = document.getElementById(galleryId);
    if(!root) return;
    var photos;
    try{ photos = JSON.parse(root.getAttribute('data-photos').replace(/&quot;/g, '"')); }catch(e){ photos = []; }
    var active = Number(root.getAttribute('data-active') || 0);
    openLightbox(photos, active, root.getAttribute('data-name') || '');
  }

  function changeGalleryImage(galleryId, index){
    var root = document.getElementById(galleryId);
    if(!root) return;
    var photos;
    try{ photos = JSON.parse(root.getAttribute('data-photos').replace(/&quot;/g, '"')); }catch(e){ photos = []; }
    if(!photos.length || index < 0 || index >= photos.length) return;

    root.setAttribute('data-active', index);
    var img = document.getElementById(galleryId + 'Img');
    if(img) img.src = photos[index];
    var counter = document.getElementById(galleryId + 'Counter');
    if(counter) counter.textContent = (index + 1) + ' / ' + photos.length;
    root.querySelectorAll('.ka-gallery-thumb').forEach(function(t, i){
      t.classList.toggle('active', i === index);
    });
  }

  /* ---------------------------------------------------------
     3. QUICK VIEW MODAL
     Reads from the same in-memory cache renderMarketplace()
     already fills (window.marketListingCache), so opening a
     quick view costs no extra network request.
     --------------------------------------------------------- */
  function ensureQuickViewRoot(){
    var root = document.getElementById('kaQuickViewRoot');
    if(root) return root;
    root = document.createElement('div');
    root.id = 'kaQuickViewRoot';
    root.className = 'ka-quickview';
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Product photo viewer');
    root.innerHTML =
      '<div class="ka-quickview-backdrop" onclick="KAEnhancements.closeQuickView()"></div>' +
      '<div class="ka-quickview-panel">' +
        '<button type="button" class="ka-quickview-close" aria-label="Close" onclick="KAEnhancements.closeQuickView()">&times;</button>' +
        '<div class="ka-quickview-body" id="kaQuickViewBody"><div class="ka-quickview-spinner">Loading…</div></div>' +
      '</div>';
    document.body.appendChild(root);
    return root;
  }

  function addQuickViewButton(listingId){
    return '<button type="button" class="ka-quickview-btn" onclick="event.stopPropagation(); KAEnhancements.openQuickView(\'' + listingId + '\')">&#128065; Quick View</button>';
  }

  function openQuickView(listingId){
    var cache = global.marketListingCache || {};
    var l = cache[listingId];
    var root = ensureQuickViewRoot();
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleQuickViewKeydown);

    var body = document.getElementById('kaQuickViewBody');
    if(!l){
      body.innerHTML = '<p class="inline-error">Couldn\'t load that listing.</p>';
      return;
    }
    var photos = (l.photo_urls && l.photo_urls.length) ? l.photo_urls : [];
    var photo = photos[0] || '';
    var stockLine = !l.always_in_stock && l.stock_qty != null
      ? (l.stock_qty > 0
          ? (l.stock_qty <= 3 ? l.stock_qty + ' left in stock' : 'In stock')
          : 'Out of stock')
      : 'In stock';

    body.innerHTML =
      '<div class="ka-quickview-media">' +
        (photo ? '<img src="' + esc(photo) + '" alt="" onclick="KAEnhancements.openLightbox(' + JSON.stringify(photos).replace(/"/g, '&quot;') + ', 0, \'' + esc(l.item_name).replace(/'/g,"\\'") + '\')">' : '') +
        (photos.length > 1
          ? '<div class="ka-quickview-thumbs">' + photos.slice(0, 6).map(function(p, i){
              return '<img src="' + esc(p) + '" alt="" onclick="KAEnhancements.openLightbox(' + JSON.stringify(photos).replace(/"/g, '&quot;') + ', ' + i + ', \'' + esc(l.item_name).replace(/'/g,"\\'") + '\')">';
            }).join('') + '</div>'
          : '') +
        renderSaleCountdown(l) +
      '</div>' +
      '<div class="ka-quickview-info">' +
        '<h3>' + esc(l.item_name) + '</h3>' +
        '<div class="ka-quickview-price">' + ngn(l.price_ngn) + '</div>' +
        '<p class="ka-quickview-desc">' + esc(l.description || '') + '</p>' +
        '<div class="ka-quickview-stock">' + esc(stockLine) + '</div>' +
        '<div class="ka-quickview-actions">' +
          '<button type="button" class="btn btn-outline" onclick="KAEnhancements.viewFullListing(\'' + listingId + '\')">View Full Details</button>' +
          '<button type="button" class="btn btn-ochre" onclick="KAEnhancements.buyNowQuickView(\'' + listingId + '\')">Buy Now</button>' +
        '</div>' +
      '</div>';
  }

  function closeQuickView(){
    var root = document.getElementById('kaQuickViewRoot');
    if(!root?.classList.contains('open'))return;
    root.classList.remove('open');root.querySelector('#kaLightboxFrame').replaceChildren();
    if(lightboxReturnFocus?.isConnected)lightboxReturnFocus.focus();
    root.setAttribute('aria-hidden','true');
    document.body.style.overflow=lightboxPreviousOverflow;
    document.removeEventListener('keydown', handleQuickViewKeydown);
  }

  function handleQuickViewKeydown(e){
    if(e.key === 'Escape') closeQuickView();
  }

  function viewFullListing(listingId){
    closeQuickView();
    if(typeof global.openListingDetail === 'function') global.openListingDetail(listingId);
  }

  function buyNowQuickView(listingId){
    closeQuickView();
    if(typeof global.openMarketOrder === 'function') global.openMarketOrder(listingId, null);
  }

  /* ---------------------------------------------------------
     4. ADVANCED SORT / CLIENT-SIDE FILTER
     Sort works today (uses price_ngn, created_at). Category/
     condition/stock filters use real fields. "On sale" is
     included as a filter option but only matches listings that
     actually carry sale_end_at/discount data — it won't show
     false positives just because the option exists in the UI.
     --------------------------------------------------------- */
  function sortListings(listings, sortBy){
    var arr = (listings || []).slice();
    switch(sortBy){
      case 'price_asc': return global.KADiscovery?global.KADiscovery.sortByDisplayedPrice(arr):arr.sort(function(a,b){ return (a.price_ngn||0) - (b.price_ngn||0); });
      case 'price_desc': return global.KADiscovery?global.KADiscovery.sortByDisplayedPrice(arr,true):arr.sort(function(a,b){ return (b.price_ngn||0) - (a.price_ngn||0); });
      case 'newest': return arr.sort(function(a,b){ return new Date(b.created_at||0) - new Date(a.created_at||0); });
      default: return arr;
    }
  }

  function filterListings(listings, filters){
    filters = filters || {};
    return (listings || []).filter(function(l){
      if(filters.condition && filters.condition.length && filters.condition.indexOf(l.condition) === -1) return false;
      if(filters.inStockOnly && !(global.KADiscovery?global.KADiscovery.available(l):(l.always_in_stock||l.stock_qty>0))) return false;
      if(filters.onSaleOnly && !(l.sale_end_at && new Date(l.sale_end_at).getTime() > Date.now())) return false;
      if(filters.minPrice != null && filters.minPrice !== '' && l.price_ngn < Number(filters.minPrice)) return false;
      if(filters.maxPrice != null && filters.maxPrice !== '' && l.price_ngn > Number(filters.maxPrice)) return false;
      return true;
    });
  }

  function renderAdvancedFilters(options){
    options = options || {};
    var conditions = options.conditions || [
      { value: 'new', label: 'New' },
      { value: 'like_new', label: 'Like New' },
      { value: 'good', label: 'Good' },
      { value: 'fair', label: 'Fair' }
    ];
    return '<div class="ka-advanced-filters">' +
      '<div class="ka-af-row">' +
        '<label for="kaSortSelect">Sort by</label>' +
        '<select id="kaSortSelect" onchange="KAEnhancements.applyAdvancedFilters()">' +
          '<option value="">Best match (or newest)</option>' +
          '<option value="newest">Newest first</option>' +
          '<option value="price_asc">Price: Low to High</option>' +
          '<option value="price_desc">Price: High to Low</option>' +
        '</select>' +
      '</div>' +
      '<div class="ka-af-row ka-af-conditions" role="group" aria-label="Condition">' +
        conditions.map(function(c){
          return '<label class="ka-af-check"><input type="checkbox" value="' + esc(c.value) + '" class="ka-af-condition" onchange="KAEnhancements.applyAdvancedFilters()"> ' + esc(c.label) + '</label>';
        }).join('') +
      '</div>' +
      '<div class="ka-af-row">' +
        '<label class="ka-af-check"><input type="checkbox" id="kaInStockOnly" onchange="KAEnhancements.applyAdvancedFilters()"> In stock only</label>' +
      '</div>' +
      '<div class="ka-af-tags" id="kaActiveFilterTags"></div>' +
    '</div>';
  }

  var SORT_LABELS = {
    newest: 'Newest first',
    price_asc: 'Price: Low to High',
    price_desc: 'Price: High to Low'
  };
  var CONDITION_LABELS = {
    new: 'New', like_new: 'Like New', good: 'Good', fair: 'Fair'
  };
  var activeFilterTagHandlers = [];

  function renderActiveFilterTags(filters){
    filters = filters || collectActiveFilters();
    var tags = [];

    if(filters.sort && SORT_LABELS[filters.sort]){
      tags.push({ label: SORT_LABELS[filters.sort], clear: function(){
        var sel = document.getElementById('kaSortSelect');
        if(sel) sel.value = '';
      }});
    }
    (filters.condition || []).forEach(function(val){
      tags.push({ label: CONDITION_LABELS[val] || val, clear: function(){
        var cb = document.querySelector('.ka-af-condition[value="' + val + '"]');
        if(cb) cb.checked = false;
      }});
    });
    if(filters.inStockOnly){
      tags.push({ label: 'In stock only', clear: function(){
        var box = document.getElementById('kaInStockOnly');
        if(box) box.checked = false;
      }});
    }

    var host = document.getElementById('kaActiveFilterTags');
    activeFilterTagHandlers = tags;
    if(!host) return '';

    if(!tags.length){
      host.innerHTML = '';
      return '';
    }

    var html = tags.map(function(t, i){
      return '<span class="ka-filter-tag">' + esc(t.label) +
        '<button type="button" class="ka-filter-tag-x" aria-label="Remove filter" onclick="KAEnhancements.removeActiveFilterTag(' + i + ')">&times;</button></span>';
    }).join('') +
    '<button type="button" class="ka-filter-tag-clear" onclick="KAEnhancements.clearAdvancedFilters()">Clear all</button>';

    host.innerHTML = html;
    return html;
  }

  function removeActiveFilterTag(index){
    var tag = activeFilterTagHandlers[index];
    if(tag && typeof tag.clear === 'function') tag.clear();
    applyAdvancedFilters();
  }

  function collectActiveFilters(){
    var conditionBoxes = document.querySelectorAll('.ka-af-condition:checked');
    var condition = Array.prototype.map.call(conditionBoxes, function(cb){ return cb.value; });
    var sortSelect = document.getElementById('kaSortSelect');
    var inStockBox = document.getElementById('kaInStockOnly');
    return {
      sort: sortSelect ? sortSelect.value : '',
      condition: condition,
      inStockOnly: inStockBox ? inStockBox.checked : false
    };
  }

  function applyAdvancedFilters(){
    var filters = collectActiveFilters();
    renderActiveFilterTags(filters);
    if(typeof global.onKAFiltersChanged !== 'function') return;
    global.onKAFiltersChanged(filters);
  }

  function clearAdvancedFilters(){
    document.querySelectorAll('.ka-af-condition').forEach(function(cb){ cb.checked = false; });
    var inStockBox = document.getElementById('kaInStockOnly');
    if(inStockBox) inStockBox.checked = false;
    var sortSelect = document.getElementById('kaSortSelect');
    if(sortSelect) sortSelect.value = '';
    applyAdvancedFilters();
  }

  /* ---------------------------------------------------------
     5. STOCK VARIANT SELECTOR (color/size + independent stock/price)
     Reads listing.stock_variants — rows from the listing_variants
     table (see routes/variants.js), attached server-side by
     GET /listings and GET /listings/mine/:email. Separate from
     listing.variants (the older color->photos blob rendered
     elsewhere) — a listing can have either, both, or neither.
     Renders nothing if stock_variants is empty, same "opt-in,
     never fake it" rule as the rest of this file.
     --------------------------------------------------------- */
  // A button represents one actual purchasable combination. This works
  // for colour/size as well as model, capacity and other seller attributes.
  function variantLabel(v) {
    return Object.values(v.attributes || {}).filter(Boolean).join(' / ') || v.sku || 'Option';
  }
  function renderBuyerVariantSelector(listing) {
    if (!listing.stock_variants?.length) return '';
    const U=global.KAItemUI;
    const axes=U.axisNames(listing);
    return '<section class="ka-option-block ka-variant-selector" id="kaVariantSelector-'+esc(listing.id)+'" aria-label="Available product options">'+
      '<div class="ka-option-heading"><span>Choose an option</span><strong>'+listing.stock_variants.length+' combinations</strong></div>'+
      '<p class="ka-option-help">'+(axes.length?'Options by '+esc(axes.join(', '))+'. ':'')+'Each card is a real seller-configured combination.</p>'+
      U.filterHtml(listing)+
      '<div class="variant-option-group" role="group" aria-label="Purchasable combinations">'+
      listing.stock_variants.map(v=>{
        const n=U.stock(v.stock_qty), available=n>0, attrs=U.attrEntries(v.attributes), pic=U.safePhotos(v.photo_urls)[0];
        return '<button type="button" aria-pressed="false" data-variant-id="'+esc(v.id)+'" class="variant-option-btn ka-option-card'+(available?'':' variant-sold-out')+'" '+(available?'':'disabled')+' onclick="KAEnhancements.selectStockVariantById(this.dataset.variantId)">'+
        '<span class="ka-combination-main">'+(pic?'<img src="'+esc(pic)+'" alt="" loading="lazy">':'')+'<span class="ka-combination-attrs">'+(attrs.length?attrs.map(([k,val])=>'<span><small>'+esc(U.label(k))+'</small><b>'+esc(val)+'</b></span>').join(''):'<b>'+esc(variantLabel(v))+'</b>')+'</span></span>'+
        '<span class="ka-combination-bottom"><strong>'+ngn(v.price_ngn ?? listing.price_ngn)+'</strong><span class="ka-combination-stock '+(available?n<=3?'low':'in':'out')+'">'+(available?n+' in stock':'Sold out')+'</span><span class="ka-combination-check" aria-hidden="true">✓</span></span></button>'
      }).join('')+'</div><div class="ka-variant-stock-line" role="status">Choose an available option to continue.</div></section>';
  }
  function selectStockVariantById(variantId) {
    const selector = document.querySelector('#listingDetailContent .ka-variant-selector');
    if (!selector) return;
    const listingId = selector.id.slice('kaVariantSelector-'.length);
    const listing = global.marketListingCache[listingId];
    const variant = listing?.stock_variants?.find(v=>v.id===variantId && v.stock_qty>0);
    if (!variant) return;
    selector.querySelectorAll('.variant-option-btn').forEach(btn=>{
      const chosen = btn.dataset.variantId===variantId;
      btn.classList.toggle('selected',chosen);
      btn.setAttribute('aria-pressed',String(chosen));
    });
    selector.style.outline = '';
    selector.querySelector('[role=status]').textContent = 'Selected: '+variantLabel(variant)+' · '+variant.stock_qty+' in stock';
    if(typeof global.onStockVariantSelected==='function')global.onStockVariantSelected(listing,variant);
    else {
      document.querySelectorAll('#listingDetailContent .listing-detail-price,#stickyPriceBar .price').forEach(el=>el.textContent=ngn(variant.price_ngn??listing.price_ngn));
    }
  }
  function clearBuyerVariantSelection(listingId){
    const selector=document.getElementById('kaVariantSelector-'+listingId);if(!selector)return;
    selector.querySelectorAll('.variant-option-btn').forEach(btn=>{btn.classList.remove('selected');btn.setAttribute('aria-pressed','false');});
    selector.querySelector('[role=status]').textContent='Choose an available option matching your selection.';
  }
  function getSelectedStockVariantId(listingId) {
    return document.getElementById('kaVariantSelector-'+listingId)?.querySelector('.variant-option-btn[aria-pressed=true]')?.dataset.variantId || null;
  }

  function apiBase(){
    return global.API_BASE || '';
  }

  async function fetchListingVariants(listingId){
    var res = await fetch(apiBase() + '/variants/' + encodeURIComponent(listingId));
    var data = await res.json();
    if(!res.ok) throw new Error(data.error || 'Could not load variants.');
    return data.variants || [];
  }

  function optionForm(v, listing) {
    const U=global.KAItemUI, colors=listing.variants, axis=global.KasuwarAmana.itemDetailSchemaFor(listing.category,listing.subcategory).variantLabel||'Colour';
    const color = colors?.length
      ? '<select name="color" aria-label="'+esc(axis)+'"><option value="">Not applicable</option>'+colors.map(x=>'<option>'+esc(x.color)+'</option>').join('')+'</select>'
      : '<input aria-label="'+esc(axis)+'" name="color" maxlength="80" placeholder="'+esc(axis)+'">';
    const extra=(n)=>'<div class="ka-extra-axis"><input name="axis_key_'+n+'" aria-label="Extra option name '+n+'" maxlength="40" placeholder="'+(n===1?'e.g. Storage':'e.g. Material')+'"><input name="axis_value_'+n+'" aria-label="Extra option value '+n+'" maxlength="80" placeholder="'+(n===1?'e.g. 128GB':'e.g. Cotton')+'"></div>';
    return '<form class="ka-option-row ka-seller-stock-card" data-variant="'+esc(v?.id || '')+'">'+
      (v ? '<b>'+esc(variantLabel(v))+'</b>' : '<b>Create a stock combination</b><div class="ka-stock-fields">'+color+'<input name="size" aria-label="Size" placeholder="Size (optional)" maxlength="80"></div>'+extra(1)+extra(2))+
      '<div class="ka-stock-fields"><label><span>Quantity</span><input name="stock_qty" type="number" aria-label="Stock" placeholder="Stock" step="1" min="0" max="1000000" required value="'+(v?.stock_qty ?? '')+'"></label>'+
      '<label><span>Price override (₦)</span><input name="price_ngn" type="number" aria-label="Price in naira" placeholder="Use item price" step="1" min="1000" value="'+(v?.price_ngn ?? '')+'"></label></div>'+
      '<button class="btn btn-outline">'+(v?'Save stock':'Add combination')+'</button>'+
      (v?'<button type="submit" class="ka-option-delete" formnovalidate value="remove">Remove</button>':'')+
      '</form>';
  }
  function renderSellerVariantManager(listing) {
    const variants = listing.stock_variants || [];
    return '<details class="ka-variant-manager" data-listing="'+esc(listing.id)+'"><summary>Manage stock options ('+
      variants.length+')</summary><p>Add only real combinations buyers can choose, such as colour, size, storage or flavour. Set quantity and an optional different price. Leave the price blank to use '+ngn(listing.price_ngn)+'.</p>'+
      variants.map(v=>optionForm(v,listing)).join('')+optionForm(null,listing)+
      '<div role="status" aria-live="polite"></div></details>';
  }

  document.addEventListener('submit', async e=>{
    const form = e.target;
    if (!form.matches('.ka-option-row')) return;
    e.preventDefault();
    const panel = form.closest('details');
    if (panel.getAttribute('aria-busy')==='true') return;
    const status = panel.querySelector('[role=status]');
    const id = form.dataset.variant;
    const listingId = panel.dataset.listing;
    const remove = e.submitter?.value==='remove';
    const auth = global.sellSession;
    if (!auth?.sessionToken) { status.textContent='Sign in again to manage options.'; return; }
    if (remove && !confirm('Remove this option?')) return;
    const fields = Object.fromEntries(new FormData(form));
    const {stock_qty, price_ngn} = fields;
    const attributes=Object.create(null);
    if (!id) {
      for(const key of ['color','size'])if(String(fields[key]||'').trim())attributes[key]=String(fields[key]).trim();
      for(const n of [1,2]){
        const k=String(fields['axis_key_'+n]||'').trim().toLowerCase().replace(/\s+/g,'_'),val=String(fields['axis_value_'+n]||'').trim();
        if(!k&&!val)continue;
        if(!/^[a-z][a-z0-9_]{0,39}$/.test(k)||['constructor','prototype','__proto__','color','size'].includes(k)||Object.hasOwn(attributes,k)||!val){
          status.textContent='Complete each custom option with a unique name and value.';return;
        }
        attributes[k]=val;
      }
      if(!Object.keys(attributes).length){status.textContent='Enter at least one real product option.';return;}
    }
    const values = {stock_qty:Number(stock_qty), price_ngn:price_ngn ? Number(price_ngn) : null};
    let payload = {email:auth.email};
    if (!id) {
      payload.listing_id = listingId;
      payload.variants = [{...values,attributes}];
    } else if (!remove) Object.assign(payload,values);
    panel.setAttribute('aria-busy','true');
    status.textContent='Saving…';
    try {
      const res = await fetch(apiBase()+'/variants'+(id?'/'+encodeURIComponent(id):''),{
        method:remove?'DELETE':id?'PATCH':'POST',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth.sessionToken},
        body:JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save stock.');
      await global.loadMyListings(auth.email,auth.sessionToken);
      const section = Array.from(document.querySelectorAll('.ka-variant-manager')).find(el=>el.dataset.listing===listingId);
      if (section) {
        section.open = true;
        section.querySelector('[role=status]').textContent=remove?'Option removed.':'Stock saved.';
      }
      delete global.marketListingCache[listingId];
      global.loadMarketplace();
    } catch (error) {
      status.textContent=error.message;
    } finally {
      panel.removeAttribute('aria-busy');
    }
  });

  global.KAEnhancements = {
    renderSaleCountdown: renderSaleCountdown,
    renderCompactCountdown: renderCompactCountdown,
    startCountdown: startCountdown,
    openLightbox: openLightbox,
    toggleLightboxZoom: toggleLightboxZoom,
    lightboxTouchStart: lightboxTouchStart,
    lightboxTouchMove: lightboxTouchMove,
    lightboxTouchEnd: lightboxTouchEnd,
    closeLightbox: closeLightbox,
    navigateLightbox: navigateLightbox,
    renderImageGallery: renderImageGallery,
    changeGalleryImage: changeGalleryImage,
    openGalleryLightbox: openGalleryLightbox,
    addQuickViewButton: addQuickViewButton,
    openQuickView: openQuickView,
    closeQuickView: closeQuickView,
    viewFullListing: viewFullListing,
    buyNowQuickView: buyNowQuickView,
    sortListings: sortListings,
    filterListings: filterListings,
    renderAdvancedFilters: renderAdvancedFilters,
    collectActiveFilters: collectActiveFilters,
    applyAdvancedFilters: applyAdvancedFilters,
    clearAdvancedFilters: clearAdvancedFilters,
    renderActiveFilterTags: renderActiveFilterTags,
    removeActiveFilterTag: removeActiveFilterTag,
    renderBuyerVariantSelector: renderBuyerVariantSelector,
    selectStockVariantById,
    clearBuyerVariantSelection,
    getSelectedStockVariantId,
    fetchListingVariants,
    renderSellerVariantManager
  };

})(window);
