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
  KABuyerExplore.clearDelivery();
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
  const filterCount = filters.condition.length + Number(filters.inStockOnly) + Number(Boolean(filters.sort)) + Number(Boolean(KABuyerExplore.delivery())) +
      ['marketMinPrice','marketMaxPrice'].filter(id => document.getElementById(id).value).length;
  const lang = KasuwaramanaI18n.getLang();
  const category = selectedMarketCategory && KasuwarAmana.categoryLabelForLang(selectedMarketCategory,lang);
  document.getElementById('productHeading').textContent = query
    ? KasuwaramanaI18n.t('results') + ' · “' + query + '”' : category || KasuwaramanaI18n.t('latest');
  document.getElementById('resetSearch').hidden = !category && !query && !filterCount;
  document.getElementById('filterTotal').textContent = filterCount ? '('+filterCount+')' : '';
  document.querySelector('.ka-lead').hidden = !!(query || category || filterCount);
  KABuyerExplore.updateChips();
}

function updateMarketplaceResultCount(value) {
  const count=document.getElementById('marketResultCount');
  if (!count) return;
  if (value===null) { delete count.dataset.resultCount; count.textContent=''; return; }
  if (typeof value==='number') count.dataset.resultCount=String(value);
  if (!Object.hasOwn(count.dataset,'resultCount')) return;
  const total=Number(count.dataset.resultCount);
  count.textContent=total===1 ? KasuwaramanaI18n.t('oneResult') : total+' '+KasuwaramanaI18n.t('resultSuffix');
}

function marketLoadFailed() {
  updateMarketplaceResultCount(null);
  document.getElementById('marketGrid').innerHTML = '<div class="ka-empty" role="alert">'+marketIcon('refresh')+'<h3>We couldn’t load the marketplace</h3>' +
    '<p>The store may take a moment to wake up. Check your connection and try again.</p>' +
    '<button class="ka-solid" onclick="loadMarketplace()">Try again</button></div>';
}

function productPriceLabel(item) {
  return KAItemUI.moneyDescription(item,null).price;
}

// A single search result has room for the seller's options and a direct action.
function productSummary(item) {
  const ha = KasuwaramanaI18n.getLang() === 'ha';
  const category = item.subcategory
    ? KasuwarAmana.subcategoryLabelForLang(item.subcategory,ha?'ha':'en')
    : KasuwarAmana.categoryLabelForLang(item.category,ha?'ha':'en');
  const choices = KAItemUI.variants(item).length ? KAItemUI.variants(item).filter(v=>KAItemUI.stock(v.stock_qty)>0).map(v=>KAItemUI.attrEntries(v.attributes).map(([,value])=>value).join(' / ')) : KAItemUI.visualVariants(item).map(v=>v.color);
  const options = [...new Set(choices.filter(Boolean))];
  const delivery = item.delivery_area === 'katsina_only' ? (ha?'Isarwa a Katsina':'Delivery in Katsina') :
    item.delivery_area === 'nationwide' ? (ha?'Isarwa a Najeriya':'Nationwide delivery') :
    (ha?'Tambayi mai sayarwa':'Ask about delivery');
  return {
    caption:'<span class="ka-caption">'+marketEscape(category)+'</span>',
    options:options.length ? '<span class="ka-option-preview">'+options.slice(0,4).map(label=>'<span>'+marketEscape(label)+'</span>').join('')+
      (options.length>4?'<span>+'+(options.length-4)+'</span>':'')+'</span>' : '',
    delivery:'<span class="ka-delivery-preview">'+marketIcon('truck')+delivery+'</span>'
  };
}

