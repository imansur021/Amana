/**
 * Kasuwar Amana — Animation Helpers
 * Wires animation-enhancements.css classes onto the app's real DOM.
 * Every function here targets markup that already exists in
 * app.html / index.html / admin.html — no invented components.
 * Safe to include even where a given element type isn't on the
 * page (each function checks for its target before acting).
 */
(function(global){
  'use strict';

  /* ---------------------------------------------------------
     Card entrance — observes .market-card / .my-listing-card
     as they're added to the DOM (both are rendered via
     innerHTML replacement, so a MutationObserver is used
     instead of a one-time querySelectorAll at load).
     --------------------------------------------------------- */
  function initCardEntranceObserver(root){
    root = root || document.body;
    if(!('IntersectionObserver' in global)) return;
    // When animations are disabled, adding anim-in would leave content at opacity:0.
    if(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches)return;

    var seen = new WeakSet();
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(!entry.isIntersecting) return;
        var el = entry.target;
        if(seen.has(el)) return;
        seen.add(el);
        el.classList.add('anim-in');
        io.unobserve(el);
      });
    }, { threshold: 0.1 });

    function observeNewCards(container){
      var cards = container.querySelectorAll('.market-card:not(.anim-in), .my-listing-card:not(.anim-in), .strip-card:not(.anim-in)');
      cards.forEach(function(card, i){
        card.style.animationDelay = Math.min(i * 40, 400) + 'ms';
        io.observe(card);
      });
    }

    observeNewCards(root);

    var mo = new MutationObserver(function(mutations){
      mutations.forEach(function(m){
        m.addedNodes.forEach(function(node){
          if(node.nodeType !== 1) return;
          if(node.matches && (node.matches('.market-card') || node.matches('.my-listing-card'))){
            observeNewCards(node.parentElement || root);
          } else if(node.querySelectorAll){
            observeNewCards(node);
          }
        });
      });
    });
    mo.observe(root, { childList:true, subtree:true });
  }

  /* ---------------------------------------------------------
     Wishlist heart pop — call after toggling .save-heart /
     .gallery-heart's `.saved` class in toggleWishlist().
     --------------------------------------------------------- */
  function animateWishlistHeart(btnEl){
    if(!btnEl) return;
    btnEl.classList.remove('heart-pop');
    void btnEl.offsetWidth;
    btnEl.classList.add('heart-pop');
    setTimeout(function(){ btnEl.classList.remove('heart-pop'); }, 500);
  }

  /* ---------------------------------------------------------
     Variant swatch ripple + selection bounce — call from
     selectVariantColor()'s onclick handler with the clicked
     button and the originating pointer event.
     --------------------------------------------------------- */
  function animateVariantSwatch(btnEl, evt){
    if(!btnEl) return;
    if(evt){
      var rect = btnEl.getBoundingClientRect();
      var x = ((evt.clientX != null ? evt.clientX : rect.left + rect.width / 2) - rect.left);
      var y = ((evt.clientY != null ? evt.clientY : rect.top + rect.height / 2) - rect.top);
      var ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.setProperty('--x', x + 'px');
      ripple.style.setProperty('--y', y + 'px');
      btnEl.appendChild(ripple);
      setTimeout(function(){ ripple.remove(); }, 520);
    }
    btnEl.classList.remove('variant-selected-pulse');
    void btnEl.offsetWidth;
    btnEl.classList.add('variant-selected-pulse');
    setTimeout(function(){ btnEl.classList.remove('variant-selected-pulse'); }, 400);
  }

  /* ---------------------------------------------------------
     Button loading spinner — wrap an async click handler:
       setButtonLoading(btn, true);
       await doThing();
       setButtonLoading(btn, false);
     --------------------------------------------------------- */
  function setButtonLoading(btnEl, isLoading){
    if(!btnEl) return;
    if(isLoading){
      if(btnEl.dataset.animOrigDisabled === undefined){
        btnEl.dataset.animOrigDisabled = btnEl.disabled ? '1' : '0';
      }
      btnEl.classList.add('btn-is-loading');
      btnEl.disabled = true;
    } else {
      btnEl.classList.remove('btn-is-loading');
      btnEl.disabled = btnEl.dataset.animOrigDisabled === '1';
      delete btnEl.dataset.animOrigDisabled;
    }
  }

  /* ---------------------------------------------------------
     Form field shake + red-border flash on validation error.
     Reuses the `shake` keyframe already defined in app.html.
     --------------------------------------------------------- */
  function shakeField(fieldEl){
    if(!fieldEl) return;
    fieldEl.classList.remove('field-shake', 'field-error-flash');
    void fieldEl.offsetWidth;
    fieldEl.classList.add('field-shake', 'field-error-flash');
    setTimeout(function(){
      fieldEl.classList.remove('field-shake', 'field-error-flash');
    }, 900);
  }

  /* Modal entrance is handled entirely by CSS keyed off
     .overlay.open — every modal in the app opens through that
     one class, so no JS hook is needed here. */

  /* ---------------------------------------------------------
     Wire-up: auto-attach ripple/pulse to variant swatches and
     heart-pop to save/gallery hearts via event delegation, so
     existing onclick="selectVariantColor(...)" / "toggleWishlist(...)"
     handlers don't need to be rewritten by hand at every call site —
     this listens alongside them rather than replacing them.
     --------------------------------------------------------- */
  function initDelegatedAnimations(){
    document.addEventListener('click', function(evt){
      var swatch = evt.target.closest && evt.target.closest('.variant-swatch-btn');
      if(swatch){
        animateVariantSwatch(swatch, evt);
        return;
      }
      var heart = evt.target.closest && evt.target.closest('.save-heart, .gallery-heart');
      if(heart){
        // Pop after the click handler has had a chance to toggle
        // .saved, so the animation reflects the new state.
        setTimeout(function(){ animateWishlistHeart(heart); }, 0);
      }
    }, true);
  }

  function init(){
    initCardEntranceObserver(document.body);
    initDelegatedAnimations();
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.animateWishlistHeart = animateWishlistHeart;
  global.animateVariantSwatch = animateVariantSwatch;
  global.setButtonLoading = setButtonLoading;
  global.shakeField = shakeField;
  global.initCardEntranceObserver = initCardEntranceObserver;

})(window);
