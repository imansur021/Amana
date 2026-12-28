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

  function getLang() {
    try {
      var stored = global.localStorage.getItem(LANG_KEY);
      if (SUPPORTED.indexOf(stored) !== -1) return stored;
    } catch (e) { /* localStorage unavailable, fall through */ }
    return 'en';
  }

  function setLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) return;
    try { global.localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    document.documentElement.lang = lang;
    applyStrings();
    document.dispatchEvent(new CustomEvent('kasuwaramana:langchange', { detail: { lang: lang } }));
  }

  // t(key) — chrome string lookup. Always falls back to English, then to
  // the key itself, so a missing translation degrades to readable English
  // rather than a blank label or a raw key on screen.
  function t(key) {
    var lang = getLang();
    var table = STRINGS[lang] || {};
    if (table[key]) return table[key];
    if (STRINGS.en[key]) return STRINGS.en[key];
    return key;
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

  function applyStrings() {
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      nodes[i].textContent = t(key);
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
    categoryEntryLabel: categoryEntryLabel,
    showToggle: function () { return SHOW_TOGGLE; }
  };
})(window);