// Catalog presentation only; all prices, stocks, choices, delivery and seller
// ratings come from the existing public listing response. No fabricated
// product rating, popularity, discount or delivery promise is displayed.
function catalogPricePresentation(label,sale) {
  const parts=String(label||'').split(' – ');
  return '<span class="ka-catalog-price-main">'+marketEscape(parts.length===2?parts[0]:label)+'</span>'+
    (parts.length===2?' <span class="ka-catalog-price-end">– '+marketEscape(parts[1])+'</span>':'')+sale;
}
function catalogCardFacts(item,ha,available) {
  const rows=KAItemUI.variants(item), visual=KAItemUI.visualVariants(item);
  const count=available&&rows.length?rows.filter(v=>KAItemUI.stock(v.stock_qty)>0).length:0;
  const styles=!rows.length?visual.length:0;
  const optionLabel=count?(ha?'Zaɓuɓɓuka '+count:count+' '+(count===1?'option':'options')+' in stock'):
    styles?(ha?'Salon '+styles:styles+' '+(styles===1?'style':'styles')+' listed'):'';
  const area=item.delivery_area==='nationwide'?(ha?'Isarwa a Najeriya':'Nationwide delivery'):
    item.delivery_area==='katsina_only'?(ha?'Isarwa a Katsina':'Katsina only'):'';
  const seller=item.seller||{},avg=Number(seller.avg_rating),n=Number(seller.rating_count);
  const hasRating=seller.avg_rating!=null&&seller.avg_rating!==''&&Number.isFinite(avg)&&avg>=1&&avg<=5&&Number.isSafeInteger(n)&&n>0;
  const rating=hasRating?'<span class="ka-catalog-seller-rating" aria-label="'+marketEscape((ha?'Ƙimar mai sayarwa: ':'Seller rating: ')+avg.toFixed(1)+' / 5 ('+n+')')+'"><span class="ka-seller-star" aria-hidden="true">★</span><strong>'+avg.toFixed(1)+'</strong><span>('+n.toLocaleString('en-NG')+')</span><span>'+ (ha?'mai sayarwa':'seller')+'</span></span>':'';
  return {
    option:optionLabel?'<span class="ka-card-option-cue">'+marketEscape(optionLabel)+'</span>':'',
    delivery:area?'<span class="ka-card-delivery">'+marketIcon('truck')+marketEscape(area)+'</span>':'',
    rating
  };
}
function catalogSellerPresentation(item) {
  const seller=item.seller||{},verified=seller.verified===true;
  const name=String(seller.display_name||KasuwarAmana.listingLocationLabel(item)||'').trim().replace(/,+$/,'');
  return '<span class="ka-seller"><span class="ka-seller-symbol"'+(verified?' data-verified="true" role="img" aria-label="'+KasuwaramanaI18n.t('shop.verified')+'" title="'+KasuwaramanaI18n.t('shop.verified')+'"':'')+'>'+marketIcon(verified?'shield':'store')+'</span><span class="ka-seller-name" title="'+marketEscape(name)+'">'+marketEscape(name)+'</span></span>';
}

function productAction(item, inCart) {
  if (inCart) return KasuwaramanaI18n.t('cart.view');
  if (!KADiscovery.available(item)) return KasuwaramanaI18n.t('stock.out');
  return KasuwaramanaI18n.t(item.variants?.length || item.stock_variants?.length ? 'item.choose' : 'cart.add');
}

function productPhoto(item, color, variant) {
  const photos = KAItemUI.galleryPhotos(item, color, variant);
  const picture = src => !/\.(mp4|mov|webm)(\?|$)/i.test(src);
  return photos.find(picture) || KAItemUI.safePhotos(item.photo_urls).find(picture) ||
    KAItemUI.visualVariants(item).flatMap(v => KAItemUI.safePhotos(v.photos)).find(picture) ||
    KAItemUI.variants(item).flatMap(v => KAItemUI.safePhotos(v.photo_urls)).find(picture);
}

