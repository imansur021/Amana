/**
 * kasuwaramana-shared.js
 *
 * Pure business-logic module shared by index.html, status.html, and
 * admin.html — pricing math, formatting, and the category/condition/
 * payout label tables. No DOM access here on purpose: this is the part
 * of the frontend that's still useful once this becomes a proper
 * multi-page app with routing, so it stays plain and portable rather
 * than tied to any one page's markup.
 *
 * CATEGORY_LABELS / CONDITION_LABELS / PAYOUT_LABELS below mirror
 * kasuwaramana-backend/routes/listings.js (VALID_CATEGORIES, VALID_CONDITIONS)
 * and kasuwaramana-backend/routes/orders.js (VALID_PAYOUT_STATUSES). There's
 * no build step wiring frontend to backend, so these are typed twice
 * on purpose — if you add a category/condition/payout status on the
 * backend, update the matching table here too.
 *
 * Loaded as a plain <script src="kasuwaramana-shared.js"> global (window.KasuwarAmana)
 * today; also exports via module.exports so it drops into a bundler or
 * ES-module setup later with no rewrite.
 */
(function (global) {
  'use strict';

  // ---- payout account — where buyers send payment for marketplace orders ----
  // Manual-transfer model: there's no payment gateway here, so this is the
  // one account every buyer pays into. If this ever changes, update it here
  // only — index.html and status.html both read it through KasuwarAmana.PAYOUT_ACCOUNT.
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
          '<button type="button" class="bank-copy-btn" onclick="KasuwarAmana.copyAccountNumber(this, \'' + acct.accountNumber + '\')">Copy</button>' +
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

  // ---- category / condition tables — keep in sync with kasuwaramana-backend/routes/listings.js ----
  // Ordered by validated survey demand (clothes/fashion > electronics > food),
  // not alphabetically or by launch convenience — see seller survey results.
  var CATEGORIES = [
    { value: 'fashion', label: 'Fashion & Clothing', label_ha: 'Salon Zamani & Tufafi' },
    { value: 'electronics', label: 'Electronics', label_ha: 'Lantarki' },
    { value: 'vehicles', label: 'Vehicles & Parts', label_ha: 'Motoci & Sassa' },
    { value: 'food', label: 'Food & Snacks', label_ha: 'Abinci & Abincin Ciye-ciye' },
    { value: 'home', label: 'Home & Kitchen', label_ha: 'Gida & Kitchen' },
    { value: 'beauty', label: 'Beauty & Personal Care', label_ha: 'Kyakkyawa & Kulawar Kai' },
    { value: 'baby_kids', label: 'Baby & Kids', label_ha: 'Jarirai & Yara' },
    { value: 'sports_outdoors', label: 'Sports & Outdoors', label_ha: 'Wasanni & Waje' },
    { value: 'books_hobbies', label: 'Books, Music & Hobbies', label_ha: 'Littattafai, Kiɗa & Sha\'awa' },
    { value: 'services', label: 'Services', label_ha: 'Ayyuka' },
    { value: 'building_construction', label: 'Building & Construction', label_ha: 'Gina & Gine-gine' },
    { value: 'agriculture', label: 'Agriculture & Farming', label_ha: 'Noma' },
    { value: 'real_estate', label: 'Real Estate & Land', label_ha: 'Gidaje & Filaye' },
    { value: 'other', label: 'Other', label_ha: 'Sauran' }
  ];

  var CATEGORY_LABELS = {}; // populated below from CATEGORIES to avoid a second hand-typed copy
  var CATEGORY_LABELS_HA = {};
  CATEGORIES.forEach(function(cat){
    CATEGORY_LABELS[cat.value] = cat.label;
    CATEGORY_LABELS_HA[cat.value] = cat.label_ha;
  });

  var SUBCATEGORIES = {
    fashion: [
      { value: 'mens_clothing', label: 'Men\'s Clothing', label_ha: 'Tufafin Maza' },
      { value: 'womens_clothing', label: 'Women\'s Clothing', label_ha: 'Tufafin Mata' },
      { value: 'kids_clothing', label: 'Kids\' Clothing', label_ha: 'Tufafin Yara' },
      { value: 'shoes', label: 'Shoes', label_ha: 'Takalma' },
      { value: 'bags_accessories', label: 'Bags & Accessories', label_ha: 'Jakunkuna & Kayan Haɗi' },
      { value: 'jewelry_watches', label: 'Jewelry & Watches', label_ha: 'Alamun Kayan Ado & Agogo' }
    ],
    electronics: [
      { value: 'mobile_phones', label: 'Mobile Phones', label_ha: 'Wayoyin hannu' },
      { value: 'phone_accessories', label: 'Phone Accessories', label_ha: 'Kayan haɗi na Waya' },
      { value: 'laptops_computers', label: 'Laptops & Computers', label_ha: 'Kwamfutocin tafi-da-gidanka & Kwamfutoci' },
      { value: 'audio_headphones', label: 'Audio & Headphones', label_ha: 'Sauti & Belun kunne' },
      { value: 'tv_home_electronics', label: 'TVs & Home Electronics', label_ha: 'TV & Kayan Lantarki na Gida' },
      { value: 'cameras', label: 'Cameras', label_ha: 'Kyamara' },
      { value: 'gaming', label: 'Gaming', label_ha: 'Wasanni' },
      { value: 'power_solutions', label: 'Power & Solar (Generators, Inverters, Power Banks)', label_ha: 'Wutar Wuta & Hasken Rana (Jenareta, Inverters, Bankunan Wuta)' }
    ],
    food: [
      { value: 'groceries', label: 'Groceries', label_ha: 'Kayan Abinci' },
      { value: 'snacks_drinks', label: 'Snacks & Drinks', label_ha: 'Abinci & Abin Sha' },
      { value: 'spices_condiments', label: 'Spices & Condiments', label_ha: 'Kayan Kamshi & Kayan Ƙanshi' },
      { value: 'homemade_delicacies', label: 'Homemade & Local Delicacies', label_ha: 'Abincin Gida & Na Gida' },
      { value: 'foodstuff_produce', label: 'Foodstuff & Fresh Produce', label_ha: 'Abincin Abinci & Sabbin Kayayyaki' }
    ],
    home: [
      { value: 'kitchen_dining', label: 'Kitchen & Dining', label_ha: 'Dakin girki da Abincin Abinci' },
      { value: 'furniture', label: 'Furniture', label_ha: 'Kayan Daki' },
      { value: 'home_decor', label: 'Home Decor', label_ha: 'Kayan Ado na Gida' },
      { value: 'bedding', label: 'Bedding', label_ha: 'Kayan Gado' },
      { value: 'storage_organization', label: 'Storage & Organization', label_ha: 'Ajiya da Tsarin Gida' },
      { value: 'home_appliances', label: 'Home Appliances', label_ha: 'Kayan Aikin Gida' }
    ],
    vehicles: [
      { value: 'cars', label: 'Cars', label_ha: 'Motoci' },
      { value: 'motorcycles_tricycles', label: 'Motorcycles & Tricycles', label_ha: 'Babura & Kekuna Masu Sauƙi' },
      { value: 'auto_parts_accessories', label: 'Auto Parts & Accessories', label_ha: 'Sassan Mota & Kayan Haɗi' },
      { value: 'car_electronics', label: 'Car Electronics', label_ha: 'Lantarkin Mota' }
    ],
    books_hobbies: [
      { value: 'books_stationery', label: 'Books & Stationery', label_ha: 'Littattafai & Kayan Rubutu' },
      { value: 'musical_instruments', label: 'Musical Instruments', label_ha: 'Kiɗa Kayan Aiki' },
      { value: 'hobbies_crafts', label: 'Hobbies & Crafts', label_ha: 'Sha\'awa da Sana\'o\'i' }
    ],
    beauty: [
      { value: 'skincare', label: 'Skincare', label_ha: 'Kula da Fata' },
      { value: 'makeup', label: 'Makeup', label_ha: 'Kayan Kwalliya' },
      { value: 'hair_care', label: 'Hair Care & Extensions', label_ha: 'Kula da Gashi da Tsari' },
      { value: 'perfumes', label: 'Perfumes', label_ha: 'Kamshi' },
      { value: 'personal_care_tools', label: 'Personal Care Tools', label_ha: 'Kayan Kula da Kai' }
    ],
    baby_kids: [
      { value: 'baby_gear', label: 'Baby Gear', label_ha: 'Kayan Yara' },
      { value: 'toys_games', label: 'Toys & Games', label_ha: 'Abubuwa & Wasanni' },
      { value: 'kids_clothing_shoes', label: 'Kids\' Clothing & Shoes', label_ha: 'Tufafi & Takalma na Yara' },
      { value: 'feeding_nursing', label: 'Feeding & Nursing', label_ha: 'Ciyarwa & Jinya' }
    ],
    sports_outdoors: [
      { value: 'fitness_exercise', label: 'Fitness & Exercise', label_ha: 'Motsa Jiki & Motsa Jiki' },
      { value: 'outdoor_camping', label: 'Outdoor & Camping', label_ha: 'Waje & Zango' },
      { value: 'sportswear', label: 'Sportswear', label_ha: 'Kayan Wasanni' },
      { value: 'bicycles', label: 'Bicycles', label_ha: 'Kekuna' }
    ],
    services: [
      { value: 'tailoring_fashion_services', label: 'Tailoring & Fashion Services', label_ha: 'Ayyukan dinki da Salo' },
      { value: 'hair_beauty_services', label: 'Hair & Beauty Services', label_ha: 'Ayyukan Gashi da Kyau' },
      { value: 'phone_electronics_repair', label: 'Phone & Electronics Repair', label_ha: 'Gyaran Waya da Lantarki' },
      { value: 'home_repair_maintenance', label: 'Home Repair & Maintenance', label_ha: 'Gyaran Gida da Gyara' },
      { value: 'generator_appliance_repair', label: 'Generator & Appliance Repair', label_ha: 'Gyaran Janareta da Kayan Aiki' },
      { value: 'event_planning', label: 'Event Planning & Rentals', label_ha: 'Shirye-shiryen Taro da Hayar Taro' },
      { value: 'cleaning_services', label: 'Cleaning Services', label_ha: 'Ayyukan Tsaftacewa' },
      { value: 'tutoring_lessons', label: 'Tutoring & Lessons', label_ha: 'Koyarwa da Darussa' },
      { value: 'photography_videography', label: 'Photography & Videography', label_ha: 'Daukar Hoto da Bidiyo' }
    ],
    building_construction: [
      { value: 'cement_tiles', label: 'Cement & Tiles', label_ha: 'Siminti & Tayal' },
      { value: 'plumbing_supplies', label: 'Plumbing Supplies', label_ha: 'Kayan Aikin Famfo' },
      { value: 'electrical_fittings', label: 'Electrical Fittings', label_ha: 'Kayan Wutar Lantarki' },
      { value: 'paint_finishing', label: 'Paint & Finishing', label_ha: 'Fenti & Kammalawa' },
      { value: 'roofing_materials', label: 'Roofing Materials', label_ha: 'Kayan Rufi' },
      { value: 'doors_windows', label: 'Doors & Windows', label_ha: 'Kofofi & Tagogi' }
    ],
    agriculture: [
      { value: 'livestock_poultry', label: 'Livestock & Poultry', label_ha: 'Dabbobi & Kaji' },
      { value: 'farm_produce', label: 'Farm Produce (Bulk)', label_ha: 'Kayan Gona (Girman)' },
      { value: 'farm_equipment', label: 'Farm Equipment & Tools', label_ha: 'Kayan Aikin Gona da Kayan Aiki' },
      { value: 'seeds_fertilizer', label: 'Seeds & Fertilizer', label_ha: 'Iri da Taki' }
    ],
    real_estate: [
      { value: 'land_plots', label: 'Land & Plots', label_ha: 'Filaye' },
      { value: 'houses_apartments', label: 'Houses & Apartments', label_ha: 'Gidaje' },
      { value: 'shops_office_space', label: 'Shops & Office Space', label_ha: 'Shaguna da Wurin Ofis' },
      { value: 'short_let_rentals', label: 'Short-let & Rentals', label_ha: 'Hayar Gajere da Hayar' }
    ]
    // 'other' intentionally has no entry — falsy lookups just mean "no
    // subcategories for this category", handled at every call site below.
  };

  // Flat value -> label lookup across every category's subcategories, for
  // contexts (like a listing card) that have a subcategory value on hand
  // but not necessarily which category it belongs to.
  var SUBCATEGORY_LABELS = {};
  var SUBCATEGORY_LABELS_HA = {};
  Object.keys(SUBCATEGORIES).forEach(function(catValue){
    SUBCATEGORIES[catValue].forEach(function(sub){
      SUBCATEGORY_LABELS[sub.value] = sub.label;
      SUBCATEGORY_LABELS_HA[sub.value] = sub.label_ha;
    });
  });

  // ---- item detail schema — guides the seller form's "Item details" +
  // variant-axis section per category/subcategory, without changing what's
  // actually stored: `attributes` stays a free-form [{label,value}] list and
  // `variants` stays a single photo-carrying axis (backend field name is
  // still "color" on the wire). This only changes what the seller form
  // *suggests* — variantLabel renames the "Colors" section for categories
  // where the meaningful photo-carrying axis isn't color (e.g. "Flavor" for
  // food, "Size/Capacity" for storage), and suggestedAttributes pre-seeds
  // the details list with the fields a buyer in that subcategory would
  // actually ask about, instead of a blank label/value row. Sellers can
  // still edit the value, remove a suggested row, or add their own —
  // nothing here is enforced server-side (see kasuwaramana-backend/routes/listings.js,
  // which keeps `attributes` fully optional/free-form on purpose).
  //
  // Keyed by subcategory value for the specific cases; ITEM_DETAIL_DEFAULTS
  // below covers the category-level fallback (used when a subcategory has
  // no entry here, or the seller hasn't picked a subcategory yet).
  // Shared checklist for phone_accessories' compatible-models picker (case,
  // screen protector, etc. sellers tick every model a given color/design
  // fits — a single case design is very commonly sold as "fits iPhone 13/
  // 14/15", not one-model-per-listing). Newest-first within each family so
  // the checkbox list matches what a seller scans for first.
  var COMPATIBLE_PHONE_MODELS = [
    'iPhone 17 Pro Max', 'iPhone 17 Pro', 'iPhone 17', 'iPhone Air',
    'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
    'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
    'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
    'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini',
    'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini',
    'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11',
    'iPhone SE',
    'Samsung Galaxy S24 Ultra', 'Samsung Galaxy S24', 'Samsung Galaxy S23',
    'Samsung Galaxy A54', 'Samsung Galaxy A14'
  ];

  var ITEM_DETAIL_SCHEMA = {
    // fashion — variant axis is genuinely Color for all of these (garments/
    // shoes/accessories really do come in color options with their own photos)
    mens_clothing:    { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. M, UK 8, 42' }, { label: 'Material', placeholder: 'e.g. Cotton, Ankara' } ] },
    womens_clothing:  { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. M, UK 10, 40' }, { label: 'Material', placeholder: 'e.g. Cotton, Lace' } ] },
    kids_clothing:    { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. 2-3 years, 4-5 years' }, { label: 'Material', placeholder: 'e.g. Cotton' } ] },
    shoes:            { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. UK 9, EU 43' }, { label: 'Material', placeholder: 'e.g. Leather, Canvas' } ] },
    bags_accessories: { variantLabel: 'Color', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Leather, Ankara' } ] },
    jewelry_watches:  { variantLabel: 'Color', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Gold plated, Stainless steel' } ] },

    // electronics — Color fits devices/accessories with a real color choice.
    // audio_headphones, cameras and gaming still fit Color (these genuinely
    // ship in different colorways); Storage/RAM/Processor is the extra
    // spec buyers actually compare on, separate from the variant axis.
    mobile_phones:       { variantLabel: 'Color', suggestedAttributes: [ { label: 'Storage', placeholder: 'e.g. 128GB' }, { label: 'RAM', placeholder: 'e.g. 6GB' }, { label: 'Battery health', placeholder: 'e.g. 92%' } ] },
    // phone_accessories (cases, screen protectors, chargers-with-a-fit, etc.)
    // get a second per-color axis: which phone models that color/design fits.
    // hasCompatibleModels + compatibleModelOptions drive the seller form's
    // model-picker checkboxes (see renderSellVariants in app.html) and the
    // buyer detail page's model pills — every other category ignores both
    // fields since itemDetailSchemaFor() only reads variantLabel/suggestedAttributes
    // for them.
    phone_accessories:   { variantLabel: 'Color', suggestedAttributes: [], hasCompatibleModels: true, compatibleModelOptions: COMPATIBLE_PHONE_MODELS },
    laptops_computers:   { variantLabel: 'Color', suggestedAttributes: [ { label: 'Storage', placeholder: 'e.g. 256GB SSD' }, { label: 'RAM', placeholder: 'e.g. 8GB' }, { label: 'Processor', placeholder: 'e.g. Intel Core i5' } ] },
    audio_headphones:    { variantLabel: 'Color', suggestedAttributes: [ { label: 'Type', placeholder: 'e.g. Over-ear, Earbuds' }, { label: 'Connectivity', placeholder: 'e.g. Bluetooth, Wired' } ] },
    tv_home_electronics: { variantLabel: 'Screen Size', suggestedAttributes: [ { label: 'Type', placeholder: 'e.g. Smart TV, LED, Fridge' }, { label: 'Power', placeholder: 'e.g. 220V, Solar-compatible' } ] },
    cameras:             { variantLabel: 'Color', suggestedAttributes: [ { label: 'Type', placeholder: 'e.g. DSLR, Mirrorless' }, { label: 'Lens included', placeholder: 'e.g. 18-55mm kit lens' } ] },
    gaming:               { variantLabel: 'Color', suggestedAttributes: [ { label: 'Platform', placeholder: 'e.g. PS5, Xbox Series X' }, { label: 'Storage', placeholder: 'e.g. 1TB' } ] },

    // food — variant axis is flavor for anything actually flavored; weight/
    // pack-size for staples sold by quantity, not taste.
    groceries:           { variantLabel: 'Size/Quantity', suggestedAttributes: [ { label: 'Weight/Quantity', placeholder: 'e.g. 5kg bag' }, { label: 'Brand', placeholder: 'e.g. Golden Penny' } ] },
    snacks_drinks:       { variantLabel: 'Flavor', suggestedAttributes: [ { label: 'Pack size', placeholder: 'e.g. Pack of 6' } ] },
    spices_condiments:   { variantLabel: 'Flavor', suggestedAttributes: [ { label: 'Weight', placeholder: 'e.g. 500g' } ] },
    homemade_delicacies: { variantLabel: 'Flavor', suggestedAttributes: [ { label: 'Serves', placeholder: 'e.g. 2-3 people' }, { label: 'Allergens', placeholder: 'e.g. Contains nuts' } ] },

    // home — furniture/kitchen/decor genuinely vary by color/finish, but
    // bedding is really Size (bedsheet sizes) and storage bins are
    // Size/Capacity, not a color choice.
    kitchen_dining:       { variantLabel: 'Color', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Stainless steel' }, { label: 'Set size', placeholder: 'e.g. Set of 6' } ] },
    furniture:            { variantLabel: 'Color', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Solid wood' }, { label: 'Dimensions', placeholder: 'e.g. 180cm x 90cm' } ] },
    home_decor:           { variantLabel: 'Color', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Ceramic' } ] },
    bedding:              { variantLabel: 'Size', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Cotton, Silk' }, { label: 'Thread count', placeholder: 'e.g. 200 TC' } ] },
    storage_organization: { variantLabel: 'Size/Capacity', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Plastic' }, { label: 'Dimensions', placeholder: 'e.g. 40cm x 30cm x 25cm' } ] },
    home_appliances:      { variantLabel: 'Color', suggestedAttributes: [ { label: 'Power', placeholder: 'e.g. 220V, Solar-compatible' }, { label: 'Capacity', placeholder: 'e.g. 7kg, 200L' } ] },

    // vehicles & parts — a car/bike's meaningful "variant axis" is really
    // trim/spec, not color, so this just uses Color loosely for whichever
    // paint options a seller has photos of; auto parts genuinely do vary
    // by fitment more than color, hence Compatible-with as an attribute
    // rather than a dedicated picker (unlike phone_accessories, the fitment
    // space here is far too open-ended for a fixed checklist).
    cars:                   { variantLabel: 'Color', suggestedAttributes: [ { label: 'Year', placeholder: 'e.g. 2015' }, { label: 'Mileage', placeholder: 'e.g. 85,000 km' }, { label: 'Transmission', placeholder: 'e.g. Automatic, Manual' }, { label: 'Fuel type', placeholder: 'e.g. Petrol, Diesel' } ] },
    motorcycles_tricycles:  { variantLabel: 'Color', suggestedAttributes: [ { label: 'Year', placeholder: 'e.g. 2019' }, { label: 'Engine size', placeholder: 'e.g. 150cc' }, { label: 'Mileage', placeholder: 'e.g. 12,000 km' } ] },
    auto_parts_accessories: { variantLabel: 'Type', variantPlaceholder: 'e.g. Brake pads, Headlight, Seat cover', suggestedAttributes: [ { label: 'Compatible with', placeholder: 'e.g. Toyota Corolla 2010-2015' } ] },
    car_electronics:        { variantLabel: 'Type', variantPlaceholder: 'e.g. Dash cam, Car stereo, Reverse camera', suggestedAttributes: [ { label: 'Compatible with', placeholder: 'e.g. Universal, Toyota Camry' } ] },

    // books, music & hobbies
    books_stationery:    { variantLabel: 'Type', variantPlaceholder: 'e.g. Novel, Textbook, Notebook', suggestedAttributes: [ { label: 'Author/Brand', placeholder: 'e.g. Chinua Achebe' } ] },
    musical_instruments: { variantLabel: 'Color', suggestedAttributes: [ { label: 'Type', placeholder: 'e.g. Acoustic guitar, Keyboard, Drum set' } ] },
    hobbies_crafts:      { variantLabel: 'Type', variantPlaceholder: 'e.g. Puzzle, Painting kit, Board game', suggestedAttributes: [ { label: 'Skill level', placeholder: 'e.g. Beginner, Advanced' } ] },

    // beauty — each subcategory gets the axis its buyers actually shop by:
    // Formula for skincare (which active ingredient), Shade for makeup
    // (which color goes on skin), Type for hair care (relaxer vs natural
    // product line), Scent for perfumes, Type for tools (which tool).
    skincare:             { variantLabel: 'Formula', suggestedAttributes: [ { label: 'Skin type', placeholder: 'e.g. Oily, Dry, All skin types' }, { label: 'Size', placeholder: 'e.g. 50ml' } ] },
    makeup:               { variantLabel: 'Shade', suggestedAttributes: [ { label: 'Skin type', placeholder: 'e.g. Oily, Dry, All skin types' } ] },
    hair_care:            { variantLabel: 'Type', variantPlaceholder: 'e.g. Human hair, Synthetic, Wig, Weave-on', suggestedAttributes: [ { label: 'Hair type', placeholder: 'e.g. Natural, Relaxed, Braids' }, { label: 'Length', placeholder: 'e.g. 18 inch' } ] },
    perfumes:             { variantLabel: 'Scent', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. 100ml' } ] },
    personal_care_tools:  { variantLabel: 'Type', variantPlaceholder: 'e.g. Hair dryer, Trimmer, Manicure set', suggestedAttributes: [ { label: 'Power source', placeholder: 'e.g. Rechargeable, Manual' } ] },

    // baby & kids — Color is right for gear/clothes; toys are better shopped
    // by age range/type than color, and feeding gear varies mainly by
    // capacity, not color.
    baby_gear:           { variantLabel: 'Color', suggestedAttributes: [ { label: 'Age range', placeholder: 'e.g. 0-6 months' } ] },
    toys_games:          { variantLabel: 'Type', variantPlaceholder: 'e.g. Puzzle, Board game, Action figure', suggestedAttributes: [ { label: 'Age range', placeholder: 'e.g. 3+ years' }, { label: 'Players', placeholder: 'e.g. 2-4 players' } ] },
    kids_clothing_shoes: { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. 2-3 years, UK 10' } ] },
    feeding_nursing:     { variantLabel: 'Capacity', variantPlaceholder: 'e.g. 125ml, 250ml, 330ml', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. BPA-free plastic, Glass' } ] },

    // sports & outdoors — fitness/outdoor gear is mostly Type (which piece
    // of equipment) or Capacity, not a color choice; sportswear/bicycles
    // keep Color and Size/Frame size since those genuinely vary that way.
    fitness_exercise: { variantLabel: 'Type', variantPlaceholder: 'e.g. Dumbbell, Yoga mat, Resistance band', suggestedAttributes: [ { label: 'Weight/Resistance', placeholder: 'e.g. 5kg, Medium resistance' } ] },
    outdoor_camping:  { variantLabel: 'Capacity', variantPlaceholder: 'e.g. 2-person tent, 40L backpack, 20L cooler', suggestedAttributes: [ { label: 'Type', placeholder: 'e.g. Tent, Backpack, Cooler' } ] },
    sportswear:       { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. M, L, XL' } ] },
    bicycles:         { variantLabel: 'Color', suggestedAttributes: [ { label: 'Frame size', placeholder: 'e.g. 26 inch' } ] }
  };

  // Category-level fallback, used when no subcategory is picked yet, or the
  // picked subcategory has no specific entry above.
  var ITEM_DETAIL_DEFAULTS = {
    fashion:         { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. M, UK 8' } ] },
    electronics:     { variantLabel: 'Color', suggestedAttributes: [ { label: 'Storage', placeholder: 'e.g. 128GB' } ] },
    vehicles:        { variantLabel: 'Color', suggestedAttributes: [ { label: 'Year', placeholder: 'e.g. 2018' } ] },
    food:            { variantLabel: 'Flavor', suggestedAttributes: [ { label: 'Serves', placeholder: 'e.g. 2-3 people' } ] },
    home:            { variantLabel: 'Color', suggestedAttributes: [ { label: 'Material', placeholder: 'e.g. Wood, Plastic' } ] },
    beauty:          { variantLabel: 'Shade', suggestedAttributes: [ { label: 'Skin type', placeholder: 'e.g. All skin types' } ] },
    baby_kids:       { variantLabel: 'Color', suggestedAttributes: [ { label: 'Age range', placeholder: 'e.g. 0-6 months' } ] },
    sports_outdoors: { variantLabel: 'Color', suggestedAttributes: [ { label: 'Size', placeholder: 'e.g. M, L, XL' } ] },
    books_hobbies:   { variantLabel: 'Type', suggestedAttributes: [] },
    other:           { variantLabel: 'Color', suggestedAttributes: [] }
  };

  var ITEM_DETAIL_GENERIC = { variantLabel: 'Color', suggestedAttributes: [] };

  // Example placeholder text for the variant-axis input itself (not an
  // attribute), keyed by variantLabel so it matches whatever axis is in
  // play — "e.g. Red, Black, Navy blue" doesn't make sense once the axis
  // is Flavor or Size/Capacity. Falls back to the Color examples for any
  // label not listed here.
  var VARIANT_LABEL_PLACEHOLDERS = {
    Color:            'e.g. Red, Black, Navy blue',
    Flavor:           'e.g. Vanilla, Chocolate, Strawberry',
    Shade:            'e.g. Fair, Medium, Deep',
    Scent:            'e.g. Citrus, Vanilla, Ocean breeze',
    Variant:          'e.g. Original, Sensitive, Aloe vera',
    Formula:          'e.g. Vitamin C, Retinol, Niacinamide',
    Type:             'e.g. Natural, Relaxed, Braids',
    Size:             'e.g. Single, Queen, King',
    Capacity:         'e.g. 250ml, 500ml, 1 Litre',
    'Screen Size':    'e.g. 32 inch, 43 inch, 55 inch',
    'Size/Capacity':  'e.g. Small (20L), Large (50L)',
    'Size/Quantity':  'e.g. 5kg bag, 10kg bag, 50cl bottle'
  };
  // schema is optional — pass the object from itemDetailSchemaFor() when
  // available so a subcategory's own variantPlaceholder (e.g. hair_care's
  // "Human hair, Synthetic, Wig" vs personal_care_tools' "Hair dryer,
  // Trimmer" — both use variantLabel 'Type' but mean very different things)
  // wins over the generic per-label guess. Falls back to the label-only
  // map for callers that don't have a schema on hand.
  function variantPlaceholderFor(variantLabel, schema) {
    if (schema && schema.variantPlaceholder) return schema.variantPlaceholder;
    return VARIANT_LABEL_PLACEHOLDERS[variantLabel] || VARIANT_LABEL_PLACEHOLDERS.Color;
  }

  // Looks up subcategory first, falls back to category, falls back to a
  // generic "Color, no suggestions" shape — always returns a usable object
  // so callers never need a null check.
  function itemDetailSchemaFor(category, subcategory) {
    if (subcategory && ITEM_DETAIL_SCHEMA[subcategory]) return ITEM_DETAIL_SCHEMA[subcategory];
    if (category && ITEM_DETAIL_DEFAULTS[category]) return ITEM_DETAIL_DEFAULTS[category];
    return ITEM_DETAIL_GENERIC;
  }

  var CONDITION_LABELS = {
    new: 'New',
    like_new: 'Like new',
    good: 'Good',
    fair: 'Fair'
  };

  // keep in sync with kasuwaramana-backend/routes/orders.js VALID_PAYOUT_STATUSES
  var PAYOUT_LABELS = {
    not_applicable: 'Not applicable',
    held: 'Held in escrow',
    processing: 'Sending to your bank…',
    released: 'Released to seller',
    payout_failed: 'Transfer failed',
    refunded: 'Refunded'
  };

  // keep in sync with kasuwaramana-backend/routes/listings.js VALID_DELIVERY_AREAS
  var DELIVERY_AREA_LABELS = {
    katsina_only: 'Katsina only',
    nationwide: 'Nationwide'
  };

  // keep in sync with kasuwaramana-backend/lib/delivery.js DELIVERY_ZONES — fee/eta
  // here are for display only; the backend is what actually computes and
  // charges delivery_fee_ngn on an order, this just avoids re-deriving the
  // same numbers by hand in multiple places in index.html/admin.html.
  var DELIVERY_ZONES = {
    katsina_metro: { label: 'Katsina metro (same city)', feeNgn: 1000, etaLabel: 'Same day' },
    katsina_other_lga: { label: 'Other Katsina LGA', feeNgn: 2000, etaLabel: '1–2 days' }
  };

  function categoryLabel(c) { return CATEGORY_LABELS[c] || c; }
  function subcategoryLabel(s) { return s ? (SUBCATEGORY_LABELS[s] || s) : ''; }
  // Language-aware variants — fall back to the English label whenever a
  // Hausa one is missing/blank, same fallback rule i18n.js uses elsewhere.
  function categoryLabelForLang(c, lang) {
    if (lang === 'ha' && CATEGORY_LABELS_HA[c]) return CATEGORY_LABELS_HA[c];
    return categoryLabel(c);
  }
  function subcategoryLabelForLang(s, lang) {
    if (!s) return '';
    if (lang === 'ha' && SUBCATEGORY_LABELS_HA[s]) return SUBCATEGORY_LABELS_HA[s];
    return subcategoryLabel(s);
  }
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

  // ---- pricing — edit these by hand as the real numbers change; mirrors kasuwaramana-backend/.env USD_TO_NGN / FEE_PERCENT ----
  var USD_TO_NGN = 1374;
  var FEE_PERCENT = 5;
  var RATE_UPDATED = '2026-07-18'; // date USD_TO_NGN was last checked — bump this whenever you update the rate
  // keep in sync with kasuwaramana-backend/routes/listings.js MIN_LISTING_PRICE_NGN —
  // below this, the rider delivery fee alone would cost more than the item.
  var MIN_LISTING_PRICE_NGN = 1000;

  function calcPricing(priceUSD) {
    var price = Number(priceUSD) || 0;
    var fee = price * (FEE_PERCENT / 100);       // KasuwarAmana's cut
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
      return "You've flagged this order as not as described — KasuwarAmana will review and get back to you before releasing payment." + reasonNote;
    }
    switch (order.payout_status) {
      case 'held':
        return 'This order shows funds held. Open order support for the current dispute window or contact support if you have concerns.';
      case 'released':
        return 'Payment has been released to the seller.';
      case 'refunded':
        return 'A refund is recorded for this order. Contact support if you need confirmation of the actual transfer.';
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
      : '<span class="new-badge" title="No public seller rating yet">Unrated</span>';
    var verifiedHtml = seller.verified
      ? '<span class="verified" title="Approved seller with identity checked by marketplace staff">✓</span>'
      : '';
    return (
      '<div class="seller-chip">' +
        '<span class="avatar tier-' + tier + '" title="' +
          (tier === 'top' ? 'Top-rated seller' : tier === 'rated' ? 'Rated seller' : 'Unrated seller') +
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
  var SESSION_STORAGE_KEY = 'kasuwaramana_sessions_v1';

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
      // Do not discard the refresh credential when the access token expires.
      // Keep the pair so an async caller can exchange it; no stale access JWT
      // is ever returned to a synchronous caller.
      if (!entry.refreshToken) {
        delete store[key];
        writeSessionStore(store);
      }
      return null;
    }
    return entry.token;
  }

  function saveSessionToken(email, token, refreshToken) {
    var key = normalizeEmailKey(email);
    if (!key || !token) return;
    var store = readSessionStore();
    var existing = store[key] || {};
    // A new login must never accidentally inherit an older session's refresh
    // token. Re-saving the very same access token can preserve its pair.
    store[key] = { token: token, savedAt: Date.now(), refreshToken: refreshToken || (existing.token === token ? existing.refreshToken : undefined) };
    writeSessionStore(store);
  }

  var refreshInFlight = Object.create(null);

  function getValidSessionToken(email, apiBase) {
    var key = normalizeEmailKey(email);
    if (!key) return Promise.resolve(null);
    var existingToken = getSessionToken(key);
    if (existingToken) return Promise.resolve(existingToken);
    if (refreshInFlight[key]) return refreshInFlight[key];

    function refreshOnce() {
      // Re-read after acquiring a cross-tab lock: another tab may have
      // already exchanged the credential while this tab was waiting.
      var cached = getSessionToken(key);
      if (cached) return Promise.resolve(cached);
      var entry = readSessionStore()[key];
      var refreshToken = entry && entry.refreshToken;
      if (!refreshToken) return Promise.resolve(null);

      return fetch((apiBase || '') + '/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: refreshToken })
      }).then(function(res) {
        if (!res.ok) {
          // A failed/network-throttled refresh is not evidence that the
          // session was revoked. Preserve it for a later retry.
          if (res.status === 400 || res.status === 401 || res.status === 403) {
            var latest = readSessionStore();
            if (latest[key] && latest[key].refreshToken === refreshToken) {
              delete latest[key];
              writeSessionStore(latest);
            }
          }
          return null;
        }
        return res.json();
      }).then(function(data) {
        if (!data || !data.ok || !data.token || !data.refreshToken) {
          return getSessionToken(key);
        }
        // Do not resurrect a signed-out browser or overwrite a newer login.
        var latest = readSessionStore()[key];
        if (!latest || latest.refreshToken !== refreshToken) return getSessionToken(key);
        saveSessionToken(key, data.token, data.refreshToken);
        return data.token;
      }).catch(function() { return getSessionToken(key); });
    }

    var run = (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request)
      ? navigator.locks.request('kasuwaramana-refresh:' + key, refreshOnce)
      : refreshOnce();
    refreshInFlight[key] = Promise.resolve(run).catch(function() { return null; }).finally(function() {
      delete refreshInFlight[key];
    });
    return refreshInFlight[key];
  }

  // Clear local credentials on a definitive authorization failure.
  function clearSessionToken(email) {
    var key = normalizeEmailKey(email);
    if (!key) return;
    var store = readSessionStore();
    delete store[key];
    writeSessionStore(store);
  }

  // Explicit sign-out also asks the server to revoke the entire device
  // session. Clear local state immediately so in-flight refresh can't restore
  // it. The boolean return allows the UI to warn about an offline logout.
  function logoutSession(email, apiBase, accessToken) {
    var key = normalizeEmailKey(email);
    if (!key) return Promise.resolve(true);
    var entry = readSessionStore()[key] || {};
    clearSessionToken(key);
    var access = entry.token || accessToken;
    if (!entry.refreshToken && !access) return Promise.resolve(true);
    var headers = { 'Content-Type': 'application/json' };
    if (access) headers.Authorization = 'Bearer ' + access;
    return fetch((apiBase || '') + '/auth/logout', {
      method: 'POST', headers: headers,
      body: JSON.stringify({ refreshToken: entry.refreshToken || '' }),
      keepalive: true
    }).then(function(res) { return res.ok || res.status === 401; }).catch(function() { return false; });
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
  var LAST_EMAIL_STORAGE_KEY = 'kasuwaramana_last_email_v1';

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
  // root-scoped kasuwaramana-sw.js (see that file) and call these to turn the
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

  // Registers kasuwaramana-sw.js (idempotent — re-registering an already-active
  // worker is a no-op per the Service Worker spec). Returns null on any
  // unsupported/failed path so callers can degrade to "no push available"
  // instead of throwing.
  function registerPushWorker() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return Promise.resolve(null);
    return navigator.serviceWorker.register('kasuwaramana-sw.js')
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

  // ---- shared order/rider status vocabulary ----
  // Single source of truth for how an order's lifecycle is described,
  // so the buyer's tracking page (status.html), the seller's dashboard
  // (app.html) and the rider's own screen (rider.html) always say the
  // same thing about the same order — a rider tapping "Picked up item"
  // should read as the exact same event everywhere it shows up, not a
  // friendly sentence to the buyer and a raw db value ("picked_up") to
  // the seller. Previously these were typed out separately per page and
  // drifted; now every page pulls from here.
  var ORDER_STAGES = [
    { key: 'pending',  label: 'Placed',   mono: '1' },
    { key: 'ordered',  label: 'Ordered',  mono: '2' },
    { key: 'shipped',  label: 'Shipped',  mono: '3' },
    { key: 'arrived',  label: 'Arrived',  mono: '4' }
  ];

  // Short badge-style label — used anywhere space is tight (seller order
  // card, compact status lines).
  var RIDER_STATUS_LABELS = {
    picked_up: 'Rider has picked up the item',
    en_route:  'Rider is on the way',
    delivered: 'Rider marked this as delivered'
  };

  // Longer title/description pair — used in the buyer's expandable
  // timeline, but the same copy underlies the short labels above so the
  // story a buyer, seller, and rider each see about a single rider ping
  // never contradicts itself.
  var RIDER_STATUS_TIMELINE_LABELS = {
    picked_up: { title: 'Rider picked up the item', desc: 'Your rider has collected the item from the seller and is preparing to head your way.' },
    en_route:  { title: 'Rider is on the way', desc: 'Your order is out for delivery. Keep your phone nearby in case the rider needs to reach you.' },
    delivered: { title: 'Rider marked as delivered', desc: 'The rider has marked this as delivered. Confirm arrival once you\'ve checked the item to release payment.' }
  };

  function riderStatusLabel(riderStatus) {
    return RIDER_STATUS_LABELS[riderStatus] || (riderStatus ? riderStatus.replace(/_/g, ' ') : '');
  }

  // Plain-English label for the order's own status field — same fix as
  // riderStatusLabel above, but for 'pending'/'ordered'/'shipped'/
  // 'arrived'/'cancelled' showing up unlabeled (e.g. "order pending") on
  // the seller dashboard while the buyer's tracker calls the exact same
  // stage "Placed". Built from ORDER_STAGES so the two can't drift.
  var ORDER_STATUS_LABELS = (function () {
    var map = { cancelled: 'Cancelled' };
    ORDER_STAGES.forEach(function (s) { map[s.key] = s.label; });
    return map;
  })();

  function orderStatusLabel(status) {
    return ORDER_STATUS_LABELS[status] || status;
  }

  // Compact horizontal stage strip (Placed → Ordered → Shipped →
  // Arrived) — a smaller sibling of status.html's stamp tracker, for
  // surfaces like the rider screen that want an at-a-glance "where is
  // this order overall" without the full stamp styling. Deliberately
  // namespaced (ostrip-*) rather than reusing status.html's .stamp
  // classes, since app.html/index.html already have an unrelated
  // .stamp/.tracker-wrap pair for their own "how it works" landing
  // section — reusing those names would silently pick up the wrong CSS.
  function orderStageStripHTML(status) {
    if (status === 'cancelled') {
      return '<div class="ostrip-wrap ostrip-cancelled">' +
        '<div class="ostrip">' +
        ORDER_STAGES.map(function (s) { return '<div class="ostrip-item"><span class="ostrip-dot"></span><span class="ostrip-label">' + s.label + '</span></div>'; }).join('') +
        '</div><div class="ostrip-note">Cancelled</div></div>';
    }
    var currentIdx = ORDER_STAGES.findIndex(function (s) { return s.key === status; });
    return '<div class="ostrip-wrap"><div class="ostrip">' +
      ORDER_STAGES.map(function (s, i) {
        var cls = 'ostrip-item' + (i < currentIdx ? ' done' : (i === currentIdx ? ' current' : ''));
        return '<div class="' + cls + '"><span class="ostrip-dot"></span><span class="ostrip-label">' + s.label + '</span></div>';
      }).join('') +
      '</div></div>';
  }

  // Recorded fulfillment milestones. The order row has a current status and
  // selected timestamps, not a full carrier event history. Never reconstruct
  // missing scans, infer how long a stage lasted, or equate delivery with cash release.
  function timelineHTML(order, fmtFn, audience, waLinkFn) {
    function esc(v) {
      return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
        return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
      });
    }
    function parsed(v) {
      if(typeof v !== 'string') return null;
      var text = v.trim().replace(' ', 'T');
      if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?$/.test(text)) return null;
      if(!/(?:Z|[+-]\d{2}:\d{2})$/.test(text)) text += 'Z';
      var ms = Date.parse(text);
      return Number.isFinite(ms) ? ms : null;
    }
    function timeLabel(ms) {
      if(ms === null) return 'Time not recorded';
      return new Intl.DateTimeFormat('en-NG', {
        timeZone:'Africa/Lagos', day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false
      }).format(ms) + ' WAT';
    }
    var status = String(order.status || '');
    var paid = order.payment_status === 'paid';
    var automatic = order.auto_confirmed === 1 || order.auto_confirmed === true;
    var current = {
      pending: paid ? 'Payment marked paid; awaiting processing' : 'Order placed; payment not confirmed',
      ordered: 'Processing recorded',
      shipped: 'Shipment recorded',
      arrived: 'Arrival recorded',
      cancelled: 'Order cancelled'
    };
    var currentDetail = {
      pending: paid ? 'Order processing status has not advanced yet.' : 'Check your payment status. Do not pay again solely because an update is missing.',
      ordered:'The order is marked processing. No exact preparation or collection time is promised.',
      shipped:'The order is marked shipped. A current rider report, if one exists, is shown below.',
      arrived: automatic ? 'Arrival was marked automatically by the system.' : 'The order is marked arrived. Receipt confirmation and payout are separate records.',
      cancelled:'Cancellation alone does not confirm a refund. Prior recorded milestones may still appear below.'
    };
    if(status === 'ordered' && order.delivery_zone && order.seller_handoff_confirmed_at && !order.rider_status) currentDetail.ordered = 'Seller handoff is recorded; waiting for a rider pickup report.';
    if(status === 'shipped' && order.delivery_zone && order.rider_status === 'delivered' && !order.buyer_arrival_confirmed_at) currentDetail.shipped = 'Rider reports delivery; buyer receipt confirmation has not been recorded. Confirm only after checking the item.';
    if(status === 'shipped' && order.delivery_zone && order.buyer_arrival_confirmed_at && order.rider_status !== 'delivered') currentDetail.shipped = 'Buyer receipt confirmation is recorded; rider delivery has not been recorded.';
    var events = [];
    function add(title,detail,timestamp) { events.push({title:title,detail:detail,ms:parsed(timestamp)}); }

    if(order.created_at || order.id) add('Order placed','The order record was created.',order.created_at);
    if(order.seller_handoff_confirmed_at) add('Seller handoff reported','Seller-side handoff confirmation is recorded.',order.seller_handoff_confirmed_at);
    if(order.shipped_at || status === 'shipped') add('Shipment recorded','The marketplace records a shipment stage; no carrier scan is implied.',order.shipped_at);
    var rider = {
      picked_up:['Rider reported pickup','Latest rider update reports the item was collected.'],
      en_route:['Rider reports being on the way','Latest rider update reports travel toward delivery. No exact arrival time is known.'],
      delivered:['Rider marked delivered','Latest rider update reports delivery; this is separate from buyer receipt confirmation.']
    };
    if(Object.prototype.hasOwnProperty.call(rider,order.rider_status)) {
      var r = rider[order.rider_status];
      add(r[0],r[1],order.rider_status_updated_at);
    }
    if(order.rider_issue_reported_at) add('Rider reported a delivery issue','A delivery issue is on record. Contact support if it remains unresolved.',order.rider_issue_reported_at);
    if(order.buyer_arrival_confirmed_at) add('Buyer receipt confirmation recorded','The buyer submitted a receipt confirmation.',order.buyer_arrival_confirmed_at);
    if(status === 'arrived') add('Order marked arrived',automatic ? 'The system marked arrival automatically.' : 'The marketplace records arrival; the source of this change is not inferred.',order.arrived_at);
    if(!paid && order.claimed_paid_at) add('Payment claim recorded','A payment claim is recorded, but payment is not marked paid.',order.claimed_paid_at);
    if(order.disputed_at) add('Order issue submitted','Issue recorded. No decision or refund receipt is implied.',order.disputed_at);
    events.sort(function(a,b){return (b.ms === null ? -Infinity : b.ms) - (a.ms === null ? -Infinity : a.ms);});

    function row(title,detail,ms,cls,showTime) {
      return '<li class="timeline-item'+(cls?' '+cls:'')+'"><div class="timeline-head"><span class="timeline-title">'+esc(title)+'</span>'+
        (showTime?'<span class="timeline-time">'+esc(timeLabel(ms))+'</span>':'')+'</div><div class="timeline-desc">'+esc(detail)+'</div></li>';
    }
    var payment = paid ? 'Payment marked paid' : order.payment_status === 'unpaid' ? 'Payment not confirmed' : 'Payment status not reported';
    var payout = {
      held:['Seller payout held','Amana records the payout as held; seller payment is not released.'],
      processing:['Seller payout processing','The payout is marked processing; transfer receipt is not confirmed.'],
      released:['Seller payout marked released','Amana records payout release; this is not an independent bank receipt.'],
      payout_failed:['Seller payout requires review','A payout problem is recorded. Contact support if unresolved.'],
      refunded:['Refund status recorded','A refund bookkeeping status is recorded; it does not verify a returned amount or bank receipt.']
    };
    var html = '<ul class="timeline" aria-label="Recorded order tracking" id="timeline-'+esc(order.id)+'">'+
      row(Object.prototype.hasOwnProperty.call(current,status)?current[status]:'Order status not reported',
        Object.prototype.hasOwnProperty.call(currentDetail,status)?currentDetail[status]:'Refresh your order or contact support.',null,status==='cancelled'?'cancelled-note-item current':'current',false)+
      row(payment,'Current payment record; an exact confirmation time is not supplied here.',null,'',false);
    if(order.order_type==='marketplace' && Object.prototype.hasOwnProperty.call(payout,order.payout_status)) {
      var p = payout[order.payout_status];
      html += row(p[0],p[1],parsed(order.payout_released_at),'',order.payout_status==='released');
    }
    if(order.order_type!=='marketplace' && typeof order.tracking_number==='string' && order.tracking_number.trim()) {
      html += row('Tracking reference on record',order.tracking_number.trim(),null,'',false);
    }
    html += events.map(function(e){return row(e.title,e.detail,e.ms,'done',true);}).join('');
    return html+'</ul>';
  }

  // Short, imperative labels — this is the rider's own vocabulary for
  // these three states (what they tap, and what a compact pill badge on
  // their own delivery list says). Deliberately terser and more direct
  // than RIDER_STATUS_LABELS above, which is the narrative version shown
  // to buyers/sellers ("Rider has picked up the item") — a rider talking
  // to themselves on their own screen doesn't need the full sentence,
  // but every rider.html surface should still agree with every other
  // rider.html surface, hence pulling both off the same array here
  // rather than typing "Picked up item" in two different places.
  var RIDER_STEPS = [
    { key: 'picked_up', label: 'Picked up item' },
    { key: 'en_route',  label: 'On the way' },
    { key: 'delivered', label: 'Delivered' }
  ];

  var KasuwarAmana = {
    CATEGORIES: CATEGORIES,
    ORDER_STAGES: ORDER_STAGES,
    ORDER_STATUS_LABELS: ORDER_STATUS_LABELS,
    orderStatusLabel: orderStatusLabel,
    orderStageStripHTML: orderStageStripHTML,
    timelineHTML: timelineHTML,
    RIDER_STATUS_LABELS: RIDER_STATUS_LABELS,
    RIDER_STATUS_TIMELINE_LABELS: RIDER_STATUS_TIMELINE_LABELS,
    RIDER_STEPS: RIDER_STEPS,
    riderStatusLabel: riderStatusLabel,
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
    categoryLabelForLang: categoryLabelForLang,
    subcategoryLabelForLang: subcategoryLabelForLang,
    subcategoriesFor: subcategoriesFor,
    itemDetailSchemaFor: itemDetailSchemaFor,
    COMPATIBLE_PHONE_MODELS: COMPATIBLE_PHONE_MODELS,
    variantPlaceholderFor: variantPlaceholderFor,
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
    getValidSessionToken: getValidSessionToken,
    saveSessionToken: saveSessionToken,
    clearSessionToken: clearSessionToken,
    logoutSession: logoutSession,
    rememberLastEmail: rememberLastEmail,
    getLastEmail: getLastEmail,
    clearLastEmail: clearLastEmail,
    enablePush: enablePush,
    disablePush: disablePush,
    isPushSubscribed: isPushSubscribed
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KasuwarAmana;
  } else {
    global.KasuwarAmana = KasuwarAmana;
  }
})(typeof window !== 'undefined' ? window : this);
