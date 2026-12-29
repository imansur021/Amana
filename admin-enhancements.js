// Admin UI Enhancements — dashboard welcome, enhanced stat cards, quick
// actions, toasts, badges, alerts, progress bars, skeletons, filter chips,
// and a Ctrl+K global search. Pure functions returning HTML strings (same
// pattern as admin.html's own statCard/escapeHtml helpers) plus a few
// DOM-attaching helpers (toasts, search modal) that manage their own
// containers. Loaded after admin.html's inline <script> so it can reuse
// window.escapeHtml/fmtNaira/fmtDate/api if present, but every function
// here degrades gracefully (falls back to its own formatting) if those
// aren't defined, since this file is also usable standalone.

(function (global) {
  'use strict';

  function esc(str) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(str);
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  // ---- Utilities --------------------------------------------------

  function formatNumber(num) {
    return Number(num || 0).toLocaleString('en-NG');
  }

  function formatCurrency(amount) {
    if (typeof global.fmtNaira === 'function') return global.fmtNaira(amount);
    return '₦' + Number(amount || 0).toLocaleString('en-NG', { maximumFractionDigits: 0 });
  }

  // Percentage change from previous -> current. Returns null (not 0) when
  // previous is 0 and current is 0 too, since "0% change" and "no prior
  // data to compare against" are different states callers may want to
  // render differently (see renderEnhancedStatCard's trend badge).
  function calculateChange(current, previous) {
    current = Number(current || 0);
    previous = Number(previous || 0);
    if (previous === 0) return current === 0 ? null : 100;
    return ((current - previous) / previous) * 100;
  }

  // ---- Dashboard welcome -------------------------------------------

  function renderDashboardWelcome(name) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const dateStr = new Date().toLocaleString(undefined, {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
    return `
      <div class="admin-welcome">
        <h2>${greeting}, ${esc(name || 'Admin')}</h2>
        <div class="admin-welcome-sub">Here's what's happening with your marketplace today.</div>
        <div class="admin-welcome-date">${esc(dateStr)}</div>
      </div>
    `;
  }

  // ---- Enhanced stat card -------------------------------------------

  function renderEnhancedStatCard(label, value, icon, subValue, trend) {
    let trendHtml = '';
    if (trend !== undefined && trend !== null) {
      const cls = trend > 0 ? 'up' : trend < 0 ? 'down' : 'flat';
      const arrow = trend > 0 ? '↑' : trend < 0 ? '↓' : '→';
      trendHtml = `<span class="admin-stat-trend ${cls}">${arrow} ${Math.abs(trend).toFixed(0)}%</span>`;
    }
    return `
      <div class="admin-stat-card">
        <div class="admin-stat-top">
          <span class="admin-stat-icon">${icon || ''}</span>
          ${trendHtml}
        </div>
        <div class="admin-stat-label">${esc(label)}</div>
        <div class="admin-stat-value">${value}</div>
        ${subValue ? `<div class="admin-stat-sub">${esc(subValue)}</div>` : ''}
      </div>
    `;
  }

  // ---- Quick actions --------------------------------------------------

  // actions: [{ icon, label, onClick }]. Returns an HTML string; caller
  // attaches it to the DOM then wires up click handlers by data-index,
  // since inline HTML strings can't hold live function references.
  function renderQuickActions(actions) {
    const items = (actions || []).map((a, i) => `
      <button type="button" class="admin-quick-action" data-quick-action="${i}">
        <span class="icon">${a.icon || '•'}</span>
        <span>${esc(a.label)}</span>
      </button>
    `).join('');
    return `<div class="admin-quick-actions">${items}</div>`;
  }

  // Convenience: render into a container and wire click handlers in one call.
  function mountQuickActions(container, actions) {
    if (!container) return;
    container.innerHTML = renderQuickActions(actions);
    container.querySelectorAll('[data-quick-action]').forEach(btn => {
      const idx = Number(btn.getAttribute('data-quick-action'));
      btn.onclick = () => {
        const action = (actions || [])[idx];
        if (action && typeof action.onClick === 'function') action.onClick();
      };
    });
  }

  // ---- Status badge -----------------------------------------------

  function renderStatusBadge(status) {
    const s = String(status || '').toLowerCase();
    return `<span class="admin-badge ${esc(s)}"><span class="dot"></span>${esc(s.replace(/_/g, ' '))}</span>`;
  }

  // ---- Admin alert -------------------------------------------------

  const ALERT_ICONS = { info: 'ℹ️', warning: '⚠️', success: '✅', error: '❌' };

  function renderAdminAlert(type, title, message) {
    const icon = ALERT_ICONS[type] || ALERT_ICONS.info;
    return `
      <div class="admin-alert ${esc(type)}">
        <span class="admin-alert-icon">${icon}</span>
        <div>
          <div class="admin-alert-title">${esc(title)}</div>
          <div class="admin-alert-message">${esc(message)}</div>
        </div>
      </div>
    `;
  }

  // ---- Toast notifications -------------------------------------------

  function getToastStack() {
    let stack = document.querySelector('.admin-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'admin-toast-stack';
      document.body.appendChild(stack);
    }
    return stack;
  }

  function showAdminToast(message, type, duration) {
    type = type || 'info';
    duration = duration || 3000;
    const icon = ALERT_ICONS[type] || ALERT_ICONS.info;
    const stack = getToastStack();
    const toast = document.createElement('div');
    toast.className = `admin-toast ${type}`;
    toast.innerHTML = `<span>${icon}</span><span>${esc(message)}</span>`;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 200);
    }, duration);
    return toast;
  }

  // ---- Progress bar ---------------------------------------------------

  function renderProgressBar(current, total, label) {
    const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0;
    return `
      <div class="admin-progress-wrap">
        <div class="admin-progress-label">
          <span>${esc(label || '')}</span>
          <span>${formatNumber(current)}/${formatNumber(total)} (${pct.toFixed(0)}%)</span>
        </div>
        <div class="admin-progress-track">
          <div class="admin-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }

  // ---- Loading skeleton -------------------------------------------

  function renderLoadingSkeleton(count) {
    count = count || 3;
    let out = '';
    for (let i = 0; i < count; i++) {
      out += `<div class="admin-skeleton" style="width:${85 - (i % 3) * 12}%"></div>`;
    }
    return out;
  }

  // ---- Filter chips -----------------------------------------------

  // filters: [{ label, value, count }]. Renders HTML and wires up onChange
  // when mounted via mountFilterChips.
  function renderFilterChips(filters, active) {
    const chips = (filters || []).map(f => `
      <button type="button" class="admin-filter-chip ${f.value === active ? 'active' : ''}" data-filter-value="${esc(f.value)}">
        ${esc(f.label)}${f.count != null ? ` (${formatNumber(f.count)})` : ''}
      </button>
    `).join('');
    return `<div class="admin-filter-chips">${chips}</div>`;
  }

  function mountFilterChips(container, filters, active, onChange) {
    if (!container) return;
    container.innerHTML = renderFilterChips(filters, active);
    container.querySelectorAll('[data-filter-value]').forEach(btn => {
      btn.onclick = () => {
        const val = btn.getAttribute('data-filter-value');
        if (typeof onChange === 'function') onChange(val === 'null' ? null : val);
      };
    });
  }

  // ---- Enhanced search bar (inline, non-modal) -----------------------

  function renderEnhancedSearch(placeholder) {
    return `
      <div class="admin-search-bar">
        <span class="admin-search-icon">🔍</span>
        <input type="text" placeholder="${esc(placeholder || 'Search…')}" />
      </div>
    `;
  }

  // ---- Global search (Ctrl+K) ------------------------------------

  // Wires a Ctrl+K / Cmd+K global search modal that calls `searchFn(query)`
  // (expected to return { orders, customers, listings, sellers }, each an
  // array of { id/email, title/name, subtitle }) and calls `onSelect(item, group)`
  // when a result is clicked. Debounced at 300ms, min 2 characters, closes
  // on Escape or an outside click — matches the spec in the admin features
  // report.
  function initGlobalSearch(searchFn, onSelect) {
    let overlay = null;
    let debounceTimer = null;
    let selectedIndex = -1;
    let currentResults = [];

    function close() {
      clearTimeout(debounceTimer);
      currentResults = [];
      if (overlay) {
        overlay.remove();
        overlay = null;
      }
    }

    function open() {
      if (overlay || !document.getElementById('app').getClientRects().length) return;
      overlay = document.createElement('div');
      overlay.className = 'admin-search-overlay';
      overlay.innerHTML = `
        <div class="admin-search-modal" role="dialog" aria-label="Search marketplace" aria-modal="true">
          <input aria-label="Search marketplace" type="text" placeholder="Search orders, customers, listings, sellers…" autocomplete="off" />
          <div class="admin-search-results"><div class="admin-search-empty">Type at least 2 characters…</div></div>
        </div>
      `;
      document.body.appendChild(overlay);

      const input = overlay.querySelector('input');
      const resultsEl = overlay.querySelector('.admin-search-results');
      input.focus();

      overlay.addEventListener('mousedown', e => {
        if (e.target === overlay) close();
      });

      input.addEventListener('keydown', e => {
        if (e.key === 'Escape') { close(); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); moveSelection(1); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); moveSelection(-1); return; }
        if (e.key === 'Enter') {
          e.preventDefault();
          const el = resultsEl.querySelectorAll('.admin-search-result')[selectedIndex];
          if (el) el.click();
        }
      });

      function moveSelection(delta) {
        const items = resultsEl.querySelectorAll('.admin-search-result');
        if (!items.length) return;
        selectedIndex = (selectedIndex + delta + items.length) % items.length;
        items.forEach((el, i) => el.classList.toggle('selected', i === selectedIndex));
        items[selectedIndex].scrollIntoView({ block: 'nearest' });
      }

      input.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        currentResults = [];
        selectedIndex = -1;
        const q = input.value.trim();
        if (q.length < 2) {
          resultsEl.innerHTML = '<div class="admin-search-empty">Type at least 2 characters…</div>';
          currentResults = [];
          return;
        }
        resultsEl.innerHTML = '<div class="admin-search-empty">Searching…</div>';
        debounceTimer = setTimeout(async () => {
          try {
            const data = await searchFn(q);
            if (input.isConnected && input.value.trim() === q) renderResults(data || {}, q);
          } catch (err) {
            if (!input.isConnected || input.value.trim() !== q) return;
            resultsEl.innerHTML = `<div class="admin-search-empty">${esc(err.message || 'Search failed.')}</div>`;
          }
        }, 300);
      });

      function renderResults(groups, q) {
        selectedIndex = -1;
        currentResults = [];
        const groupOrder = [
          ['orders', 'Orders'],
          ['customers', 'Customers'],
          ['listings', 'Listings'],
          ['sellers', 'Sellers'],
        ];
        let html = '';
        let total = 0;
        groupOrder.forEach(([key, label]) => {
          const items = groups[key] || [];
          if (!items.length) return;
          total += items.length;
          html += `<div class="admin-search-group-label">${label} (${items.length})</div>`;
          items.forEach(item => {
            currentResults.push({ item, group: key });
            html += `
              <div class="admin-search-result" data-result-index="${currentResults.length - 1}">
                <span>${esc(item.title || item.name || item.id || item.email || '')}</span>
                <span class="admin-search-result-sub">${esc(item.subtitle || '')}</span>
              </div>
            `;
          });
        });
        resultsEl.innerHTML = total ? html : `<div class="admin-search-empty">No results for "${esc(q)}".</div>`;
        resultsEl.querySelectorAll('[data-result-index]').forEach(el => {
          el.onclick = () => {
            const idx = Number(el.getAttribute('data-result-index'));
            const entry = currentResults[idx];
            close();
            if (entry && typeof onSelect === 'function') onSelect(entry.item, entry.group);
          };
        });
      }
    }

    document.addEventListener('keydown', e => {
      const isK = e.key === 'k' || e.key === 'K';
      if ((e.ctrlKey || e.metaKey) && isK) {
        e.preventDefault();
        open();
      }
    });

    return { open, close };
  }

  // ---- Bulk selection bar --------------------------------------------

  // Minimal reusable bulk-selection controller: tracks a Set of selected
  // ids, renders the sticky bar with a given list of { label, onClick(ids) }
  // actions, and keeps a "select all" checkbox in the header in sync.
  function createBulkSelection(barContainer, actions) {
    const selected = new Set();

    function render() {
      if (!barContainer) return;
      if (selected.size === 0) {
        barContainer.innerHTML = '';
        barContainer.style.display = 'none';
        return;
      }
      barContainer.style.display = 'flex';
      const buttons = (actions || []).map((a, i) => `<button type="button" data-bulk-action="${i}">${esc(a.label)}</button>`).join('');
      barContainer.innerHTML = `
        <span class="admin-bulk-count">${selected.size} selected</span>
        ${buttons}
        <button type="button" class="ghost" data-bulk-cancel>Cancel</button>
      `;
      barContainer.className = 'admin-bulk-bar';
      barContainer.querySelectorAll('[data-bulk-action]').forEach(btn => {
        const idx = Number(btn.getAttribute('data-bulk-action'));
        btn.onclick = () => {
          const action = (actions || [])[idx];
          if (action && typeof action.onClick === 'function') action.onClick(Array.from(selected));
        };
      });
      const cancelBtn = barContainer.querySelector('[data-bulk-cancel]');
      if (cancelBtn) cancelBtn.onclick = () => clear();
    }

    function toggle(id, checked) {
      if (checked) selected.add(id); else selected.delete(id);
      render();
    }

    function clear() {
      selected.clear();
      render();
    }

    function has(id) {
      return selected.has(id);
    }

    return { toggle, clear, has, selected, render };
  }

  // ---- Metrics bar ---------------------------------------------------

  function renderMetricsBar(quickStats) {
    const t = (quickStats && quickStats.today) || { orders: 0, revenueNgn: 0, pending: 0 };
    return `
      <div class="admin-metrics-bar">
        <div class="admin-metric"><span class="admin-metric-label">Orders today</span><span class="admin-metric-value">${formatNumber(t.orders)}</span></div>
        <div class="admin-metric"><span class="admin-metric-label">Revenue today</span><span class="admin-metric-value">${formatCurrency(t.revenueNgn)}</span></div>
        <div class="admin-metric"><span class="admin-metric-label">Pending</span><span class="admin-metric-value">${formatNumber(t.pending)}</span></div>
      </div>
    `;
  }

  // ---- Quick stats comparison (today vs yesterday) --------------------

  function deltaBadge(current, previous, formatter) {
    const diff = current - previous;
    const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
    const arrow = diff > 0 ? '↑' : diff < 0 ? '↓' : '→';
    const formatted = formatter ? formatter(Math.abs(diff)) : formatNumber(Math.abs(diff));
    return `<span class="admin-quickstat-delta ${cls}">${arrow} ${diff === 0 ? 'no change' : formatted + ' vs yesterday'}</span>`;
  }

  function renderQuickStatsComparison(quickStats) {
    if (!quickStats) return '';
    const t = quickStats.today;
    const y = quickStats.yesterday;
    const cards = [
      { icon:'package', label: 'Orders', value: formatNumber(t.orders), delta: deltaBadge(t.orders, y.orders) },
      { icon:'wallet', label: 'Paid sales', value: formatCurrency(t.revenueNgn), delta: deltaBadge(t.revenueNgn, y.revenueNgn, formatCurrency) },
      { icon:'stats', label: 'Avg order value', value: formatCurrency(t.avgOrderValueNgn), delta: deltaBadge(t.avgOrderValueNgn, y.avgOrderValueNgn, formatCurrency) },
      { icon:'clock', label: 'Pending', value: formatNumber(t.pending), delta: deltaBadge(t.pending, y.pending) },
    ];
    return `
      <div class="admin-quickstats-grid">
        ${cards.map(c => `
          <div class="admin-quickstat-card">
            <div class="admin-quickstat-label"><svg class="ka-icon" aria-hidden="true"><use href="assets/icons.svg#${c.icon}"/></svg>${esc(c.label)}</div>
            <div class="admin-quickstat-value">${c.value}</div>
            ${c.delta}
          </div>
        `).join('')}
      </div>
    `;
  }

  // ---- Activity feed ---------------------------------------------------

  const ACTIVITY_ICONS = {
    order_placed: 'package',
    listing_submitted: 'tag',
    listing_approved: 'shield',
    listing_rejected: 'close',
  };

  // "2m ago", "1h ago", "3d ago" — coarse relative time, recomputed each
  // render rather than kept live-ticking, since this feed already
  // re-renders on its own 30s poll (see initAdminAutoRefresh).
  function relativeTime(isoOrSqlTimestamp) {
    const then = new Date(String(isoOrSqlTimestamp).replace(' ', 'T') + (String(isoOrSqlTimestamp).includes('Z') ? '' : 'Z'));
    const diffSec = Math.max(0, Math.floor((Date.now() - then.getTime()) / 1000));
    if (diffSec < 60) return 'just now';
    if (diffSec < 3600) return Math.floor(diffSec / 60) + 'm ago';
    if (diffSec < 86400) return Math.floor(diffSec / 3600) + 'h ago';
    return Math.floor(diffSec / 86400) + 'd ago';
  }

  function renderActivityFeed(events, collapsed) {
    const items = (events || []).length
      ? events.map(e => `
          <div class="admin-activity-item">
            <span><span class="admin-activity-icon"><svg class="ka-icon" aria-hidden="true"><use href="assets/icons.svg#${ACTIVITY_ICONS[e.type] || 'clock'}"/></svg></span>${esc(e.summary)}</span>
            <span class="admin-activity-time">${relativeTime(e.at)}</span>
          </div>
        `).join('')
      : '<div class="admin-activity-empty">No recent activity.</div>';
    return `
      <div class="admin-activity-feed${collapsed ? ' collapsed' : ''}" id="adminActivityFeedWrap">
        <button type="button" class="admin-activity-header" data-activity-toggle aria-expanded="${!collapsed}">
          <span>Recent activity</span>
          <span class="chevron">▾</span>
        </button>
        <div class="admin-activity-list">${items}</div>
      </div>
    `;
  }

  function mountActivityFeed(container, events) {
    if (!container) return;
    const wasCollapsed = container.querySelector('.admin-activity-feed')?.classList.contains('collapsed');
    container.innerHTML = renderActivityFeed(events, wasCollapsed);
    const feedEl = container.querySelector('.admin-activity-feed');
    const header = container.querySelector('[data-activity-toggle]');
    if (header && feedEl) header.onclick = () => header.setAttribute('aria-expanded',String(!feedEl.classList.toggle('collapsed')));
  }

  // ---- Auto-refresh controller -----------------------------------------

  // Polls quick-stats + activity every `intervalMs` (30s default, matching
  // the report's spec) and re-renders into the given containers via
  // `fetchFn`. Returns { stop } so callers can clear the interval on
  // logout — a background poll firing against a logged-out session would
  // just 401 repeatedly and waste requests.
  function initAdminAutoRefresh(fetchFn, containers, intervalMs) {
    intervalMs = intervalMs || 30000;
    let stopped = false;
    let loading = false;

    async function tick() {
      if (stopped || loading || document.hidden) return;
      loading = true;
      try {
        const [quickStats, activityData] = await Promise.all([
          fetchFn('/admin/quick-stats'),
          fetchFn('/admin/activity?limit=8').catch(() => ({activity:[]})),
        ]);
        if (stopped) return;
        document.getElementById('metricsTime').dataset.ready = 'true';
        document.getElementById('metricsTime').textContent = 'Updated ' + new Date().toLocaleTimeString('en-NG',{hour:'2-digit',minute:'2-digit'});
        if (containers.metricsBar) containers.metricsBar.innerHTML = renderMetricsBar(quickStats);
        if (containers.quickStats) containers.quickStats.innerHTML = renderQuickStatsComparison(quickStats);
        if (containers.activityFeed) mountActivityFeed(containers.activityFeed, activityData.activity);
      } catch (err) {
        // Silent — same "nice-to-have, don't break the page" treatment as
        // checkPendingSellerCount elsewhere in admin.html. A failed poll
        if (stopped) return;
        document.getElementById('metricsTime').dataset.ready = 'false';
        document.getElementById('metricsTime').textContent = 'Summary unavailable · Refresh to retry';
      } finally { loading = false; }
    }

    tick();
    const handle = setInterval(tick, intervalMs);
    return { refresh: tick, stop: () => { stopped = true; clearInterval(handle); } };
  }

  // ---- Exports ----------------------------------------------------

  global.renderMetricsBar = renderMetricsBar;
  global.renderQuickStatsComparison = renderQuickStatsComparison;
  global.renderActivityFeed = renderActivityFeed;
  global.mountActivityFeed = mountActivityFeed;
  global.initAdminAutoRefresh = initAdminAutoRefresh;
  global.formatNumber = formatNumber;
  global.formatCurrency = formatCurrency;
  global.calculateChange = calculateChange;
  global.renderDashboardWelcome = renderDashboardWelcome;
  global.renderEnhancedStatCard = renderEnhancedStatCard;
  global.renderQuickActions = renderQuickActions;
  global.mountQuickActions = mountQuickActions;
  global.renderStatusBadge = renderStatusBadge;
  global.renderAdminAlert = renderAdminAlert;
  global.showAdminToast = showAdminToast;
  global.renderProgressBar = renderProgressBar;
  global.renderLoadingSkeleton = renderLoadingSkeleton;
  global.renderFilterChips = renderFilterChips;
  global.mountFilterChips = mountFilterChips;
  global.renderEnhancedSearch = renderEnhancedSearch;
  global.initGlobalSearch = initGlobalSearch;
  global.createBulkSelection = createBulkSelection;
})(window);