function renderMarketplace(listings) {
  const grid = document.getElementById('marketGrid');
  updateMarketplaceResultCount(listings.length);
  if (!listings.length) {
    const filtered = !document.getElementById('resetSearch').hidden;
    grid.innerHTML = '<div class="ka-empty">'+marketIcon(filtered?'search':'store')+
      (filtered ? '<h3>No matching products</h3><p>Try another category or remove a filter.</p><button class="ka-solid" onclick="resetStoreFilters()">See all products</button>' :
        '<h3>No listings yet</h3><p>Have something to sell in Katsina?</p><button class="ka-solid" onclick="switchTab(\'sell\')">List an item</button>')+'</div>';
    return;
  }
  const cartIDs = new Set(readCart());
  grid.innerHTML = listings.map((item, index) => {
    const realPhoto = productPhoto(item);
    const action = productAction(item,cartIDs.has(item.id));
    const solo = listings.length === 1;
    const summary = solo ? productSummary(item) : {};
    const ha = KasuwaramanaI18n.getLang() === 'ha';
    const saved = isSavedLocally(item.id);
    const availability = KAItemUI.availability(item,null);
    const available = KADiscovery.available(item);
    const img = realPhoto ? '<img src="'+marketEscape(realPhoto)+'" alt="" loading="'+(index<2?'eager':'lazy')+'" decoding="async">' : '<span class="ka-photo-missing">'+(ha?'Babu hoto':'No photo')+'</span>';
    const variantPrice=productPriceLabel(item);
    const sale = !item.stock_variants?.length && item.on_sale && Number(item.compare_at_price_ngn) > Number(item.price_ngn) ? '<s>'+formatNGN(item.compare_at_price_ngn)+'</s>' : '';
    const stock = !available ? (KasuwaramanaI18n.t(availability.tone==='out'?'stock.out':'stock.check')) : (!item.stock_variants?.length && !item.always_in_stock && item.stock_qty > 0 && item.stock_qty <= 3 ? KasuwaramanaI18n.t('stock.few',{count:Number(item.stock_qty)}) : '');
    const condition = item.condition ? KasuwaramanaI18n.condition(item.condition) : '';
    const conditionHtml=condition ? '<span class="ka-condition">'+marketEscape(condition)+'</span>' : '';
    const title='<span class="ka-item-title" title="'+marketEscape(item.item_name)+'">'+marketEscape(item.item_name)+'</span>';
    const price='<span class="ka-price'+(item.stock_variants?.length?' ka-range':'')+'">'+catalogPricePresentation(variantPrice,sale)+'</span>';
    const facts=catalogCardFacts(item,ha,available),sellerHtml=catalogSellerPresentation(item);
    const body=solo?'<span class="ka-feature-info">'+summary.caption+conditionHtml+title+price+KABuyerExplore.cardBudget(item)+(summary.options || '')+'</span>'+
      '<span class="ka-fulfilment">'+sellerHtml+summary.delivery+facts.rating+'<span class="ka-view-item">'+(ha?'Duba kaya':'View item')+marketIcon('arrow')+'</span></span>':
      '<span class="ka-card-content">'+((conditionHtml||facts.option)?'<span class="ka-card-kickers">'+conditionHtml+facts.option+'</span>':'')+
      title+price+KABuyerExplore.cardBudget(item)+'<span class="ka-card-meta">'+sellerHtml+((facts.delivery||facts.rating)?'<span class="ka-card-facts">'+facts.delivery+facts.rating+'</span>':'')+'</span></span>';
    return '<article class="ka-item ka-catalog-card'+(solo?' ka-feature':'')+'" data-id="'+marketEscape(item.id)+'">' +
      '<button type="button" class="ka-item-open" data-action="open"><span class="ka-product-photo">'+marketIcon('bag')+img+
      (stock ? '<span class="ka-stock'+(!available?' ka-sold-out':' ka-stock-low')+'">'+marketEscape(stock)+'</span>' : '') + '</span>'+
      body+'</button>'+
      '<button type="button" class="ka-save save-heart'+(saved?' saved':'')+'" data-action="save" data-listing-id="'+marketEscape(item.id)+'" aria-pressed="'+saved+'" aria-label="'+KasuwaramanaI18n.t(saved?'saved.remove':'saved.add')+'">'+marketIcon('heart')+'</button>'+
      '<div class="ka-card-actions">'+KADiscovery.compareButton(item.id)+
      (solo?'':'<button type="button" class="ka-add" data-action="add" aria-label="'+action+'" '+(!available&&!cartIDs.has(item.id)?'disabled':'')+'>'+action+'</button>')+'</div></article>';
  }).join('');
  KADiscovery.updateToggles();
}

