/* i18n.js — lightweight language layer for Kasuwar Amana
 *
 * Scope (deliberately small): this only handles (1) a persisted language
 * choice, (2) a strings table for chrome/UI text via data-i18n attributes,
 * and (3) a helper for looking up category/subcategory labels with a
 * label_ha field from shared/categories.json.
 *
 * STRINGS.ha and shared/categories.json's label_ha fields started as a
 * Google Translate draft and have since been corrected by a native Hausa
 * speaker (categories, subcategories, and all chrome strings below).
 * If new keys are added later, treat them the same way: MT draft first,
 * then a native-speaker pass before they're relied on.
 *
 * Loaded after kasuwaramana-shared.js, before page-specific scripts.
 */
(function (global) {
  'use strict';

  var LANG_KEY = 'kasuwaramana_lang';
  var SUPPORTED = ['en', 'ha'];

  // Reviewed and confirmed by a native Hausa speaker — toggle is live.
  var SHOW_TOGGLE = true;

  // UI chrome strings only — not listing content, not user-generated text.
  // Keys should describe the string's role (e.g. "nav.sell"), not its
  // English text, so English changes don't strand the ha entry.
  var STRINGS = {
    en: {
      'nav.sell': 'Sell',
      'nav.cart': 'Cart',
      'nav.account': 'Account',
      'checkout.confirm': 'Confirm order',
      'checkout.cancel': 'Cancel',
      'checkout.total': 'Total',
      'sell.submit': 'List item',
      'search.placeholder': 'Search for anything…'
      // Extend as flows are scoped in. Keep en authoritative — every key
      // here must exist before its ha counterpart is added.
    },
    ha: {
      // Native-speaker reviewed.
      'nav.sell': 'Sayarwa',
      'nav.cart': 'Siyayya',
      'nav.account': 'Asusu',
      'checkout.confirm': 'Tabbatar da oda',
      'checkout.cancel': 'Soke',
      'checkout.total': 'Jimilla',
      'sell.submit': 'Jerin abu',
      'search.placeholder': 'Nema'
    }
  };

  STRINGS.en.protected = "Buyer protection";
  STRINGS.ha.protected = "Kariyar mai saye";
  STRINGS.en.saved = "Saved";
  STRINGS.ha.saved = "Ajiye";
  STRINGS.en.cart = "Cart";
  STRINGS.ha.cart = "Kwando";
  STRINGS.en.marketplace = "Marketplace";
  STRINGS.ha.marketplace = "Kasuwa";
  STRINGS.en.findSeller = "Find a seller";
  STRINGS.ha.findSeller = "Nemi mai sayarwa";
  STRINGS.en.messages = "Messages";
  STRINGS.ha.messages = "Saƙonni";
  STRINGS.en.sellItem = "Sell an item";
  STRINGS.ha.sellItem = "Sayar da kaya";
  STRINGS.en.kicker = "THE KATSINA MARKETPLACE";
  STRINGS.ha.kicker = "KASUWAR KATSINA";
  STRINGS.en.headline = "Local finds. Delivered.";
  STRINGS.ha.headline = "Kayan nan kusa. Zuwa ƙofarka.";
  STRINGS.en.shopNow = "Shop now";
  STRINGS.ha.shopNow = "Yi sayayya";
  STRINGS.en.shopSafe = "Shop with confidence";
  STRINGS.ha.shopSafe = "Yi sayayya da kwanciyar hankali";
  STRINGS.en.trust = "Your payment stays with Amana until you receive and check your order.";
  STRINGS.ha.trust = "Amana za ta riƙe kuɗin har sai ka karɓa ka duba kayanka.";
  STRINGS.en.how = "How it works";
  STRINGS.ha.how = "Yadda yake aiki";
  STRINGS.en.categories = "Shop by category";
  STRINGS.ha.categories = "Zaɓi nau’in kaya";
  STRINGS.en.filters = "Filters";
  STRINGS.ha.filters = "Tace";
  STRINGS.en.latest = "Latest finds";
  STRINGS.ha.latest = "Sabbin kaya";
  STRINGS.en.results = "Search results";
  STRINGS.ha.results = "Sakamakon bincike";
  // Storefront refresh copy; Hausa phrasing should receive a native-speaker review before rollout.
  STRINGS.en.heroHeadOne = "Your market.";
  STRINGS.ha.heroHeadOne = "Kasuwarka.";
  STRINGS.en.heroHeadTwo = "Your city.";
  STRINGS.ha.heroHeadTwo = "Garinka.";
  STRINGS.en.heroSubtitle = "Discover products and sellers across Katsina.";
  STRINGS.ha.heroSubtitle = "Nemo kaya da masu sayarwa a Katsina.";
  STRINGS.en.trustGuide = "Learn how orders, payments and buyer protection work.";
  STRINGS.ha.trustGuide = "Koyi yadda oda, biyan kuɗi da kariyar mai saye suke aiki.";
  STRINGS.en.sellerShortcutSub = "Discover local shops";
  STRINGS.ha.sellerShortcutSub = "Nemo shagunan gida";
  STRINGS.en.trackShortcut = "Track your order";
  STRINGS.ha.trackShortcut = "Bibiyi odarka";
  STRINGS.en.trackShortcutSub = "View your order status";
  STRINGS.ha.trackShortcutSub = "Duba matsayin odarka";
  STRINGS.en.oneResult = "1 item";
  STRINGS.ha.oneResult = "Abu 1";
  STRINGS.en.resultSuffix = "items";
  STRINGS.ha.resultSuffix = "kaya";



  // Keep storefront copy paired so each new control has both languages.
  // Parameter values are displayed as text. Escape them at HTML boundaries.
  const shoppingCopy = {
    "shopLocal": ["Shop in Katsina", "Yi sayayya a Katsina"],
    "nav.shop": ["Shop", "Kasuwa"],
    "nav.sellers": ["Sellers", "Shaguna"],
    "nav.inbox": ["Inbox", "Saƙonni"],
    "nav.store": ["My store", "Shagona"],
    "nav.myAccount": ["My account", "Asusuna"],
    "nav.chat": ["Chat assistant", "Mataimaki"],
    "nav.whatsapp": ["WhatsApp support", "Taimako a WhatsApp"],
    "nav.home": ["Kasuwar Amana home", "Shafin farko na Kasuwar Amana"],
    "nav.prev": ["Previous categories", "Rukunin baya"],
    "nav.next": ["More categories", "Ƙarin rukuni"],
    "search.shop": ["Search products & shops", "Nemi kaya da shaguna"],
    "search.label": ["Search marketplace", "Bincika kasuwa"],
    "search.go": ["Search", "Nema"],
    "search.options": ["Marketplace search suggestions", "Shawarar abin nema a kasuwa"],
    "search.clear": ["Clear history", "Goge tarihin bincike"],
    "saved.items": ["Saved items", "Kayan da aka ajiye"],
    "saved.add": ["Save this item", "Ajiye wannan kaya"],
    "saved.remove": ["Remove from saved items", "Cire daga kayan da aka ajiye"],
    "compare.action": ["Compare", "Kwatanta"],
    "compare.selected": ["Comparing", "Ana kwatantawa"],
    "compare.view": ["View comparison", "Duba kwatanci"],
    "compare.count": ["{count} of 4 products selected", "An zaɓi kaya {count} cikin 4"],
    "stock.out": ["Sold out", "Ya ƙare"],
    "stock.check": ["Check stock", "Duba yawan kaya"],
    "stock.few": ["Only {count} left", "Saura {count} kawai"],
    "stock.left": ["{count} in stock", "Akwai {count}"],
    "stock.unavailable": ["Item unavailable", "Babu wannan kaya"],
    "stock.price": ["Price unavailable", "Babu farashi"],
    "stock.option": ["Choose an option", "Zaɓi nau’i"],
    "stock.style": ["Select a style", "Zaɓi salo"],
    "stock.matches": ["Choose matching colours", "Zaɓi launuka masu dacewa"],
    "stock.limit": ["Select up to {limit}", "Zaɓi har {limit}"],
    "item.choose": ["Choose options", "Zaɓi nau’i"],
    "item.buy": ["Buy now", "Saya yanzu"],
    "item.offer": ["Make an offer", "Yi ciniki"],
    "item.message": ["Message the seller", "Aika saƙo ga mai sayarwa"],
    "item.noPhoto": ["No photo", "Babu hoto"],
    "item.condition.new": ["New", "Sabo"],
    "item.condition.like_new": ["Like new", "Kamar sabo"],
    "item.condition.good": ["Good", "Mai kyau"],
    "item.condition.fair": ["Fair", "Matsakaici"],
    "shop.verified": ["Verified seller", "An tabbatar da mai sayarwa"],
    "shop.seller": ["Marketplace seller", "Mai sayarwa"],
    "cart.view": ["View cart", "Duba kwando"],
    "cart.open": ["Open cart", "Buɗe kwando"],
    "cart.add": ["Add to cart", "Sa a kwando"],
    "cart.added": ["Added to cart", "An saka a kwando"],
    "cart.optionAdded": ["Added selected option to cart", "An saka zaɓin a kwando"],
    "cart.title": ["Your cart", "Kwandonka"],
    "cart.clear": ["Clear cart", "Zubar da kwando"],
    "cart.empty": ["Your cart is empty", "Babu kaya a kwandonka"],
    "cart.browse": ["Browse the marketplace to find your next item.", "Bincika kasuwa don nemo kayan da kake so."],
    "cart.edit": ["Edit options", "Sauya zaɓi"],
    "cart.select": ["Select", "Zaɓi"],
    "cart.all": ["Select all", "Zaɓi duka"],
    "cart.from": ["Select all items from", "Zaɓi duk kayan"],
    "cart.selected": ["{price} selected", "An zaɓi na {price}"],
    "cart.check": ["Check options", "Duba zaɓuɓɓuka"],
    "cart.review": ["Check selected items", "Duba kayan da aka zaɓa"],
    "cart.increase": ["Increase quantity", "Ƙara yawa"],
    "cart.decrease": ["Decrease quantity", "Rage yawa"],
    "cart.line": ["{amount} for {count}", "{amount} na guda {count}"],
    "cart.subtotal": ["Subtotal · {count} items · Delivery excluded", "Jimillar kaya {count} · Ban da kuɗin kaiwa"],
    "cart.one": ["Subtotal · 1 item · Delivery excluded", "Jimillar kaya 1 · Ban da kuɗin kaiwa"],
    "cart.checkout": ["Checkout", "Ci gaba"],
    "cart.fee": ["Review delivery costs for your address before placing your order.", "Duba kuɗin kaiwa adireshinka kafin yin oda."],
    "cart.shared": ["Selected options share stock. Reduce quantity to available stock.", "Zaɓuɓɓukan sun fi adadin kayan da ake da su. Rage yawan."],
    "cart.limit": ["Select up to 20 items per order.", "Zaɓi kaya 20 ko ƙasa da haka a oda guda."],
    "cart.correction": ["Some selected items need attention before checkout.", "Duba kayan da aka zaɓa kafin ka ci gaba."],
    "cart.pending": ["Loading item…", "Ana ɗauko kaya…"],
    "cart.failed": ["This item couldn’t be loaded.", "Ba a iya ɗauko wannan kaya ba."],
    "cart.choose": ["Choose option", "Zaɓi nau’i"],
    "remove": ["Remove", "Cire"],
    "retry": ["Try again", "Sake gwadawa"],
    "loading": ["Loading…", "Ana ɗauko bayanai…"],
    "filter.refine": ["Refine products", "Tace kaya"],
    "filter.auto": ["Changes apply automatically", "Za a aiwatar da sauyi nan take"],
    "filter.clear": ["Clear all", "Goge duka"],
    "filter.min": ["Min price (₦)", "Mafi ƙarancin farashi (₦)"],
    "filter.max": ["Max price (₦)", "Mafi yawan farashi (₦)"],
    "filter.any": ["Any", "Duka"],
    "filter.area": ["Seller delivery area", "Inda mai sayarwa ke kai kaya"],
    "filter.anywhere": ["Any delivery area", "Ko’ina"],
    "filter.nationwide": ["Nationwide", "Faɗin ƙasa"],
    "filter.local": ["Katsina only", "Katsina kawai"],
    "filter.sort": ["Sort by", "Jera ta"],
    "filter.best": ["Best match (or newest)", "Mafi dacewa ko sabon kaya"],
    "filter.newest": ["Newest first", "Sabbin kaya da farko"],
    "filter.asc": ["Price: Low to High", "Daga arha zuwa tsada"],
    "filter.desc": ["Price: High to Low", "Daga tsada zuwa arha"],
    "filter.stock": ["In stock only", "Kayan da ake da su kawai"],
    "filter.condition": ["Condition", "Yanayin kaya"],
    "filter.remove": ["Remove filter", "Cire mataci"],
    "search.save": ["Save this search", "Ajiye binciken"],
    "search.saved": ["Saved searches", "Binciken da aka ajiye"],
    "search.forget": ["Clear saved searches", "Goge binciken da aka ajiye"],
    "catalog.loading": ["Loading products…", "Ana ɗauko kaya…"],
    "catalog.more": ["Load more products", "Ƙarin kaya"],
    "catalog.complete": ["All loaded", "An ɗauko duka"],
    "catalog.loadingMore": ["Loading more products…", "Ana ɗauko ƙarin kaya…"],
    "catalog.loaded": ["{count} loaded", "An ɗauko kaya {count}"],
    "catalog.available": ["More available", "Akwai ƙari"],
    "catalog.end": ["End of results", "Ƙarshen sakamako"],
    "catalog.retry": ["Could not load more products. Try again.", "Ba a iya ɗauko ƙarin kaya ba. Sake gwadawa."],
    "catalog.failed": ["We couldn’t load the marketplace", "Ba a iya buɗe kasuwa ba"],
    "catalog.connect": ["The store may take a moment to wake up. Check your connection and try again.", "Buɗe kasuwa na iya ɗaukar lokaci. Duba haɗin intanet ka sake gwadawa."],
  };
  for (const [key, pair] of Object.entries(shoppingCopy)) {
    STRINGS.en[key] = pair[0];
    STRINGS.ha[key] = pair[1];
  }

  let activeLanguage;
  function getLang() {
    if (activeLanguage) return activeLanguage;
    try {
      const stored = global.localStorage.getItem(LANG_KEY);
      if (SUPPORTED.includes(stored)) return stored;
    } catch (e) { /* Use this tab's language when storage is unavailable. */ }
    return 'en';
  }

  function setLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) return;
    activeLanguage = lang;
    try { global.localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    document.documentElement.lang = lang;
    applyStrings();
    document.dispatchEvent(new CustomEvent('kasuwaramana:langchange', { detail: { lang: lang } }));
  }

  // t(key) — chrome string lookup. Always falls back to English, then to
  // the key itself, so a missing translation degrades to readable English
  // rather than a blank label or a raw key on screen.
  function t(key, values) {
    const table = STRINGS[getLang()] || STRINGS.en;
    const text = table[key] || STRINGS.en[key] || key;
    return values ? text.replace(/\{(\w+)\}/g, (token, k) => values[k] ?? token) : text;
  }

  function condition(value) {
    const key = 'item.condition.' + value;
    return STRINGS.en[key] ? t(key) : global.KasuwarAmana.conditionLabel(value);
  }

  // categoryEntryLabel(categoryObj) — for entries loaded from
  // shared/categories.json, which carries { value, label, label_ha }.
  // Falls back to English label when label_ha is blank/missing.
  // Named distinctly from KasuwarAmana.categoryLabel(value), which takes a
  // category *value string* and always returns English — different
  // signature, so keeping separate names avoids confusing the two.
  function categoryEntryLabel(entry) {
    if (!entry) return '';
    var lang = getLang();
    if (lang === 'ha' && entry.label_ha) return entry.label_ha;
    return entry.label || '';
  }

  function applyStrings(root = document) {
    for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      const key = 'data-i18n-' + attr;
      for (const el of root.querySelectorAll('[' + key + ']')) el.setAttribute(attr, t(el.getAttribute(key)));
    }
  }

  function buildToggle() {
    if (!SHOW_TOGGLE) return;
    if (document.getElementById('ka-lang-toggle')) return;

    var wrap = document.createElement('div');
    wrap.id = 'ka-lang-toggle';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language / Harshe');
    wrap.style.cssText = [
      'position:fixed', 'top:10px', 'right:10px', 'z-index:9999',
      'display:flex', 'background:#141B33', 'border-radius:8px',
      'overflow:hidden', 'font-family:inherit', 'font-size:13px',
      'box-shadow:0 2px 8px rgba(0,0,0,.15)'
    ].join(';');

    ['en', 'ha'].forEach(function (lang) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = lang === 'en' ? 'EN' : 'HA';
      btn.setAttribute('data-lang-btn', lang);
      btn.setAttribute('aria-pressed', String(getLang() === lang));
      btn.style.cssText = [
        'padding:6px 10px', 'border:none', 'cursor:pointer',
        'color:#fff', 'font-weight:600',
        'background:' + (getLang() === lang ? '#B5651D' : 'transparent')
      ].join(';');
      btn.addEventListener('click', function () {
        setLang(lang);
        Array.prototype.forEach.call(
          wrap.querySelectorAll('[data-lang-btn]'),
          function (b) {
            b.setAttribute('aria-pressed', String(b.dataset.langBtn === lang));
            b.style.background = b.getAttribute('data-lang-btn') === lang ? '#B5651D' : 'transparent';
          }
        );
      });
      wrap.appendChild(btn);
    });

    (document.getElementById('kaLanguage') || document.body).appendChild(wrap);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.documentElement.lang = getLang();
    applyStrings();
    buildToggle();
  });

  global.KasuwaramanaI18n = {
    getLang: getLang,
    setLang: setLang,
    t: t,
    condition: condition,
    applyStrings: applyStrings,
    categoryEntryLabel: categoryEntryLabel,
    showToggle: function () { return SHOW_TOGGLE; }
  };
})(window);
