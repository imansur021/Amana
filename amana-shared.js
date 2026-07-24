/**
 * amana-shared.js
 *
 * Pure business-logic module shared by index.html, status.html, and
 * admin.html — pricing math, formatting, and the category/condition/
 * payout label tables. No DOM access here on purpose: this is the part
 * of the frontend that's still useful once this becomes a proper
 * multi-page app with routing, so it stays plain and portable rather
 * than tied to any one page's markup.
 *
 * CATEGORY_LABELS / CONDITION_LABELS / PAYOUT_LABELS below mirror
 * amana-backend/routes/listings.js (VALID_CATEGORIES, VALID_CONDITIONS)
 * and amana-backend/routes/orders.js (VALID_PAYOUT_STATUSES). There's
 * no build step wiring frontend to backend, so these are typed twice
 * on purpose — if you add a category/condition/payout status on the
 * backend, update the matching table here too.
 *
 * Loaded as a plain <script src="amana-shared.js"> global (window.Amana)
 * today; also exports via module.exports so it drops into a bundler or
 * ES-module setup later with no rewrite.
 */
(function (global) {
  'use strict';

  // ---- payout account — where buyers send payment for marketplace orders ----
  // Manual-transfer model: there's no payment gateway here, so this is the
  // one account every buyer pays into. If this ever changes, update it here
  // only — index.html and status.html both read it through Amana.PAYOUT_ACCOUNT.
  var PAYOUT_ACCOUNT = {
    bank: 'OPay',
    accountNumber: '8060001731',
    accountName: 'Ibrahim Mohammad Mansur'
  };

  // Builds the "send payment here" box shown after checkout and on the
  // status page for unpaid orders. orderId is included as the transfer
  // reference so payments can be matched to orders on reconciliation —
  // it's not enforced by any bank, just asked for as a narration.
  function bankDetailsHTML(orderId) {
    var acct = PAYOUT_ACCOUNT;
    var refLine = orderId
      ? '<div class="bank-row"><span class="bank-label">Reference</span>' +
        '<span class="bank-value">' + orderId + '</span></div>'
      : '';
    return (
      '<div class="bank-details-box">' +
        '<p class="bank-details-title">Send payment to</p>' +
        '<div class="bank-row"><span class="bank-label">Bank</span><span class="bank-value">' + acct.bank + '</span></div>' +
        '<div class="bank-row"><span class="bank-label">Account number</span>' +
          '<span class="bank-value bank-value-mono" id="acctNum-' + (orderId || 'default') + '">' + acct.accountNumber + '</span>' +
          '<button type="button" class="bank-copy-btn" onclick="Amana.copyAccountNumber(this, \'' + acct.accountNumber + '\')">Copy</button>' +
        '</div>' +
        '<div class="bank-row"><span class="bank-label">Account name</span><span class="bank-value">' + acct.accountName + '</span></div>' +
        refLine +
        '<p class="bank-details-note">Include the reference above so we can match your payment to this order.</p>' +
      '</div>'
    );
  }

  // Shared copy-to-clipboard handler for the account-number "Copy" button.
  // Falls back silently if the Clipboard API isn't available (older
  // in-app browsers) — the number is still visible to copy by hand.
  function copyAccountNumber(btnEl, accountNumber) {
    var restoreLabel = btnEl.textContent;
    function showCopied() {
      btnEl.textContent = 'Copied';
      setTimeout(function () { btnEl.textContent = restoreLabel; }, 1500);
    }
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(accountNumber).then(showCopied).catch(function () {});
    }
  }

  // ---- category / condition tables — keep in sync with amana-backend/routes/listings.js ----
  // Ordered by validated survey demand (clothes/fashion > electronics > food),
  // not alphabetically or by launch convenience — see seller survey results.
  var CATEGORIES = [
    { value: 'fashion',         label: 'Fashion & Clothing' },
    { value: 'electronics',     label: 'Electronics' },
    { value: 'food',            label: 'Food & Snacks' },
    { value: 'home',            label: 'Home & Kitchen' },
    { value: 'beauty',          label: 'Beauty & Personal Care' },
    { value: 'baby_kids',       label: 'Baby & Kids' },
    { value: 'sports_outdoors', label: 'Sports & Outdoors' },
    { value: 'other',           label: 'Other' }
  ];

  var CATEGORY_LABELS = {
    electronics: 'Electronics',
    fashion: 'Fashion & Clothing',
    home: 'Home & Kitchen',
    beauty: 'Beauty & Personal Care',
    baby_kids: 'Baby & Kids',
    sports_outdoors: 'Sports & Outdoors',
    food: 'Food & Snacks',
    other: 'Other'
  };

  // Second-level categories, keyed by their parent category's value. Kept
  // deliberately shallow (one level, no further nesting) and only where
  // there's likely enough listing volume to make drilling down useful —
  // 'other' has none on purpose, since it's the catch-all bucket and a
  // subcategory list for "everything that didn't fit elsewhere" wouldn't
  // mean anything. This mirrors amana-backend/routes/listings.js
  // SUBCATEGORIES — same "typed twice, keep in sync" convention as
  // CATEGORIES/VALID_CATEGORIES above.
  var SUBCATEGORIES = {
    fashion: [
      { value: 'mens_clothing',     label: "Men's Clothing" },
      { value: 'womens_clothing',   label: "Women's Clothing" },
      { value: 'kids_clothing',     label: "Kids' Clothing" },
      { value: 'shoes',             label: 'Shoes' },
      { value: 'bags_accessories',  label: 'Bags & Accessories' },
      { value: 'jewelry_watches',   label: 'Jewelry & Watches' }
    ],
    electronics: [
      { value: 'mobile_phones',       label: 'Mobile Phones' },
      { value: 'phone_accessories',   label: 'Phone Accessories' },
      { value: 'laptops_computers',   label: 'Laptops & Computers' },
      { value: 'audio_headphones',    label: 'Audio & Headphones' },
      { value: 'tv_home_electronics', label: 'TVs & Home Electronics' },
      { value: 'cameras',             label: 'Cameras' },
      { value: 'gaming',              label: 'Gaming' }
    ],
    food: [
      { value: 'groceries',           label: 'Groceries' },
      { value: 'snacks_drinks',       label: 'Snacks & Drinks' },
      { value: 'spices_condiments',   label: 'Spices & Condiments' },
      { value: 'homemade_delicacies', label: 'Homemade & Local Delicacies' }
    ],
    home: [
      { value: 'kitchen_dining',       label: 'Kitchen & Dining' },
      { value: 'furniture',            label: 'Furniture' },
      { value: 'home_decor',           label: 'Home Decor' },
      { value: 'bedding',              label: 'Bedding' },
      { value: 'storage_organization', label: 'Storage & Organization' }
    ],
    beauty: [
      { value: 'skincare',             label: 'Skincare' },
      { value: 'makeup',               label: 'Makeup' },
      { value: 'hair_care',            label: 'Hair Care & Extensions' },
      { value: 'perfumes',             label: 'Perfumes' },
      { value: 'personal_care_tools',  label: 'Personal Care Tools' }
    ],
    baby_kids: [
      { value: 'baby_gear',            label: 'Baby Gear' },
      { value: 'toys_games',           label: 'Toys & Games' },
      { value: 'kids_clothing_shoes',  label: "Kids' Clothing & Shoes" },
      { value: 'feeding_nursing',      label: 'Feeding & Nursing' }
    ],
    sports_outdoors: [
      { value: 'fitness_exercise',  label: 'Fitness & Exercise' },
      { value: 'outdoor_camping',   label: 'Outdoor & Camping' },
      { value: 'sportswear',        label: 'Sportswear' },
      { value: 'bicycles',          label: 'Bicycles' }
    ]
    // 'other' intentionally has no entry — falsy lookups just mean "no
    // subcategories for this category", handled at every call site below.
  };

  // Flat value -> label lookup across every category's subcategories, for
  // contexts (like a listing card) that have a subcategory value on hand
  // but not necessarily which category it belongs to.
  var SUBCATEGORY_LABELS = {};
  Object.keys(SUBCATEGORIES).forEach(function(catValue){
    SUBCATEGORIES[catValue].forEach(function(sub){
      SUBCATEGORY_LABELS[sub.value] = sub.label;
    });
  });

  var CONDITION_LABELS = {
    new: 'New',
    like_new: 'Like new',
    good: 'Good',
    fair: 'Fair'
  };

  // keep in sync with amana-backend/routes/orders.js VALID_PAYOUT_STATUSES
  var PAYOUT_LABELS = {
    not_applicable: 'Not applicable',
    held: 'Held in escrow',
    released: 'Released to seller',
    refunded: 'Refunded'
  };

  // keep in sync with amana-backend/routes/listings.js VALID_DELIVERY_AREAS
  var DELIVERY_AREA_LABELS = {
    katsina_only: 'Katsina only',
    nationwide: 'Nationwide'
  };

  // keep in sync with amana-backend/lib/delivery.js DELIVERY_ZONES — fee/eta
  // here are for display only; the backend is what actually computes and
  // charges delivery_fee_ngn on an order, this just avoids re-deriving the
  // same numbers by hand in multiple places in index.html/admin.html.
  var DELIVERY_ZONES = {
    katsina_metro: { label: 'Katsina metro (same city)', feeNgn: 1000, etaLabel: 'Same day' },
    katsina_other_lga: { label: 'Other Katsina LGA', feeNgn: 2500, etaLabel: '1–2 days' }
  };

  function categoryLabel(c) { return CATEGORY_LABELS[c] || c; }
  function subcategoryLabel(s) { return s ? (SUBCATEGORY_LABELS[s] || s) : ''; }
  // Returns [] (not undefined) for categories with no subcategory list —
  // callers can always .map()/.length this without a null check.
  function subcategoriesFor(categoryValue) { return SUBCATEGORIES[categoryValue] || []; }
  function conditionLabel(c) { return CONDITION_LABELS[c] || c; }
  function payoutLabel(status) { return PAYOUT_LABELS[status] || status; }
  function deliveryAreaLabel(a) { return DELIVERY_AREA_LABELS[a] || a; }
  function deliveryZoneLabel(z) { return (DELIVERY_ZONES[z] || {}).label || z; }
  function deliveryZoneFeeNgn(z) { return (DELIVERY_ZONES[z] || {}).feeNgn || 0; }
  function deliveryZoneEtaLabel(z) { return (DELIVERY_ZONES[z] || {}).etaLabel || ''; }

  var KATSINA_LGAS = [
    'Katsina', 'Batagarawa', 'Batsari', 'Baure', 'Bindawa', 'Charanchi',
    'Dan Musa', 'Dandume', 'Danja', 'Daura', 'Dutsi', 'Dutsin-Ma',
    'Faskari', 'Funtua', 'Ingawa', 'Jibia', 'Kafur', 'Kaita', 'Kankara',
    'Kankia', 'Kurfi', 'Kusada', 'Mai\u2019Adua', 'Malumfashi',
    'Mani', 'Mashi', 'Matazu', 'Musawa', 'Rimi', 'Sabuwa', 'Safana',
    'Sandamu', 'Zango'
  ];
  function lgaToDeliveryZone(lga) {
    return (lga === 'Katsina') ? 'katsina_metro' : 'katsina_other_lga';
  }

  function formatStructuredAddress(addr) {
    if (!addr) return '';
    var parts = [];
    if (addr.street) parts.push(addr.street);
    if (addr.apt) parts.push(addr.apt);
    var line2 = [];
    if (addr.lga) line2.push(addr.lga + ' LGA');
    line2.push('Katsina State');
    parts.push(line2.join(', '));
    if (addr.landmark) parts.push('Landmark: ' + addr.landmark);
    return parts.join(' | ');
  }

  function parseStructuredAddress(str) {
    var out = { street: '', apt: '', lga: '', landmark: '' };
    if (!str) return out;
    var segments = String(str).split(' | ');
    var lgaSegIdx = -1, lga = '';
    segments.forEach(function(s, i){
      var m = s.match(/^(.*?) LGA, Katsina State$/);
      if (m) { lga = m[1].trim(); lgaSegIdx = i; }
    });
    var landmarkIdx = -1, landmark = '';
    segments.forEach(function(s, i){
      if (/^Landmark:/.test(s)) { landmark = s.replace(/^Landmark:\s*/, ''); landmarkIdx = i; }
    });
    var rest = segments.filter(function(s, i){ return i !== lgaSegIdx && i !== landmarkIdx; });
    if (lgaSegIdx === -1 && landmarkIdx === -1) {
      out.street = str;
      return out;
    }
    out.street = rest[0] || '';
    out.apt = rest[1] || '';
    out.lga = lga;
    out.landmark = landmark;
    return out;
  }

  // Short location tag for a marketplace card — "Katsina metro", "Other
  // Katsina LGA", or "Nationwide delivery" for listings not restricted to
  // Katsina. Distinct from deliveryZoneLabel/deliveryAreaLabel above:
  // those are used in longer delivery-fee explanations elsewhere, this is
  // the compact one-line version that fits next to a pin icon on a card.
  function listingLocationLabel(l) {
    if (!l) return '';
    if (l.delivery_area === 'nationwide') return 'Nationwide delivery';
    return deliveryZoneLabel(l.delivery_zone);
  }

  // ---- pricing — edit these by hand as the real numbers change; mirrors amana-backend/.env USD_TO_NGN / FEE_PERCENT ----
  var USD_TO_NGN = 1374;
  var FEE_PERCENT = 5;
  var RATE_UPDATED = '2026-07-18'; // date USD_TO_NGN was last checked — bump this whenever you update the rate
  // keep in sync with amana-backend/routes/listings.js MIN_LISTING_PRICE_NGN —
  // below this, the rider delivery fee alone would cost more than the item.
  var MIN_LISTING_PRICE_NGN = 1000;

  function calcPricing(priceUSD) {
    var price = Number(priceUSD) || 0;
    var fee = price * (FEE_PERCENT / 100);       // Amana's cut
    var totalNGN = (price + fee) * USD_TO_NGN;
    return {
      priceUSD: price,
      fee: fee,
      totalNGN: totalNGN
    };
  }

  // ---- formatting ----
  function formatNGN(n) {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Math.round(n));
  }

  function formatUSD(n) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  }

  // Expects the sqlite-style "YYYY-MM-DD HH:MM:SS" strings the backend
  // stores (space separator, no timezone — treated as UTC). Shows the
  // year, unlike status.html's own terser local fmtDate, which
  // intentionally drops the year for its compact tracker list.
  function fmtDate(sqliteDateStr) {
    if (!sqliteDateStr) return '';
    var d = new Date(String(sqliteDateStr).replace(' ', 'T') + 'Z');
    if (isNaN(d.getTime())) return sqliteDateStr;
    return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  // "Posted 2 hours ago" style — buyers scanning a feed of listings care
  // about recency more than the exact date, same as any marketplace app.
  // Falls back to fmtDate's absolute format once something is old enough
  // (7+ days) that "X days ago" stops being a useful signal.
  function timeAgo(sqliteDateStr) {
    if (!sqliteDateStr) return '';
    var d = new Date(String(sqliteDateStr).replace(' ', 'T') + 'Z');
    if (isNaN(d.getTime())) return '';
    var seconds = Math.floor((Date.now() - d.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago');
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    var days = Math.floor(hours / 24);
    if (days < 7) return days === 1 ? 'Yesterday' : days + ' days ago';
    return fmtDate(sqliteDateStr);
  }

  function formatRateDate() {
    var d = new Date(RATE_UPDATED + 'T00:00:00Z');
    if (isNaN(d.getTime())) return RATE_UPDATED;
    return d.toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  // ---- escrow status copy (buyer-facing, status.html order tracker) ----
  function escrowNote(order) {
    if (!order) return '';
    if (order.disputed_at && order.payout_status === 'held') {
      // dispute_reason is the buyer's own words from when they filed this
      // (see POST /orders/:id/dispute) — GET /orders/mine/:email returns
      // it via SELECT o.* since it's a plain column on orders, so it's
      // already here; just wasn't being shown back to them before.
      var reasonNote = order.dispute_reason
        ? ' You told us: "' + escapeForChip(order.dispute_reason) + '"'
        : '';
      return "You've flagged this order as not as described — Amana will review and get back to you before releasing payment." + reasonNote;
    }
    switch (order.payout_status) {
      case 'held':
        return 'Amana is holding this payment in escrow until you confirm the item has arrived.';
      case 'released':
        return 'Payment has been released to the seller.';
      case 'refunded':
        return 'This payment was refunded to you.';
      default:
        return '';
    }
  }

  // ---- seller trust chip (marketplace card) ----
  //
  // GET /listings (the public marketplace query) joins sellers + a reviews
  // rollup onto every row, so l.seller is present whenever there's a
  // display_name to show — see routes/listings.js formatListing. This is
  // deliberately tiny and defensive: older cached listing objects (or any
  // internal query that doesn't join sellers) simply won't have `seller`,
  // and this just renders nothing rather than throwing.
  //
  // Own escaping here (not index.html's escapeHtml) because this file has
  // no DOM access by design — see the file header note above.
  function escapeForChip(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sellerInitials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  // Color-codes the chip by seller standing so buyers can tell at a
  // glance, without reading numbers: green = top-rated (4.5+), indigo =
  // rated, ochre = no rating history yet.
  function sellerTier(seller) {
    if (seller.avg_rating && seller.avg_rating >= 4.5) return 'top';
    if (seller.avg_rating) return 'rated';
    return 'new';
  }

  function sellerChipHtml(seller) {
    if (!seller || !seller.display_name) return '';
    var name = escapeForChip(seller.display_name);
    var tier = sellerTier(seller);
    var ratingHtml = seller.avg_rating
      ? '<span class="rating' + (tier === 'top' ? ' tier-top' : '') + '">★' + seller.avg_rating.toFixed(1) + '</span>'
      : '<span class="new-badge" title="No sales history yet">New</span>';
    var verifiedHtml = seller.verified
      ? '<span class="verified" title="Verified seller">✓</span>'
      : '';
    return (
      '<div class="seller-chip">' +
        '<span class="avatar tier-' + tier + '" title="' +
          (tier === 'top' ? 'Top-rated seller' : tier === 'rated' ? 'Rated seller' : 'New seller') +
        '">' + sellerInitials(seller.display_name) + '</span>' +
        '<span class="name">' + name + '</span>' +
        ratingHtml +
        verifiedHtml +
      '</div>'
    );
  }

  // ---- one-OTP-per-session ----
  //
  // Every page (index.html, status.html) used to make the buyer/seller
  // verify by email OTP again for every single action — buying, saving an
  // item, posting a listing, checking order status — even seconds apart.
  // That was never a backend requirement; the backend already issues a
  // JWT good for SESSION_TTL_HOURS (30 days by default) on verify-otp.
  // The gap was purely that the frontend threw the token away instead of
  // reusing it.
  //
  // This stores one token per email address in localStorage, so:
  //  - the same browser verifying the same email twice in one sitting
  //    (e.g. buy something, then also save an item) never re-sends an OTP
  //  - it survives a page refresh / navigating between index.html and
  //    status.html, since both load this same script
  //  - a JWT is decoded client-side ONLY to read its own `exp` claim, so
  //    an about-to-expire token can be proactively treated as gone rather
  //    than failing a request first. This is not a trust decision — the
  //    backend still verifies the signature on every request; a forged
  //    or tampered token is simply rejected there as before.
  var SESSION_STORAGE_KEY = 'amana_sessions_v1';

  function readSessionStore() {
    try {
      var raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }

  function writeSessionStore(store) {
    try { window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(store)); }
    catch (e) { /* storage unavailable (private mode, quota) — sessions just won't persist */ }
  }

  // Reads the `exp` (seconds since epoch) claim out of a JWT without
  // verifying its signature — purely a client-side "is this worth trying"
  // check, never a security boundary. Returns null if unparseable, which
  // callers treat as "assume expired, ask for a fresh OTP."
  function jwtExpiry(token) {
    try {
      var payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch (e) { return null; }
  }

  function normalizeEmailKey(email) {
    return String(email || '').trim().toLowerCase();
  }

  // Returns a still-good token for this email, or null if there isn't one
  // (never verified, or it's expired / about to in the next 5 minutes —
  // that margin avoids a token dying mid-request on a slow connection).
  function getSessionToken(email) {
    var key = normalizeEmailKey(email);
    if (!key) return null;
    var store = readSessionStore();
    var entry = store[key];
    if (!entry || !entry.token) return null;
    var expiresAt = jwtExpiry(entry.token);
    if (expiresAt === null || expiresAt < Date.now() + 5 * 60 * 1000) {
      delete store[key];
      writeSessionStore(store);
      return null;
    }
    return entry.token;
  }

  // Called right after a successful /auth/verify-otp — remembers the
  // token so every later action for this email skips straight past the
  // OTP step for as long as the token stays valid.
  function saveSessionToken(email, token) {
    var key = normalizeEmailKey(email);
    if (!key || !token) return;
    var store = readSessionStore();
    store[key] = { token: token, savedAt: Date.now() };
    writeSessionStore(store);
  }

  // Called on a 401/403 from the backend (token rejected server-side —
  // expired, or signature no longer valid e.g. JWT_SECRET rotated) so the
  // next attempt for this email falls back to asking for a fresh OTP
  // instead of retrying a dead token forever.
  function clearSessionToken(email) {
    var key = normalizeEmailKey(email);
    if (!key) return;
    var store = readSessionStore();
    delete store[key];
    writeSessionStore(store);
  }

  // ---- remembering *which* email to look a session up for ----
  //
  // getSessionToken(email) above already handles "is this email still
  // logged in" — but every page still made the visitor type their email
  // in fresh, every visit, before that check could even run. This stores
  // the last email used for each role (buyer / seller are tracked
  // separately, since one person can be both) so a page can try silently
  // restoring the session on load instead of waiting for the visitor to
  // type it again.
  var LAST_EMAIL_STORAGE_KEY = 'amana_last_email_v1';

  function readLastEmailStore() {
    try {
      var raw = window.localStorage.getItem(LAST_EMAIL_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }

  function writeLastEmailStore(store) {
    try { window.localStorage.setItem(LAST_EMAIL_STORAGE_KEY, JSON.stringify(store)); }
    catch (e) { /* storage unavailable — just won't be remembered next visit */ }
  }

  // role is 'buyer' or 'seller'. Call this anywhere an email is already
  // being set on buyerSession/sellSession, right alongside it.
  function rememberLastEmail(role, email) {
    var key = normalizeEmailKey(email);
    if (!key) return;
    var store = readLastEmailStore();
    store[role] = key;
    writeLastEmailStore(store);
  }

  // Returns the last-used email for this role, or null if none saved yet.
  // Doesn't imply the session is still valid — pair with getSessionToken
  // to check that separately, since an email can be remembered long after
  // its token expired.
  function getLastEmail(role) {
    var store = readLastEmailStore();
    return store[role] || null;
  }

  // Called on explicit sign-out — forgets which email to silently
  // restore next visit. Pair with clearSessionToken(email) so the old
  // token itself is gone too; clearing only one of the two would either
  // leave a dead pointer (this store) or leave a live token nothing
  // points at anymore (the token store) — neither fully signs someone
  // out on a shared device.
  function clearLastEmail(role) {
    var store = readLastEmailStore();
    delete store[role];
    writeLastEmailStore(store);
  }

  // ---- web push helpers ----
  //
  // Shared by rider.html and status.html, both of which register the same
  // root-scoped amana-sw.js (see that file) and call these to turn the
  // "notify me" toggle on/off. Kept here rather than duplicated per-page
  // since the flow (fetch VAPID key -> register SW -> subscribe -> POST to
  // backend) is identical on both sides; only the subscribe endpoint and
  // request body differ, which callers pass in.
  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var rawData = global.atob(base64);
    var outputArray = new Uint8Array(rawData.length);
    for (var i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Registers amana-sw.js (idempotent — re-registering an already-active
  // worker is a no-op per the Service Worker spec). Returns null on any
  // unsupported/failed path so callers can degrade to "no push available"
  // instead of throwing.
  function registerPushWorker() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return Promise.resolve(null);
    return navigator.serviceWorker.register('amana-sw.js')
      .then(function (reg) { return reg; })
      .catch(function () { return null; });
  }

  // apiBase: backend origin. subscribeUrl: full endpoint to POST the
  // subscription to (push/subscribe/buyer or push/subscribe/rider).
  // extraBody: fields beyond `subscription` the backend route needs
  // (email, or orderId+phone). headers: optional extra headers (buyer
  // path sends an Authorization bearer token; rider path sends none, same
  // as every other rider self-report call). Resolves true on success,
  // false if push isn't available/denied/failed — never rejects, since
  // "couldn't turn push on" is a normal, silent-failure UI state.
  function enablePush(apiBase, subscribeUrl, extraBody, headers) {
    return registerPushWorker().then(function (reg) {
      if (!reg) return false;
      return fetch(apiBase + '/push/vapid-public-key')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data.publicKey) return false; // backend has no VAPID keys configured
          return reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(data.publicKey)
          }).then(function (subscription) {
            var body = Object.assign({}, extraBody, { subscription: subscription.toJSON() });
            return fetch(apiBase + subscribeUrl, {
              method: 'POST',
              headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}),
              body: JSON.stringify(body)
            }).then(function (r) { return r.ok; });
          });
        });
    }).catch(function () { return false; });
  }

  // Unsubscribes the current browser's push subscription, both from the
  // browser itself and from the backend's push_subscriptions table.
  function disablePush(apiBase) {
    return registerPushWorker().then(function (reg) {
      if (!reg) return false;
      return reg.pushManager.getSubscription().then(function (sub) {
        if (!sub) return true;
        var endpoint = sub.endpoint;
        return sub.unsubscribe().then(function () {
          return fetch(apiBase + '/push/unsubscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: endpoint })
          }).then(function () { return true; }).catch(function () { return true; });
        });
      });
    }).catch(function () { return false; });
  }

  // Whether this browser currently has an active push subscription — used
  // to initialize the toggle UI to the right on/off state on page load.
  function isPushSubscribed() {
    return registerPushWorker().then(function (reg) {
      if (!reg) return false;
      return reg.pushManager.getSubscription().then(function (sub) { return !!sub; });
    }).catch(function () { return false; });
  }

  var Amana = {
    CATEGORIES: CATEGORIES,
    SUBCATEGORIES: SUBCATEGORIES,
    PAYOUT_ACCOUNT: PAYOUT_ACCOUNT,
    bankDetailsHTML: bankDetailsHTML,
    copyAccountNumber: copyAccountNumber,
    FEE_PERCENT: FEE_PERCENT,
    USD_TO_NGN: USD_TO_NGN,
    MIN_LISTING_PRICE_NGN: MIN_LISTING_PRICE_NGN,
    RATE_UPDATED: RATE_UPDATED,
    calcPricing: calcPricing,
    categoryLabel: categoryLabel,
    subcategoryLabel: subcategoryLabel,
    subcategoriesFor: subcategoriesFor,
    conditionLabel: conditionLabel,
    deliveryAreaLabel: deliveryAreaLabel,
    deliveryZoneLabel: deliveryZoneLabel,
    KATSINA_LGAS: KATSINA_LGAS,
    lgaToDeliveryZone: lgaToDeliveryZone,
    formatStructuredAddress: formatStructuredAddress,
    parseStructuredAddress: parseStructuredAddress,
    deliveryZoneFeeNgn: deliveryZoneFeeNgn,
    deliveryZoneEtaLabel: deliveryZoneEtaLabel,
    listingLocationLabel: listingLocationLabel,
    DELIVERY_ZONES: DELIVERY_ZONES,
    payoutLabel: payoutLabel,
    escrowNote: escrowNote,
    sellerChipHtml: sellerChipHtml,
    formatNGN: formatNGN,
    formatUSD: formatUSD,
    fmtDate: fmtDate,
    timeAgo: timeAgo,
    formatRateDate: formatRateDate,
    getSessionToken: getSessionToken,
    saveSessionToken: saveSessionToken,
    clearSessionToken: clearSessionToken,
    rememberLastEmail: rememberLastEmail,
    getLastEmail: getLastEmail,
    clearLastEmail: clearLastEmail,
    enablePush: enablePush,
    disablePush: disablePush,
    isPushSubscribed: isPushSubscribed
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Amana;
  } else {
    global.Amana = Amana;
  }
})(typeof window !== 'undefined' ? window : this);