function cartRows(){return KACartLines.read(localStorage);}
function readCart(){return [...new Set(cartRows().map(row=>row.listingId))];}
function cartCount(){return cartRows().reduce((sum,row)=>sum+row.quantity,0);}
function writeCartRows(rows){
  KACartLines.write(localStorage,rows);
  const keys=new Set(rows.map(r=>r.key));
  for(const k of Object.keys(cartSelection))if(!keys.has(k))delete cartSelection[k];
  updateCartShortcuts();updateCartBadge();
}
function updateCartShortcuts() {
  const ids=readCart();
  const cart=document.querySelector('#listingDetailFooter [data-view-cart]');
  if(cart)cart.innerHTML=marketIcon('cart')+(ids.length?'<span class="footer-icon-badge">'+cartCount()+'</span>':'');
  document.querySelectorAll('.ka-item').forEach(el=>{
    const button=el.querySelector('.ka-add');if(!button)return;
    const inCart=ids.includes(el.dataset.id);
    const item=marketListingCache[el.dataset.id];
    if(!item)return;
    button.disabled=!inCart&&!KADiscovery.available(item);
    button.textContent=productAction(item,inCart);
    button.setAttribute('aria-label',button.textContent);
  });
}
function invalidatePurchasedStock(lines) {
  for(const line of lines){
    if(!line.variant&&line.item.always_in_stock)continue;
    const stock=line.variant||line.item;
    stock.stock_qty=Math.max(0,stock.stock_qty-line.quantity);
    line.item.in_stock=line.variant?line.options.some(v=>v.stock_qty>0):stock.stock_qty>0;
  }
  loadMarketplace();
}
function removePurchasedItems(keys) {
  writeCartRows(cartRows().filter(row=>!keys.includes(row.key)));
  if(document.getElementById('cartSection').style.display!=='none')renderCart();
}
function saveCartLine(key,changes){
  const rows=cartRows(),old=rows.find(r=>r.key===key);
  if(!old)return;
  const next=KACartLines.normalized({...old,...changes});if(!next)return;
  const revised=KACartLines.revise(rows,key,changes);
  if(revised===rows){toast.error('Choose up to 20 units per option.');return renderCart();}
  const selected=cartSelection[key]||cartSelection[next.key];
  delete cartSelection[key];cartSelection[next.key]=!!selected;
  writeCartRows(revised);renderCart();
}
function addCartLine(id,quantity,color,variantId){
  const proposed=KACartLines.normalized({listingId:id,quantity,color,variantId});
  if(!proposed)return false;
  const rows=cartRows(),previous=rows.find(r=>r.key===proposed.key);
  const amount=proposed.quantity+(previous?.quantity||0);
  const check=checkoutItem(id,amount,proposed.color,proposed.variantId);
  if(!check||check.warning){toast.error(check?.warning||'Item unavailable');return false;}
  if(previous)previous.quantity=amount;else rows.push(proposed);
  cartSelection[proposed.key]=true;writeCartRows(rows);
  if(document.getElementById('cartSection').style.display!=='none')renderCart();
  return true;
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
  else if (!Number.isSafeInteger(quantity)||quantity<1||quantity>limit) warning = 'Select up to '+limit;
  else if (!Number.isFinite(price) || !(price > 0)) warning = 'Price unavailable';
  return {item, quantity, color, variant, options, colors, limit, choices:[...choices].join(' / '), price, amount:price*quantity, warning};
}

