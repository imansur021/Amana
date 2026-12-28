/**
 * Mobile UX Enhancements for KasuwarAmana
 * Toast notifications, haptic feedback, pull-to-refresh, badge animations, and empty states
 * Created: 2026-07-30
 */

// ========== TOAST NOTIFICATION SYSTEM ==========

class ToastManager {
  constructor() {
    this.toasts = [];
    this.container = null;
    this.init();
  }

  init() {
    if (this.container) return;

    this.container = document.createElement('div');
    this.container.id = 'toast-container';
    this.container.setAttribute('role', 'region');
    this.container.setAttribute('aria-label', 'Notifications');
    this.container.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.container);
  }

  show(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');

    const icon = this.getIcon(type);
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <span class="toast-message">${this.escapeHtml(message)}</span>
    `;

    this.container.appendChild(toast);
    this.toasts.push(toast);

    // Trigger entrance animation
    requestAnimationFrame(() => {
      toast.classList.add('toast-enter');
    });

    // Auto-dismiss
    if (duration > 0) {
      setTimeout(() => this.dismiss(toast), duration);
    }

    return toast;
  }

  dismiss(toast) {
    toast.classList.remove('toast-enter');
    toast.classList.add('toast-exit');

    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
      const index = this.toasts.indexOf(toast);
      if (index > -1) {
        this.toasts.splice(index, 1);
      }
    }, 300);
  }

  getIcon(type) {
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };
    return icons[type] || icons.info;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  success(message, duration) {
    return this.show(message, 'success', duration);
  }

  error(message, duration) {
    return this.show(message, 'error', duration);
  }

  warning(message, duration) {
    return this.show(message, 'warning', duration);
  }

  info(message, duration) {
    return this.show(message, 'info', duration);
  }
}

// Global toast instance
window.toast = new ToastManager();

// ========== HAPTIC FEEDBACK ==========

class HapticFeedback {
  constructor() {
    this.supported = 'vibrate' in navigator;
  }

  light() {
    if (this.supported) {
      navigator.vibrate(10);
    }
  }

  medium() {
    if (this.supported) {
      navigator.vibrate(20);
    }
  }

  heavy() {
    if (this.supported) {
      navigator.vibrate(40);
    }
  }

  success() {
    if (this.supported) {
      navigator.vibrate([10, 50, 10]);
    }
  }

  error() {
    if (this.supported) {
      navigator.vibrate([20, 100, 20, 100, 20]);
    }
  }
}

window.haptic = new HapticFeedback();

// ========== BADGE ANIMATIONS ==========

function animateCartBadge() {
  const badges = document.querySelectorAll('.cart-badge-count, .nav-cart-badge');
  badges.forEach(badge => {
    badge.classList.remove('badge-bounce');
    void badge.offsetWidth; // Force reflow
    badge.classList.add('badge-bounce');

    setTimeout(() => {
      badge.classList.remove('badge-bounce');
    }, 600);
  });
}

// ========== PULL TO REFRESH ==========

class PullToRefresh {
  constructor(options = {}) {
    this.options = {
      threshold: 80,
      onRefresh: options.onRefresh || (() => Promise.resolve()),
      container: options.container || document.body,
      ...options
    };

    this.startY = 0;
    this.currentY = 0;
    this.pulling = false;
    this.refreshing = false;
    this.indicator = null;

    this.init();
  }

  init() {
    // Create refresh indicator
    this.indicator = document.createElement('div');
    this.indicator.className = 'ptr-indicator';
    this.indicator.innerHTML = `
      <div class="ptr-spinner"></div>
      <div class="ptr-text">Pull to refresh</div>
    `;
    this.options.container.insertBefore(this.indicator, this.options.container.firstChild);

    // Bind events
    this.options.container.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: true });
    this.options.container.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: false });
    this.options.container.addEventListener('touchend', this.onTouchEnd.bind(this), { passive: true });
  }

  onTouchStart(e) {
    if (window.scrollY === 0 && !this.refreshing) {
      this.startY = e.touches[0].clientY;
      this.pulling = true;
    }
  }

  onTouchMove(e) {
    if (!this.pulling || this.refreshing) return;

    this.currentY = e.touches[0].clientY;
    const distance = this.currentY - this.startY;

    if (distance > 0 && window.scrollY === 0) {
      e.preventDefault();

      const pullDistance = Math.min(distance * 0.5, this.options.threshold * 1.5);
      this.indicator.style.transform = `translateY(${pullDistance}px)`;
      this.indicator.style.opacity = Math.min(pullDistance / this.options.threshold, 1);

      if (pullDistance >= this.options.threshold) {
        this.indicator.classList.add('ptr-ready');
        this.indicator.querySelector('.ptr-text').textContent = 'Release to refresh';
      } else {
        this.indicator.classList.remove('ptr-ready');
        this.indicator.querySelector('.ptr-text').textContent = 'Pull to refresh';
      }
    }
  }

  async onTouchEnd() {
    if (!this.pulling || this.refreshing) return;

    const distance = (this.currentY - this.startY) * 0.5;

    if (distance >= this.options.threshold) {
      await this.refresh();
    } else {
      this.reset();
    }

    this.pulling = false;
    this.startY = 0;
    this.currentY = 0;
  }

  async refresh() {
    this.refreshing = true;
    this.indicator.classList.add('ptr-refreshing');
    this.indicator.querySelector('.ptr-text').textContent = 'Refreshing...';
    this.indicator.style.transform = `translateY(${this.options.threshold}px)`;

    try {
      await this.options.onRefresh();
      window.haptic?.success();
      window.toast?.success('Updated');
    } catch (error) {
      window.haptic?.error();
      window.toast?.error('Failed to refresh');
    } finally {
      this.reset();
    }
  }

  reset() {
    this.refreshing = false;
    this.indicator.classList.remove('ptr-ready', 'ptr-refreshing');
    this.indicator.style.transform = '';
    this.indicator.style.opacity = '0';
    this.indicator.querySelector('.ptr-text').textContent = 'Pull to refresh';
  }

  destroy() {
    if (this.indicator && this.indicator.parentNode) {
      this.indicator.parentNode.removeChild(this.indicator);
    }
  }
}

// ========== EMPTY STATES ==========

const EmptyStates = {
  cart: () => `
    <div class="empty-state">
      <div class="empty-state-icon">🛒</div>
      <h3 class="empty-state-title">Your cart is empty</h3>
      <p class="empty-state-text">Browse sellers and add items to get started</p>
      <button class="btn btn-ochre" onclick="showMarket()">Browse marketplace</button>
    </div>
  `,

  search: (query) => `
    <div class="empty-state">
      <div class="empty-state-icon">🔍</div>
      <h3 class="empty-state-title">No results found</h3>
      <p class="empty-state-text">We couldn't find anything matching "${query}"</p>
      <button class="btn btn-ghost" onclick="clearSearch()">Clear search</button>
    </div>
  `,

  orders: () => `
    <div class="empty-state">
      <div class="empty-state-icon">📦</div>
      <h3 class="empty-state-title">No orders yet</h3>
      <p class="empty-state-text">Your orders will appear here once you make a purchase</p>
      <button class="btn btn-ochre" onclick="showMarket()">Start shopping</button>
    </div>
  `,

  seller: () => `
    <div class="empty-state">
      <div class="empty-state-icon">🏪</div>
      <h3 class="empty-state-title">Seller not found</h3>
      <p class="empty-state-text">This seller may no longer be active</p>
      <button class="btn btn-ghost" onclick="showMarket()">Browse other sellers</button>
    </div>
  `,

  network: () => `
    <div class="empty-state">
      <div class="empty-state-icon">📡</div>
      <h3 class="empty-state-title">Connection problem</h3>
      <p class="empty-state-text">Please check your internet connection and try again</p>
      <button class="btn btn-ochre" onclick="window.location.reload()">Retry</button>
    </div>
  `
};

// ========== UTILITY FUNCTIONS ==========

// Enhanced cart add with feedback
function addToCartWithFeedback(itemName) {
  window.haptic?.light();
  animateCartBadge();
  window.toast?.success(`${itemName} added to cart`);
}

// Enhanced bottom nav click handler
function enhancedBottomNavClick(button) {
  window.haptic?.light();

  document.querySelectorAll('.bottom-nav-item').forEach(btn => {
    btn.classList.remove('active');
  });
  button.classList.add('active');
}

// Initialize pull-to-refresh on market view
function initPullToRefresh(refreshCallback) {
  if (window.innerWidth <= 780) {
    return new PullToRefresh({
      container: document.querySelector('.market-wrap') || document.body,
      onRefresh: refreshCallback
    });
  }
  return null;
}

// Show empty state helper
function showEmptyState(container, type, ...args) {
  if (typeof container === 'string') {
    container = document.querySelector(container);
  }

  if (container && EmptyStates[type]) {
    container.innerHTML = EmptyStates[type](...args);
  }
}

// ========== INITIALIZE ON DOM READY ==========

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMobileUX);
} else {
  initMobileUX();
}

function initMobileUX() {
  // Add haptic feedback to bottom nav items
  document.querySelectorAll('.bottom-nav-item').forEach(item => {
    item.addEventListener('click', function(e) {
      enhancedBottomNavClick(this);
    });
  });

  // Add haptic feedback to buttons
  document.querySelectorAll('.btn, .tab-btn, .category-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      window.haptic?.light();
    });
  });

  // Enhanced cart quantity changes
  document.addEventListener('click', (e) => {
    if (e.target.matches('.qty-stepper button')) {
      window.haptic?.light();
      setTimeout(() => {
        animateCartBadge();
      }, 50);
    }
  });

  console.log('✓ KasuwarAmana mobile UX enhancements loaded');
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    ToastManager,
    HapticFeedback,
    PullToRefresh,
    EmptyStates,
    animateCartBadge,
    addToCartWithFeedback,
    enhancedBottomNavClick,
    initPullToRefresh,
    showEmptyState
  };
}
