// Shared storefront behavior for the marketplace and links to the old app page.
function marketIcon(name) {
  return '<svg class="ka-icon" aria-hidden="true"><use href="assets/icons.svg#' + name + '"/></svg>';
}

function marketEscape(value) {
  const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
  return String(value ?? '').replace(/[&<>"']/g, c => entities[c]);
}

function cacheMarketItem(item) {
  marketListingCache[item.id] = item;
}

function updateBrowseVisibility() {
  const panel = MARKET_SIDE_PANEL_IDS.find(id => {
    const node = document.getElementById(id);
    return node && node.style.display && node.style.display !== 'none' && id !== 'listingDetailSection';
  });
  document.getElementById('browse').hidden = Boolean(panel);
}

function goShopHome() {
  switchTab('market');
  if (!document.getElementById('resetSearch').hidden) resetStoreFilters();
  window.scrollTo({top:0});
}

function slideCategories(direction) {
  const row = document.getElementById('marketCategoryPills');
  row.scrollBy({left: direction * row.clientWidth * .8});
}

function renderMarketCategoryPills() {
  const row = document.getElementById('marketCategoryPills');
  const ha = KasuwaramanaI18n.getLang() === 'ha';
  const shortLabels = ['Fashion','Electronics','Vehicles','Food','Home','Beauty','Kids','Sports','Books','Services','Building','Agriculture','Property','Other'];
  const haLabels = ['Tufafi','Lantarki','Motoci','Abinci','Gida','Kwalliya','Yara','Wasanni','Littattafai','Ayyuka','Gini','Noma','Gidaje','Sauran'];
  const buttons = [{value:'',label:ha?'Duka':'All'}].concat(CATEGORIES);
  const oldScroll = row.scrollLeft;
  row.innerHTML = buttons.map(({value,label,label_ha}, index) => {
    const i = index - 1;
    const name = (ha && label_ha) || label;
    const active = value === selectedMarketCategory;
    const caption = index ? (ha ? haLabels : shortLabels)[i] || name : name;
    const position = i%4 * 100/3 + '% ' + Math.floor(i/4) * 100/3 + '%';
    return '<button type="button" class="category-pill" data-category="' + value +
      '" aria-pressed="' + active + '" title="' + marketEscape(name) + '">' +
      (index ? '<span class="ka-tile"><span style="background-position:'+position+'"></span></span>' : '<span class="ka-tile">'+marketIcon('grid')+'</span>') +
      '<span>'+marketEscape(caption)+'</span></button>';
  }).join('');
  row.scrollLeft = oldScroll;
  updateCategoryArrows();
}

function updateCategoryArrows() {
  const row = document.getElementById('marketCategoryPills');
  const arrows = document.querySelectorAll('.ka-scroll button');
  arrows[0].disabled = row.scrollLeft <= 1;
  arrows[1].disabled = row.scrollWidth - row.clientWidth - row.scrollLeft <= 1;
}

function showFilters() {
  const panel = document.getElementById('filterPanel');
  panel.hidden = !panel.hidden;
  document.getElementById('filterToggle').setAttribute('aria-expanded',String(!panel.hidden));
  if (!panel.hidden) document.getElementById('marketMinPrice').focus({preventScroll:true});
}

function resetStoreFilters() {
  selectedMarketCategory = '';
  selectedMarketSubcategory = '';
  ['marketSearchInput','marketMinPrice','marketMaxPrice'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('marketCategoryPills').scrollLeft = 0;
  renderMarketCategoryPills();
  renderMarketSubcategoryPills();
  KAEnhancements.clearAdvancedFilters();
  clearTimeout(marketFilterDebounce);
  loadMarketplace();
}

function updateMarketHeading() {
  const query = document.getElementById('marketSearchInput').value.trim();
  const filters = KAEnhancements.collectActiveFilters();
  const filterCount = filters.condition.length + Number(filters.inStockOnly) + Number(Boolean(filters.sort)) +
      ['marketMinPrice','marketMaxPrice'].filter(id => document.getElementById(id).value).length;
  const lang = KasuwaramanaI18n.getLang();
  const category = selectedMarketCategory && KasuwarAmana.categoryLabelForLang(selectedMarketCategory,lang);
  document.getElementById('productHeading').textContent = query
    ? KasuwaramanaI18n.t('results') + ' · “' + query + '”' : category || KasuwaramanaI18n.t('latest');
  document.getElementById('resetSearch').hidden = !category && !query && !filterCount;
  document.getElementById('filterTotal').textContent = filterCount ? '('+filterCount+')' : '';
  document.querySelector('.ka-lead').hidden = !!(query || category || filterCount);
}

function marketLoadFailed() {
  document.getElementById('marketGrid').innerHTML = '<div class="ka-empty" role="alert"><h3>We couldn’t load the marketplace</h3>' +
    '<p>The store may take a moment to wake up. Check your connection and try again.</p>' +
    '<button class="ka-solid" onclick="loadMarketplace()">Try again</button></div>';
}

function renderMarketplace(listings) {
  const grid = document.getElementById('marketGrid');
  if (!listings.length) {
    const filtered = !document.getElementById('resetSearch').hidden;
    grid.innerHTML = '<div class="ka-empty">'+marketIcon(filtered?'search':'store')+
      (filtered ? '<h3>No matching products</h3><p>Try another category or remove a filter.</p><button class="ka-solid" onclick="resetStoreFilters()">See all products</button>' :
        '<h3>No listings yet</h3><p>Have something to sell in Katsina?</p><button class="ka-solid" onclick="switchTab(\'sell\')">List an item</button>')+'</div>';
    return;
  }
  grid.innerHTML = listings.map(item => {
    const realPhoto = item.photo_urls?.find(url => /^https?:\/\//i.test(url) && !/\.(mp4|mov|webm)(\?|$)/i.test(url));
    const saved = isSavedLocally(item.id);
    const seller = item.seller || {};
    const available = item.stock_variants?.length ? item.stock_variants.some(v => v.stock_qty > 0) : item.in_stock !== false;
    const img = realPhoto ? '<img src="'+marketEscape(realPhoto)+'" alt="" loading="lazy">' : '';
    const sale = item.on_sale && item.compare_at_price_ngn ? '<s>'+formatNGN(item.compare_at_price_ngn)+'</s>' : '';
    const stock = !available ? 'Sold out' : (!item.stock_variants?.length && !item.always_in_stock && item.stock_qty > 0 && item.stock_qty <= 3 ? 'Only '+item.stock_qty+' left' : '');
    return '<article class="ka-item" data-id="'+marketEscape(item.id)+'">' +
      '<button class="ka-item-open" data-action="open"><span class="ka-product-photo">'+marketIcon('bag')+img+
      (stock ? '<span class="ka-stock">'+stock+'</span>' : '') + '</span>'+
      '<span class="ka-item-title">'+marketEscape(item.item_name)+'</span>'+
      '<span class="ka-price">'+formatNGN(item.price_ngn)+sale+'</span>'+
      '<span class="ka-seller">'+(seller.verified ? marketIcon('shield') : marketIcon('store'))+marketEscape(seller.display_name || KasuwarAmana.listingLocationLabel(item))+'</span></button>'+
      '<button type="button" class="ka-save save-heart'+(saved?' saved':'')+'" data-action="save" data-listing-id="'+marketEscape(item.id)+'" aria-pressed="'+saved+'" aria-label="'+(saved?'Remove from saved items':'Save this item')+'">'+marketIcon('heart')+'</button>'+
      '<button type="button" class="ka-add" data-action="add" aria-label="'+(isInCart(item.id)?'View cart':'Add to cart')+'" '+(!available?'disabled':'')+'>'+marketIcon(isInCart(item.id)?'cart':'plus')+'</button></article>';
  }).join('');
}

const cartVariantKey = 'kasuwaramana_cart_variants';
function cartVariants() {
  try {
    const map = JSON.parse(localStorage.getItem(cartVariantKey) || '{}');
    if (map && typeof map === 'object' && !Array.isArray(map)) return map;
  } catch {}
  return {};
}
function rememberCartVariant(id, value) {
  const map = cartVariants();
  if (value) map[id] = value;
  else delete map[id];
  localStorage.setItem(cartVariantKey, JSON.stringify(map));
}
function pruneCartOptions(ids) {
  for (const key of [cartVariantKey, CART_COLORS_STORAGE_KEY]) {
    const map = key === cartVariantKey ? cartVariants() : readCartColors();
    for (const id of Object.keys(map)) if (!ids.includes(id)) delete map[id];
    localStorage.setItem(key,JSON.stringify(map));
  }
  for (const id of Object.keys(cartSelection)) if (!ids.includes(id)) delete cartSelection[id];
  updateCartShortcuts();
}
function updateCartShortcuts() {
  const ids = readCart();
  const cart = document.querySelector('#listingDetailFooter [aria-label="View cart"]');
  if (cart) cart.innerHTML=marketIcon('cart')+(ids.length?'<span class="footer-icon-badge">'+cartCount()+'</span>':'');
  document.querySelectorAll('.ka-item').forEach(el => {
    const inCart = ids.includes(el.dataset.id);
    const button = el.querySelector('.ka-add');
    button.setAttribute('aria-label',inCart?'View cart':'Add to cart');
    button.innerHTML = marketIcon(inCart?'cart':'plus');
  });
}
function invalidatePurchasedStock(lines) {
  for (const line of lines) {
    if (!line.variant && line.item.always_in_stock) continue;
    const stock = line.variant || line.item;
    stock.stock_qty = Math.max(0,stock.stock_qty-line.quantity);
    line.item.in_stock = line.variant ? line.options.some(v=>v.stock_qty>0) : stock.stock_qty>0;
  }
  loadMarketplace();
}
function removePurchasedItems(ids) {
  writeCart(readCart().filter(id => !ids.includes(id)));
  if (document.getElementById('cartSection').style.display !== 'none') renderCart();
}
// Both generations of the storefront share this key. Convert a legacy list of
// IDs to quantities in memory and persist the map on the next cart change.
function cartQuantities() {
  const quantities = Object.create(null);
  try {
    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '{}');
    const rows = Array.isArray(stored) ? stored.map(id => [id,1]) : Object.entries(stored);
    for (const [id, count] of rows) {
      if (typeof id === 'string' && /^[a-zA-Z0-9_-]+$/.test(id) && Number.isSafeInteger(Number(count)) && Number(count)>0) {
        quantities[id] = Number(count);
      }
    }
  } catch {}
  return quantities;
}
function readCart() { return Object.keys(cartQuantities()); }
function cartCount() { return Object.values(cartQuantities()).reduce((a,b)=>a+b,0); }
function writeCart(ids, quantities = cartQuantities()) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(Object.fromEntries(ids.map(id=>[id, quantities[id] || 1]))));
  pruneCartOptions(ids);
  updateCartBadge();
}

function checkoutItem(id, quantity, color, variantId) {
  const item = marketListingCache[id];
  if (!item) return null;
  const options = item.stock_variants || [];
  const variant = options.find(v => v.id === variantId);
  const stock = variant ? variant.stock_qty : (item.always_in_stock ? 20 : item.stock_qty);
  const price = Number(variant?.price_ngn ?? item.price_ngn);
  const limit = Math.min(20, Number(stock) || 0);
  const colors = item.variants || [];
  const choices = new Set([color, ...Object.values(variant?.attributes || {})].filter(Boolean));
  let warning;
  if (options.length && !variant) warning = 'Choose an option';
  else if (colors.length && !colors.some(v=>v.color===color)) warning = 'Select a style';
  else if (color && variant?.attributes?.color && variant.attributes.color !== color) warning = 'Choose matching colours';
  else if (limit < 1 || item.in_stock === false) warning = 'Sold out';
  else if (quantity > limit) warning = 'Select up to '+limit;
  else if (!(price > 0)) warning = 'Price unavailable';
  return {item, quantity, color, variant, options, colors, limit, choices:[...choices].join(' / '), price, amount:price*quantity, warning};
}

function selectedCartLines() {
  const quantities = cartQuantities(), colors = readCartColors(), variants = cartVariants();
  return Object.keys(quantities).map(id=>checkoutItem(id,quantities[id],colors[id],variants[id]));
}

function cartLineHtml(line) {
  const {item,variant,price,quantity,limit,warning,colors,color} = line;
  const id = marketEscape(item.id), name = marketEscape(item.item_name);
  const checked = !!cartSelection[item.id];
  const photo = item.photo_urls?.[0];
  const image = photo ? '<img class="cart-product-thumb" alt="" src="'+marketEscape(photo)+'">' : marketIcon('bag');
  const label = marketEscape(KasuwarAmana.itemDetailSchemaFor(item.category, item.subcategory).variantLabel || 'Colour');
  const colorChoice = colors.length ? '<select class="ka-stock-choice" aria-label="'+label+'" data-color-id="'+id+'"><option value="">'+label+'</option>'+
    colors.map(v => '<option value="'+marketEscape(v.color)+'" '+(color===v.color?'selected':'')+'>'+marketEscape(v.color)+'</option>').join('')+'</select>' : '';
  return '<div class="cart-product-card" data-line="'+id+'">'+
    '<button type="button" class="cart-product-check'+(checked?' checked':'')+'" data-check="'+id+'" aria-pressed="'+checked+'" aria-label="Select '+name+'"></button>'+
    '<div class="cart-product-thumb-wrap">'+image+'</div>'+
    '<div class="cart-product-body"><div class="cart-product-name">'+name+'</div>'+
    '<div class="cart-product-price">'+formatNGN(price)+'</div>'+colorChoice+stockChoiceHtml({...item,chosenVariant:variant})+
    (checked && warning ? '<small class="inline-error">'+marketEscape(warning)+'</small>' : '')+
    '<div class="ka-line-actions"><div class="ka-stepper">'+
    '<button aria-label="Decrease quantity" data-step="-1" '+(quantity<=1?'disabled':'')+'>−</button><span>'+quantity+'</span>'+
    '<button aria-label="Increase quantity" data-step="1" '+(quantity>=limit?'disabled':'')+'>+</button></div>'+
    '<button class="cart-product-remove" data-remove="'+id+'">Remove</button></div></div></div>';
}
function renderCart() {
  const ids = readCart(), list = document.getElementById('cartList');
  const count = cartCount();
  if (!list) return;
  document.getElementById('cartPageCount').textContent = count ? '('+count+')' : '';
  document.body.classList.toggle('cart-footer-visible', !!count);
  if (!count) {
    list.innerHTML = '<div class="ka-empty-cart">'+marketIcon('cart')+'<h3>Your cart is empty</h3><p>Browse the marketplace to find your next item.</p><button class="btn btn-ochre" onclick="handleBottomNavClick(\'home\')">Shop now</button></div>';
    return;
  }
  const groups = new Map();
  const selected = ids.filter(id=>cartSelection[id]);
  let total = 0, units = 0, invalid = false;
  selectedCartLines().forEach((line,i) => {
    const id = ids[i];
    if (line) {
      const key = line.item.seller_email;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(line);
    }
    if (!cartSelection[id]) return;
    if (!line || line.warning) invalid = true;
    if (!line) return;
    total += line.amount;
    units += line.quantity;
  });
  const all = selected.length === ids.length;
  const rows = [...groups.values()].map(lines => {
    const seller = lines[0].item.seller;
    return '<div class="cart-seller-group"><div class="cart-seller-group-header">'+marketIcon('store')+
      marketEscape(seller?.display_name || seller?.storeName || 'Marketplace seller')+'</div>'+lines.map(cartLineHtml).join('')+'</div>';
  }).join('');
  list.innerHTML = '<div class="cart-select-all-row"><button type="button" aria-label="Select all" aria-pressed="'+all+'" class="cart-product-check'+(all?' checked':'')+'" onclick="toggleCartSelectAll()"></button>Select all</div>'+
    rows+missingCartRows(ids)+
    '<p class="ka-fee-info">'+(units>20?'Select up to 20 items per order.':'Review delivery costs for your address before placing your order.')+'</p>'+
    '<div class="cart-page-footer"><div class="cart-page-footer-row"><div class="cart-page-footer-total">'+
    '<span class="label">Subtotal · '+units+' selected</span><span class="amount">'+formatNGN(total)+'</span></div>'+
    '<button class="btn btn-ochre" onclick="startCartCheckout()" id="cartCheckoutBtn" '+(invalid || !units || units>20?'disabled':'')+'>Checkout</button></div></div>';
}
function startCartCheckout() {
  const ids = readCart(), lines = selectedCartLines().filter((line,i)=>cartSelection[ids[i]]);
  if (!lines.length || lines.some(line => !line || line.warning)) return renderCart();
  if (lines.reduce((sum,x)=>sum+x.quantity,0)>20) return;
  beginMarketCheckout(lines,true);
}

function openMarketOrder(id, color) {
  const line = checkoutItem(id,1,color,KAEnhancements.getSelectedStockVariantId(id));
  if (!line || line.warning) return toast.error(line?.warning || 'Item unavailable');
  beginMarketCheckout([line], false);
}

function beginMarketCheckout(lines, fromCart) {
  const group = lines.length>1 || lines[0].quantity>1;
  const map = getter => Object.fromEntries(lines.map(line=>[line.item.id,getter(line)]));
  currentOrder = {
    marketplace:true, cart:group, lines, fromCart, otpPurpose:'signup',
    listingId:lines[0].item.id, variantId:lines[0].variant?.id, variantColor:lines[0].color,
    listingIds:lines.map(line=>line.item.id), quantities:map(x=>x.quantity),
    variantIds:map(x=>x.variant?.id), variantColors:map(x=>x.color)
  };
  showCheckoutIdentity();
}
function showCheckoutIdentity() {
  document.getElementById('orderOverlay').classList.add('open');
  const order = currentOrder;
  document.getElementById('orderModal').scrollTop=0;
  const email = buyerSession.email || KasuwarAmana.getLastEmail('buyer') || '';
  const body = document.getElementById('modalBody');
  body.innerHTML = '<h3>'+(order.isOffer?'Make an offer':'Checkout')+'</h3>'+
    '<p class="modal-sub">Use your email to access your account and track your order.</p>'+
    '<div id="googleSignInDiv" style="display:flex;justify-content:center"></div>'+
    (GOOGLE_CLIENT_ID ? GOOGLE_DIVIDER_HTML : '')+
    '<form id="checkoutIdentity"><div class="field"><label for="emailInput">Your email address</label>'+
    '<input type="email" id="emailInput" autocomplete="email" required value="'+marketEscape(email)+'" placeholder="you@example.com"></div>'+
    '<button class="btn btn-ochre ka-checkout-action">Continue</button></form>';
  renderGoogleSignInButton('googleSignInDiv', handleGoogleCredentialForOrder);
  document.getElementById('checkoutIdentity').addEventListener('submit',async e=>{
    e.preventDefault();
    const button = e.target.querySelector('button');
    button.disabled = true;
    try { await handleMarketEmailSubmit(); } finally { button.disabled=false; }
  });
  if (!order.isOffer && email && KasuwarAmana.getSessionToken(email)) {
    document.getElementById('checkoutIdentity').requestSubmit();
  }
}

function reviewMarketOrder() {
  const order = currentOrder;
  const {customer, lines} = order;
  const sellers = new Set(lines.map(x=>x.item.seller_email));
  const trips = new Set(lines.filter(x=>x.item.delivery_area==='katsina_only').map(x=>x.item.seller_email));
  const zone = KasuwarAmana.lgaToDeliveryZone(customer.lga);
  const delivery = KasuwarAmana.deliveryZoneFeeNgn(zone)*trips.size;
  const subtotal = lines.reduce((sum,line)=>sum+line.amount,0);
  const units = lines.reduce((sum,x)=>sum+x.quantity,0);
  order.expectedTotal = subtotal + delivery;
  const body = document.getElementById('modalBody');
  body.innerHTML = '<div class="ka-review"><h3>Review your order</h3><p class="modal-sub">'+units+' item'+(units===1?'':'s')+' from '+sellers.size+' seller'+(sellers.size===1?'':'s')+'</p>'+
    '<div class="ka-review-address"><div><b>'+marketEscape(customer.name)+'</b> · '+marketEscape(customer.phone)+'<br>'+marketEscape(customer.address)+'<br><small>'+marketEscape(order.email)+'</small></div>'+
    '<button type="button" class="small-link" onclick="showCheckoutProfileStep(currentOrder.customer)">Edit</button></div>'+
    lines.map(line=>'<div class="ka-review-row"><span>'+marketEscape(line.item.item_name)+' × '+line.quantity+
      (line.choices?'<small>'+marketEscape(line.choices)+'</small>':'')+'</span><b>'+formatNGN(line.amount)+'</b></div>').join('')+
    '<div class="ka-review-summary"><div class="ka-review-row">Items<b>'+formatNGN(subtotal)+'</b></div>'+
    (trips.size ? '<div class="ka-review-row"><span>Rider delivery · '+marketEscape(customer.lga)+'<small>One trip per local seller</small></span><b>'+formatNGN(delivery)+'</b></div>' : '')+
    (lines.some(x=>x.item.delivery_area!=='katsina_only') ? '<small>For nationwide items, arrange delivery and any delivery charge with the seller.</small>':'')+
    '<div class="ka-review-row ka-review-total">Order total<b>'+formatNGN(order.expectedTotal)+'</b></div></div>'+
    '<button class="btn btn-ochre ka-checkout-action" id="placeOrderBtn">Place order · '+formatNGN(order.expectedTotal)+'</button>'+
    '<small>You’ll choose how to pay on the next screen.</small></div>';
  document.getElementById('orderModal').scrollTop = 0;
  document.getElementById('placeOrderBtn').addEventListener('click',finalizeMarketOrder,{once:true});
}

function stockChoiceHtml(item) {
  if (!item.stock_variants?.length) return '';
  return '<select class="ka-stock-choice" aria-label="Choose option" data-id="'+marketEscape(item.id)+'"><option value="">Select option</option>'+
    item.stock_variants.map(v => '<option value="'+marketEscape(v.id)+'" '+(item.chosenVariant?.id === v.id?'selected':'')+' '+(v.stock_qty < 1?'disabled':'')+'>'+
      marketEscape(Object.values(v.attributes).join(' / ') || v.sku) + ' · ' + formatNGN(v.price_ngn ?? item.price_ngn) + '</option>').join('')+'</select>';
}
const loadingCartItems = new Set();
function missingCartRows(ids) {
  return ids.filter(id => !marketListingCache[id]).map(id => '<div class="ka-cart-unavailable">'+
     (loadingCartItems.has(id)?'Loading item…':'This item couldn’t be loaded. <button onclick="loadCartDetails()">Retry</button>')+
     '<button data-remove="'+marketEscape(id)+'">Remove</button></div>').join('');
}
async function loadCartDetails() {
  for (const id of readCart()) {
    if (marketListingCache[id] || loadingCartItems.has(id)) continue;
    loadingCartItems.add(id);
    renderCart();
    try {
      const response = await fetch(API_BASE+'/listings/'+encodeURIComponent(id),{signal:AbortSignal.timeout(20000)});
      if (response.ok) cacheMarketItem((await response.json()).listing);
    } catch {} finally {
      loadingCartItems.delete(id);
      if (document.getElementById('cartSection').style.display !== 'none') renderCart();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('cartList').addEventListener('change', event => {
    if (!event.target.matches('.ka-stock-choice')) return;
    if (event.target.dataset.colorId) return setCartItemColor(event.target.dataset.colorId,event.target.value);
    rememberCartVariant(event.target.dataset.id, event.target.value);
    renderCart();
  });
  document.getElementById('cartList').addEventListener('click',event => {
    const {remove,check,step} = event.target.dataset;
    if (remove) return removeFromCartAndRender(remove);
    if (check) return toggleCartSelection(check);
    if (step) {
      const id = event.target.closest('[data-line]').dataset.line;
      const amounts = cartQuantities();
      amounts[id] = Math.max(1,amounts[id]+Number(step));
      writeCart(Object.keys(amounts),amounts);
      renderCart();
    }
  });
  const grid = document.getElementById('marketGrid');
  grid.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
  grid.addEventListener('click', e => {
    const card = e.target.closest('[data-id]');
    const control = e.target.closest('[data-action]');
    if (!card || !control) return;
    const id = card.dataset.id, item = marketListingCache[id];
    if (control.dataset.action === 'save') return toggleWishlist(id,control);
    if (control.dataset.action === 'add') {
      if (isInCart(id)) return handleBottomNavClick('cart');
      if (!item.variants?.length && !item.stock_variants?.length) {
        toggleCartItem(id);
        toast.success('Added to cart');
        return;
      }
    }
    openListingDetail(id);
  });
  document.getElementById('storeSearch').addEventListener('submit', e => {
    e.preventDefault();
    switchTab('market');
    clearTimeout(marketFilterDebounce);
    loadMarketplace();
    document.getElementById('marketSearchInput').blur();
    scrollToId('products');
  });
  document.getElementById('marketSearchInput').addEventListener('input', () => {
    if (document.body.classList.contains('selling') || document.getElementById('browse').hidden) switchTab('market');
    handleMarketFilterChange();
  });
  document.getElementById('marketCategoryPills').addEventListener('scroll',updateCategoryArrows,{passive:true});
  window.addEventListener('resize',updateCategoryArrows);
  updateCategoryArrows();
  updateCartBadge();
  const overlay = document.getElementById('orderOverlay');
  let returnFocus;
  new MutationObserver(() => {
    if (overlay.classList.contains('open')) {
      returnFocus = document.activeElement;
      const input = overlay.querySelector('input:not([type=hidden])') || overlay.querySelector('.modal');
      if (input) input.focus();
    } else if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  }).observe(overlay, {attributes:true,attributeFilter:['class']});
  document.addEventListener('keydown', e => {
    if (overlay.classList.contains('open')) {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {
        const nodes = Array.from(overlay.querySelectorAll('button,input,select,textarea,a[href],iframe')).filter(el => !el.disabled && el.getClientRects().length);
        const from = e.shiftKey ? 0 : nodes.length-1;
        if (document.activeElement === nodes[from]) {
          e.preventDefault();
          nodes[e.shiftKey?nodes.length-1:0].focus();
        }
      }
    } else if (e.key === 'Escape') {
      if (document.getElementById('botPanel').classList.contains('open')) toggleBot();
      else if (document.getElementById('listingDetailSection').style.display === 'block') closeListingDetail();
      else if (document.getElementById('browse').hidden) handleBottomNavClick('home');
    }
  });
});