function selectedCartLines() {
  return cartRows().map(row=>{
    const line=checkoutItem(row.listingId,row.quantity,row.color,row.variantId);
    return line?{...line,key:row.key}:null;
  });
}
function cartLineHtml(line) {
  const {item,variant,price,quantity,limit,warning,colors,color}=line;
  const id=marketEscape(line.key),name=marketEscape(item.item_name),checked=!!cartSelection[line.key];
  const photo=KAItemUI.safePhotos(item.photo_urls).find(url=>!/\.(mp4|mov|webm)(\?|$)/i.test(url));
  const image=photo?'<img class="cart-product-thumb" alt="" src="'+marketEscape(photo)+'">':marketIcon('bag');
  const label=marketEscape(KasuwarAmana.itemDetailSchemaFor(item.category,item.subcategory).variantLabel||'Colour');
  const colorChoice=colors.length?'<select class="ka-stock-choice" aria-label="'+label+'" data-color-id="'+id+'"><option value="">'+label+'</option>'+
    colors.map(v=>'<option value="'+marketEscape(v.color)+'" '+(color===v.color?'selected':'')+'>'+marketEscape(v.color)+'</option>').join('')+'</select>':'';
  const stockValue=variant?.stock_qty ?? (!item.stock_variants?.length&&!item.always_in_stock?item.stock_qty:null);
  const stockKnown=stockValue!==null&&stockValue!==undefined&&stockValue!==''&&Number.isSafeInteger(Number(stockValue))&&Number(stockValue)>=0;
  const selectionSummary=(line.choices?'<span class="ka-cart-selected-option">Selected: '+marketEscape(line.choices)+'</span>':'')+
    (!warning&&stockKnown?'<span class="ka-cart-stock-fact">'+marketEscape(String(stockValue))+' in stock</span>':'');
  return '<div class="cart-product-card" data-line="'+id+'">'+
    '<button type="button" class="cart-product-check'+(checked?' checked':'')+'" data-check="'+id+'" aria-pressed="'+checked+'" aria-label="Select '+name+' '+marketEscape(line.choices)+'"></button>'+
    '<div class="cart-product-thumb-wrap">'+image+'</div>'+
    '<div class="cart-product-body"><div class="cart-product-name">'+name+'</div>'+
    '<div class="cart-product-price">'+(Number.isFinite(price)&&price>0?formatNGN(price)+' / item':'Price unavailable')+
    '<small class="ka-cart-line-total">'+(!warning?formatNGN(line.amount)+' for '+quantity:'Choose a valid option')+'</small></div>'+(selectionSummary?'<div class="ka-cart-selection-summary">'+selectionSummary+'</div>':'')+colorChoice+stockChoiceHtml({...item,chosenVariant:variant},line.key)+
    (warning?'<small class="inline-error">'+marketEscape(warning)+'</small>':'')+
    '<div class="ka-line-actions"><div class="ka-stepper">'+
    '<button aria-label="Decrease quantity" data-step="-1" '+(quantity<=1?'disabled':'')+'>−</button><span>'+quantity+'</span>'+
    '<button aria-label="Increase quantity" data-step="1" '+(quantity>=limit?'disabled':'')+'>+</button></div>'+
    '<button class="cart-product-remove" data-remove="'+id+'">Remove</button></div></div></div>';
}
function renderCart() {
  const rows=cartRows(),ids=rows.map(r=>r.key),list=document.getElementById('cartList'),count=cartCount();
  if(!list)return;
  document.getElementById('cartPageCount').textContent=count?'('+count+')':'';
  document.body.classList.toggle('cart-footer-visible',!!count);
  if(!count){list.innerHTML='<div class="ka-empty-cart">'+marketIcon('cart')+'<h3>Your cart is empty</h3><p>Browse the marketplace to find your next item.</p><button class="btn btn-ochre" onclick="handleBottomNavClick(\'home\')">Shop now</button></div>';return;}
  const groups=new Map(),lines=selectedCartLines();
  lines.forEach(line=>{if(!line)return;const key=line.item.seller_email;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(line);});
  const summary=KAOrders.checkoutSummary(ids,lines,cartSelection);
  const selectedLines=lines.filter((l,i)=>cartSelection[ids[i]]);
  const sharedIssue=KACartLines.sharedStockIssue(selectedLines);
  const invalid=!summary.complete||sharedIssue||!summary.units||summary.units>20;
  const all=ids.every(id=>cartSelection[id]);
  const blocks=[...groups.values()].map(group=>{
    const seller=group[0].item.seller;
    const name=marketEscape(seller?.display_name||seller?.storeName||'Marketplace seller');
    const selected=group.filter(l=>cartSelection[l.key]);
    const valid=selected.every(l=>!l.warning);
    return '<div class="cart-seller-group"><div class="cart-seller-group-header">'+
      '<label class="ka-cart-seller-toggle"><input type="checkbox" data-cart-seller aria-label="Select all items from '+name+'"></label>'+marketIcon('store')+
      '<span class="ka-cart-seller-name">'+name+'</span><span class="ka-cart-seller-subtotal">'+(valid?formatNGN(selected.reduce((n,l)=>n+l.amount,0))+' selected':'Check options')+'</span></div>'+
      group.map(cartLineHtml).join('')+'</div>';
  }).join('');
  list.innerHTML='<div class="cart-select-all-row"><button type="button" aria-label="Select all" aria-pressed="'+all+'" class="cart-product-check'+(all?' checked':'')+'" onclick="toggleCartSelectAll()"></button>Select all</div>'+
    blocks+missingCartRows(rows)+
    '<p class="ka-fee-info" role="status">'+(sharedIssue?'Selected options share stock. Reduce quantity to available stock.':summary.units>20?'Select up to 20 items per order.':!summary.complete?'Some selected items need attention before checkout.':'Review delivery costs for your address before placing your order.')+'</p>'+
    '<div class="cart-page-footer"><div class="cart-page-footer-row"><div class="cart-page-footer-total">'+
    '<span class="label">Subtotal · '+summary.units+' units · '+summary.rows+' selected options · excludes delivery</span><span class="amount">'+(summary.complete?formatNGN(summary.total):'Check selected items')+'</span></div>'+
    '<button class="btn btn-ochre" onclick="startCartCheckout()" id="cartCheckoutBtn" '+(invalid?'disabled':'')+'>Checkout</button></div></div>';
  KAOrders.syncCartGroups(list,cartSelection);
}
function startCartCheckout(){
  const ids=cartRows().map(r=>r.key),all=selectedCartLines(),lines=all.filter((l,i)=>cartSelection[ids[i]]);
  if(!lines.length||lines.some(l=>!l||l.warning)||KACartLines.sharedStockIssue(lines)||lines.reduce((n,l)=>n+l.quantity,0)>20)return renderCart();
  beginMarketCheckout(lines,true);
}

function openMarketOrder(id, color, quantity=1) {
  const line = checkoutItem(id,quantity,color,KAEnhancements.getSelectedStockVariantId(id));
  if (!line || line.warning) return toast.error(line?.warning || 'Item unavailable');
  beginMarketCheckout([line], false);
}

function beginMarketCheckout(lines, fromCart) {
  const group = lines.length>1 || lines[0].quantity>1;
  currentOrder = {
    marketplace:true, cart:group, lines, fromCart, otpPurpose:'signup',
    listingId:lines[0].item.id, variantId:lines[0].variant?.id, variantColor:lines[0].color,
    cartLineKeys:lines.map(line=>line.key).filter(Boolean), items:KACartLines.payload(lines)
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

function stockChoiceHtml(item, rowKey=item.id) {
  if (!item.stock_variants?.length) return '';
  return '<select class="ka-stock-choice" aria-label="Choose option" data-id="'+marketEscape(rowKey)+'"><option value="">Select option</option>'+
    item.stock_variants.map(v => '<option value="'+marketEscape(v.id)+'" '+(item.chosenVariant?.id === v.id?'selected':'')+' '+(v.stock_qty < 1?'disabled':'')+'>'+
      marketEscape(Object.values(v.attributes).join(' / ') || v.sku) + ' · ' + formatNGN(v.price_ngn ?? item.price_ngn) + '</option>').join('')+'</select>';
}
const loadingCartItems = new Set();
function missingCartRows(rows) {
  return rows.filter(row=>!marketListingCache[row.listingId]).map(row=>'<div class="ka-cart-unavailable">'+
    '<button type="button" class="cart-product-check'+(cartSelection[row.key]?' checked':'')+'" aria-label="Select unavailable option" aria-pressed="'+!!cartSelection[row.key]+'" data-check="'+marketEscape(row.key)+'"></button>'+
     (loadingCartItems.has(row.listingId)?'Loading item…':'This item couldn’t be loaded. <button onclick="loadCartDetails()">Retry</button>')+
     '<button data-remove="'+marketEscape(row.key)+'">Remove</button></div>').join('');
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
    if(event.target.dataset.colorId)return saveCartLine(event.target.dataset.colorId,{color:event.target.value});
    saveCartLine(event.target.dataset.id,{variantId:event.target.value});
  });
  document.getElementById('cartList').addEventListener('click',event => {
    const {remove,check,step} = event.target.dataset;
    if (remove) return removeFromCartAndRender(remove);
    if (check) return toggleCartSelection(check);
    if (step) {
      const id = event.target.closest('[data-line]').dataset.line;
      const row=cartRows().find(r=>r.key===id);
      if(row)saveCartLine(id,{quantity:Math.max(1,row.quantity+Number(step))});
    }
  });
  const grid = document.getElementById('marketGrid');
  grid.addEventListener('error', e => {
    if (!e.target.matches('.ka-product-photo img')) return;
    const missing = document.createElement('span');
    missing.className = 'ka-photo-missing';
    missing.textContent = KasuwaramanaI18n.t('item.noPhoto');
    e.target.replaceWith(missing);
  }, true);
  grid.addEventListener('click', e => {
    const card = e.target.closest('[data-id]');
    const control = e.target.closest('[data-action]');
    if (!card || !control) return;
    const id = card.dataset.id, item = marketListingCache[id];
    if (control.dataset.action === 'save') return toggleWishlist(id,control);
    if (control.dataset.action === 'add') {
      if (isInCart(id)) return handleBottomNavClick('cart');
      if (!item.variants?.length && !item.stock_variants?.length) {
        if(toggleCartItem(id))toast.success('Added to cart');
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
