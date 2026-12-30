// Runs at document start in the two installed App frames. This keeps the
// bundled shell compatible with site builds that predate the chrome bridge.
if (window.parent === window || location.origin !== 'https://cuberoot.me') return;
const surface = /^cuberoot-mobile-(account|tools)(?:-no-generative-ai|-apple-store)?$/.exec(window.name)?.[1];
if (!surface) return;

const style = document.createElement('style');
style.textContent = styles;
const searchField = '.landing-page > .landing-search .landing-search-field';
const isInset = value => Number.isFinite(value) && value >= 0 && value <= 512;
let searchExpanded = false;
let shellOrigin;
const documentId = surface === 'account' ? crypto.randomUUID() : null;
let accountContentObserver;
let accountRestoreTimer;

function membershipContentReady(storeExpected) {
  const page = document.querySelector('.mem-page');
  if (!page || page.querySelector('.mem-loading')) return false;
  const store = page.querySelector('.mem-store');
  if (storeExpected || store) {
    if (!store || store.querySelector(':scope > button.mem-store-secondary')) return false;
    return Boolean(store.querySelector('.mem-store-catalog-status, .mem-store-actions button, :scope > p[role="status"]:not(.mem-store-message)'));
  }
  return Boolean(page.querySelector('.mem-plan-sections, .mem-lifetime-benefits, .mem-empty'));
}

function watchAccountContent(origin, storeExpected = false) {
  accountContentObserver?.disconnect();
  window.clearTimeout(accountRestoreTimer);
  const report = () => {
    const url = new URL(location.href);
    const view = url.searchParams.get('view');
    const membership = url.pathname.replace(/\/$/, '').endsWith('/membership');
    const page = membership ? 'membership' : view === 'signin' ? 'security' : !view || view === 'main' ? 'profile' : null;
    if (!page || url.searchParams.has('settings')) return false;
    const selector = page === 'security' ? '.account-page-settings' : '.account-page-main';
    if (membership ? !membershipContentReady(storeExpected)
      : !document.querySelector(selector + ' .account-identity-heading')) return false;
    window.clearTimeout(accountRestoreTimer);
    window.parent.postMessage({
      type: 'cuberoot:mobile:embedded-account-content-ready', documentId, page, href: url.href,
    }, origin);
    return true;
  };
  if (report()) {
    accountContentObserver = null;
    return;
  }
  accountContentObserver = new MutationObserver(() => {
    if (report()) {
      accountContentObserver.disconnect();
      accountContentObserver = null;
    }
  });
  accountContentObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
  accountRestoreTimer = window.setTimeout(() => {
    if (document.querySelector('.settings-panel-page [data-mobile-auth-entry], .mem-store > button.mem-store-secondary')) {
      window.parent.postMessage({ type: 'cuberoot:mobile:embedded-account-restore-missing', documentId }, origin);
    }
  }, 1_500);
}

if (surface === 'tools') {
  const searchKeyboard = window.webkit?.messageHandlers?.cuberootSearchKeyboard;
  if (searchKeyboard && new URL(location.href).searchParams.get('navigationSearch') === '1') {
    let start;
    const passive = { capture: true, passive: true };
    document.addEventListener('touchstart', event => {
      start = event.touches.length === 1 && document.documentElement.hasAttribute('data-native-search-input')
        && event.target.closest?.('.landing-search-panel') ? event.touches[0] : null;
    }, passive);
    document.addEventListener('touchmove', event => {
      if (!start || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dy = Math.abs(touch.clientY - start.clientY);
      if (dy < 8 || dy <= Math.abs(touch.clientX - start.clientX)) return;
      start = null;
      searchKeyboard.postMessage('dismiss');
    }, passive);
  }
  document.addEventListener('focusout', event => {
    if (!searchExpanded || !shellOrigin || !event.target?.matches?.(searchField)
      || !window.webkit?.messageHandlers?.cuberootSearchKeyboard) return;
    window.parent.postMessage({ type: 'cuberoot:mobile:embedded-search-blur' }, shellOrigin);
  });
}

function framePath() {
  return location.pathname.replace(/^\/(?:en|zh)(?=\/|$)/, '').replace(/\/$/, '') || '/';
}

let clearPullRefresh;
let lastInit;
let appliedPath;
function applyInit(data, origin) {
  const pathname = framePath();
  const supportedPage = pathname === (surface === 'tools' ? '/' : '/account');
  const root = document.documentElement;
  appliedPath = pathname;
  shellOrigin = origin;
  root.toggleAttribute('data-installed-embed', true);
  root.toggleAttribute('data-installed-chat-tab', surface === 'tools' && pathname === '/chat');
  root.toggleAttribute('data-host-backdrop', data.hostBackdrop === true);
  if (surface === 'tools' && new URL(location.href).searchParams.get('navigationSearch') === '1') {
    root.setAttribute('data-search-overlay-origin', origin);
  }
  if (!style.isConnected) (document.head ?? root).append(style);
  const { bottom, top, insetByHost, toolsSearch } = data.chrome ?? {};
  // The membership reminder can appear on child routes as well as the frame home.
  root.toggleAttribute('data-embedded-bottom-nav', isInset(bottom) && bottom > 0);
  if (isInset(bottom)) root.style.setProperty('--embedded-nav-clearance', bottom + 'px');
  else root.style.removeProperty('--embedded-nav-clearance');
  if (supportedPage && isInset(bottom)) root.style.setProperty('--native-embed-bottom', bottom + 'px');
  else root.style.removeProperty('--native-embed-bottom');

  const search = surface === 'tools' && supportedPage && typeof toolsSearch?.expanded === 'boolean';
  if (surface === 'tools') {
    root.toggleAttribute('data-native-tools-insets', supportedPage && insetByHost === true);
    const wasExpanded = root.hasAttribute('data-embedded-search-open');
    const expanded = search && toolsSearch.expanded;
    if (expanded && origin) root.setAttribute('data-inline-search-origin', origin);
    else root.removeAttribute('data-inline-search-origin');
    const opening = expanded && !searchExpanded;
    const keyboard = window.webkit?.messageHandlers?.cuberootSearchKeyboard;
    root.toggleAttribute('data-embedded-ios-search', Boolean(search && keyboard));
    searchExpanded = expanded;
    root.toggleAttribute('data-embedded-search-button', search);
    root.toggleAttribute('data-embedded-search-open', expanded);
    root.toggleAttribute('data-embedded-search-keyboard', expanded && toolsSearch.keyboard === true);
    if (search && isInset(bottom)) root.style.setProperty('--embedded-search-clearance', bottom + 'px');
    else root.style.removeProperty('--embedded-search-clearance');
    if (opening && !root.hasAttribute('data-search-overlay-origin')) {
      if (keyboard) keyboard.postMessage(null);
      else if (!wasExpanded) document.querySelector(searchField)?.focus();
    }
    if (!expanded && wasExpanded && document.activeElement?.matches(searchField)) document.activeElement.blur();
  } else {
    root.toggleAttribute('data-native-account-frame', supportedPage);
    root.toggleAttribute('data-native-account-detail-frame', supportedPage && data.accountDetailNavigation === true);
    root.toggleAttribute('data-native-pro-frame', pathname === '/membership' && data.accountDetailNavigation === true);
  }

  const usesTop = (surface === 'tools' || supportedPage) && isInset(top?.left) && isInset(top?.right);
  root.toggleAttribute('data-native-embed-top', usesTop);
  if (usesTop && surface === 'tools' && !supportedPage) {
    // The row observer acknowledges once the actual page layout is ready.
    root.setAttribute('data-native-subpage-top', origin);
  } else if (surface === 'tools') {
    root.removeAttribute('data-native-subpage-top');
  }
  root.style.setProperty('--native-embed-offset', usesTop && isInset(top.offset) ? top.offset + 'px' : '0px');
  if (usesTop && isInset(top.depth)) root.style.setProperty('--native-embed-depth', top.depth + 'px');
  else root.style.removeProperty('--native-embed-depth');
  root.style.setProperty('--native-embed-left', usesTop ? top.left + 'px' : '0px');
  root.style.setProperty('--native-embed-right', usesTop ? top.right + 'px' : '0px');
  const accountDetail = surface === 'account' && (supportedPage || pathname === '/membership')
    && data.accountDetailNavigation === true;
  if (usesTop && surface === 'tools' && !supportedPage) return;
  window.parent.postMessage({
    type: 'cuberoot:mobile:embedded-top-ready', surface, top: usesTop, search,
    ...(accountDetail ? { accountDocumentId: documentId } : {}),
  }, origin);
  if (accountDetail && !accountContentObserver) watchAccountContent(origin, data.appleMembership === true || data.googleMembership === true);
}

// An older website can announce navigation before WebKit's isolated script
// world sees the new URL. Reuse the last trusted layout when the route commits.
if (surface === 'tools') {
  // Pointer events do not bubble out of a cross-origin iframe. Send only
  // completed gestures on open water, never the raw touch stream.
  let press;
  let holdTimer;
  let blankPage;
  const cancelWater = () => {
    if (!press) return;
    window.clearTimeout(holdTimer);
    blankPage?.removeAttribute('data-home-blank-press');
    blankPage = undefined;
    press = undefined;
  };
  const moved = event => Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY)
    > press.dragThreshold;
  const sendWater = (event, hold) => {
    if (!shellOrigin || !lastInit?.hostBackdrop || !lastInit.waterGesture?.enabled || document.hidden
      || searchExpanded || press.path !== framePath() || !press.page.isConnected) return;
    window.parent.postMessage({
      type: 'cuberoot:mobile:water-gesture', hold, pointerType: event.pointerType,
      u: event.clientX / window.innerWidth, v: event.clientY / window.innerHeight,
    }, shellOrigin);
  };
  const passiveCapture = { capture: true, passive: true };
  // Let the Assistant's own toggle handle focus, animation and sidebar state.
  // Observe swipes without cancelling native scrolling, selection or pinch zoom.
  let sidebarSwipe;
  const cancelSwipe = () => { sidebarSwipe = undefined; };
  window.addEventListener('touchstart', event => {
    cancelSwipe();
    if (event.touches.length !== 1 || !document.documentElement.hasAttribute('data-installed-chat-tab')
      || !window.matchMedia('(max-width: 767px)').matches) return;
    const target = event.target;
    const nav = target.closest?.('.deskpet-navigation');
    // Newer site builds own the gesture at every viewport width.
    if (!nav || nav.hasAttribute('data-sidebar-swipe') || target.closest('input, textarea, select, [contenteditable], [role="slider"], [role="dialog"], [role="menu"], canvas, video')
      || window.getSelection()?.isCollapsed === false) return;
    // Keep wide tables, code blocks and image strips independently scrollable.
    for (let node = target; node && node !== nav; node = node.parentElement) {
      if (node.scrollWidth > node.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(node).overflowX)) return;
    }
    const toggle = nav.querySelector('.deskpet-navigation-header .af-nav-toggle');
    if (!toggle) return;
    const { clientX, clientY } = event.touches[0];
    sidebarSwipe = { toggle, clientX, clientY, open: toggle.getAttribute('aria-expanded') === 'true' };
  }, passiveCapture);
  window.addEventListener('touchmove', event => {
    if (!sidebarSwipe) return;
    if (event.touches.length !== 1 || event.defaultPrevented) return cancelSwipe();
    const dx = Math.abs(event.touches[0].clientX - sidebarSwipe.clientX);
    const dy = Math.abs(event.touches[0].clientY - sidebarSwipe.clientY);
    if (dy >= 10 && dx < dy * 1.5) cancelSwipe();
  }, passiveCapture);
  window.addEventListener('touchcancel', cancelSwipe, passiveCapture);
  window.addEventListener('touchend', event => {
    const swipe = sidebarSwipe;
    cancelSwipe();
    if (!swipe || event.touches.length || event.defaultPrevented || !swipe.toggle.isConnected
      || swipe.toggle.getAttribute('aria-expanded') !== String(swipe.open)
      || window.getSelection()?.isCollapsed === false) return;
    const dx = event.changedTouches[0].clientX - swipe.clientX;
    const dy = Math.abs(event.changedTouches[0].clientY - swipe.clientY);
    if ((swipe.open ? -dx : dx) >= Math.max(48, dy * 1.5)) swipe.toggle.click();
  }, passiveCapture);

  window.addEventListener('pointerdown', event => {
    cancelWater();
    const rules = lastInit?.waterGesture;
    if (!rules?.pages || !lastInit.hostBackdrop || searchExpanded
      || !event.isTrusted || !event.isPrimary || event.button !== 0 || event.ctrlKey || event.defaultPrevented) return;
    const page = event.target.closest?.(rules.pages);
    if (!page || event.target.closest('.water-sound,' + rules.controls)) return;
    if (event.pointerType !== 'mouse') {
      if (Array.from(event.target.childNodes).some(node => node.nodeType === 3 && node.textContent.trim())) return;
      blankPage = page;
      blankPage.setAttribute('data-home-blank-press', '');
    }
    // Blank space must not select neighbouring text, even with a static background.
    const { clientX, clientY, pointerId } = event;
    press = { clientX, clientY, pointerId, page, path: framePath(), dragThreshold: rules.dragThreshold };
    holdTimer = undefined;
    if (!rules.enabled || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    holdTimer = window.setTimeout(() => {
      // Keep the selection guard until release, even after the source starts.
      holdTimer = undefined;
      sendWater(event, true);
    }, rules.holdMs);
  }, passiveCapture);
  const guardBlankSelection = event => {
    if (blankPage) event.preventDefault();
  };
  window.addEventListener('selectstart', guardBlankSelection, true);
  window.addEventListener('contextmenu', guardBlankSelection, true);
  window.addEventListener('pointermove', event => {
    if (press && press.pointerId === event.pointerId && moved(event)) cancelWater();
  }, passiveCapture);
  window.addEventListener('pointerup', event => {
    if (!press || press.pointerId !== event.pointerId) return;
    if (holdTimer !== undefined && event.isTrusted && !event.defaultPrevented
      && event.button === 0 && !moved(event)) sendWater(event, false);
    cancelWater();
  }, passiveCapture);
  for (const type of ['pointercancel', 'scroll', 'pagehide', 'blur', 'resize']) {
    window.addEventListener(type, cancelWater, { capture: type === 'scroll', passive: true });
  }

  const refreshRoute = () => {
    if (lastInit && framePath() !== appliedPath) applyInit(lastInit, shellOrigin);
  };
  window.navigation?.addEventListener('currententrychange', () => queueMicrotask(refreshRoute));
  window.addEventListener('popstate', refreshRoute);
  const observeRoute = () => new MutationObserver(refreshRoute).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-installed-top-bar', 'data-embedded-search-button'],
  });
  if (document.documentElement) observeRoute();
  else document.addEventListener('DOMContentLoaded', observeRoute, { once: true });
}

window.addEventListener('message', ({ source, origin, data }) => {
  if (source !== window.parent || !parentOrigins.includes(origin) || data?.surface !== surface) return;
  const pathname = framePath();
  const root = document.documentElement;
  if (data.type === 'cuberoot:mobile:embedded-account-switch') {
    if (surface !== 'account' || pathname !== '/account' || shellOrigin !== origin || data.documentId !== documentId
      || !root.hasAttribute('data-native-account-detail-frame') || !['profile', 'security'].includes(data.page)) return;
    const previousState = window.history.state;
    window.history.replaceState(null, '', location.pathname + (data.page === 'security' ? '?view=signin' : ''));
    // WKUserScript runs outside the page's patched History methods. Restore
    // the router's existing state and notify its page-world popstate listener.
    if (previousState && window.history.state === null) {
      window.history.replaceState(previousState, '', location.href);
      window.dispatchEvent(new PopStateEvent('popstate', { state: previousState }));
    }
    watchAccountContent(origin);
    return;
  }
  if (data.type === 'cuberoot:mobile:native-search-input' && surface === 'tools'
    && root.getAttribute('data-search-overlay-origin') === origin && typeof data.query === 'string') {
    const input = document.querySelector('.landing-page > .landing-search .landing-search-field');
    if (!(input instanceof HTMLInputElement)) return;
    root.setAttribute('data-native-search-input', '');
    if (input.value !== data.query) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, data.query);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }
  if (data.type === 'cuberoot:mobile:focus-site-search' && surface === 'tools' && pathname === '/search') {
    document.querySelector('.site-search-page .landing-search-field')?.focus();
    return;
  }
  if (data.type === 'cuberoot:mobile:pull-refresh-done') {
    // The shell had nothing to reload (for example offline): stop the spinner now.
    clearPullRefresh?.();
    return;
  }
  if (data.type === 'cuberoot:mobile:scroll-top') {
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reduced ? 'auto' : 'smooth';
    const scroller = document.querySelector('.settings-panel-page > .settings-panel-content')
      || document.scrollingElement || document.documentElement;
    if (scroller && typeof scroller.scrollTo === 'function' && scroller.scrollTop > 0) {
      scroller.scrollTo({ top: 0, behavior });
    } else if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior });
    }
    return;
  }
  if (data.type === 'cuberoot:mobile:init') {
    lastInit = data;
    applyInit(data, origin);
  }
});

// Native-feeling pull-to-refresh for installed touch surfaces (Tools, Competitions, Account details).
if (typeof document.addEventListener === 'function' && typeof window.getComputedStyle === 'function') {
  const root = document.documentElement;
  if (!root.hasAttribute('data-installed-pull-refresh')) {
    root.setAttribute('data-installed-pull-refresh', '');
    let pullState = null;
    let indicator = null;
    let refreshTimer = 0;

    const ensureIndicator = () => {
      if (indicator?.isConnected) return indicator;
      indicator = document.createElement('div');
      indicator.className = 'installed-pull-refresh';
      indicator.setAttribute('aria-hidden', 'true');
      indicator.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
      (document.body || root).append(indicator);
      return indicator;
    };

    const clearIndicator = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = 0;
      if (!indicator) return;
      indicator.removeAttribute('data-pulling');
      indicator.removeAttribute('data-ready');
      indicator.removeAttribute('data-refreshing');
      indicator.style.removeProperty('--pull-y');
      indicator.style.removeProperty('--pull-progress');
      indicator.style.removeProperty('--pull-rotate');
    };

    const isAtScrollTop = (target) => {
      const docTop = document.scrollingElement?.scrollTop ?? window.scrollY ?? 0;
      if (docTop > 1) return false;
      // Pages that scroll inside a fixed panel instead of the document.
      for (const selector of ['.settings-panel-page > .settings-panel-content', '.cal-main']) {
        const scroller = document.querySelector(selector);
        if (scroller && scroller.scrollTop > 1) return false;
      }
      let node = target instanceof Element ? target : null;
      while (node && node !== document.body && node !== root) {
        const overflowY = getComputedStyle(node).overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
          && node.scrollHeight > node.clientHeight + 1 && node.scrollTop > 1) {
          return false;
        }
        node = node.parentElement;
      }
      return true;
    };

    // Chrome 103 and older WebKit throw on selectors they do not know.
    const popoverOpen = window.CSS?.supports?.('selector(:popover-open)') ? ', [popover]:popover-open' : '';
    const excluded = 'input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"], dialog[open], canvas, .sim-page, .landing-search, [data-no-pull-refresh], '
      + 'twisty-player, .maplibregl-map, .globe-page, .wiki-alpha-bar, .fc-timeline, .cal-modal-backdrop, .modal-overlay, .sim-drawer' + popoverOpen;
    // An ancestor that owns touch gestures (maps, sliders, horizontal pagers) must keep them.
    const ownsTouch = (target) => {
      for (let node = target; node && node !== root; node = node.parentElement) {
        const action = getComputedStyle(node).touchAction;
        if (action === 'none' || action === 'pan-x') return true;
      }
      return false;
    };

    // The cancellable listener exists only for an eligible gesture, so ordinary
    // scrolling never waits on a non-passive document handler.
    const moveOptions = { capture: true, passive: false };
    let moveAttached = false;
    const detachMove = () => {
      if (!moveAttached) return;
      moveAttached = false;
      document.removeEventListener('touchmove', onTouchMove, moveOptions);
    };
    const abortPull = () => {
      if (pullState || indicator?.hasAttribute('data-pulling')) {
        pullState = null;
        if (!indicator?.hasAttribute('data-refreshing')) clearIndicator();
      }
      detachMove();
    };

    clearPullRefresh = () => {
      pullState = null;
      detachMove();
      clearIndicator();
    };

    document.addEventListener('touchstart', event => {
      if (event.touches.length !== 1) { abortPull(); return; }
      detachMove();
      pullState = null;
      if (!shellOrigin || root.hasAttribute('data-search-overlay-origin')) return;
      if (indicator?.hasAttribute('data-refreshing')) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(excluded)) return;
      if (target && ownsTouch(target)) return;
      if (!isAtScrollTop(target)) return;
      const touch = event.touches[0];
      pullState = { startX: touch.clientX, startY: touch.clientY, active: false, ready: false };
      moveAttached = true;
      document.addEventListener('touchmove', onTouchMove, moveOptions);
    }, { capture: true, passive: true });

    function onTouchMove(event) {
      if (event.touches.length !== 1) { abortPull(); return; }
      if (!pullState) { detachMove(); return; }
      const touch = event.touches[0];
      const dx = touch.clientX - pullState.startX;
      const dy = touch.clientY - pullState.startY;
      if (!pullState.active) {
        if (dy < 10) {
          if (dy < -6 || Math.abs(dx) > 12) { pullState = null; detachMove(); }
          return;
        }
        if (dy <= Math.abs(dx) * 1.4 || !isAtScrollTop(event.target)) {
          pullState = null;
          detachMove();
          return;
        }
        pullState.active = true;
      }
      if (dy <= 0) {
        clearIndicator();
        pullState = null;
        detachMove();
        return;
      }
      if (event.cancelable) event.preventDefault();
      const pull = Math.min(76, Math.round(Math.pow(dy, 0.82) * 1.45));
      const progress = Math.min(1, pull / 56);
      const ready = progress >= 1;
      if (ready && !pullState.ready) {
        pullState.ready = true;
        window.parent.postMessage({ type: 'cuberoot:mobile:haptic', surface, kind: 'selection' }, shellOrigin);
      } else if (!ready && pullState.ready) {
        pullState.ready = false;
      }
      const el = ensureIndicator();
      el.setAttribute('data-pulling', '');
      el.toggleAttribute('data-ready', ready);
      el.style.setProperty('--pull-y', `${pull}px`);
      el.style.setProperty('--pull-progress', progress.toFixed(3));
      el.style.setProperty('--pull-rotate', `${Math.round(progress * 270)}deg`);
    }

    const endPull = (cancelled) => {
      const state = pullState;
      pullState = null;
      detachMove();
      if (!state?.active) return;
      if (!cancelled && state.ready && shellOrigin) {
        const el = ensureIndicator();
        el.removeAttribute('data-pulling');
        el.setAttribute('data-refreshing', '');
        el.style.setProperty('--pull-y', '48px');
        el.style.setProperty('--pull-progress', '1');
        window.parent.postMessage({ type: 'cuberoot:mobile:haptic', surface, kind: 'impact' }, shellOrigin);
        window.parent.postMessage({ type: 'cuberoot:mobile:pull-refresh', surface }, shellOrigin);
        refreshTimer = window.setTimeout(clearIndicator, 6000);
        return;
      }
      clearIndicator();
    };

    document.addEventListener('touchend', () => endPull(false), { capture: true, passive: true });
    document.addEventListener('touchcancel', () => endPull(true), { capture: true, passive: true });
    window.addEventListener('pagehide', () => { pullState = null; detachMove(); clearIndicator(); });
  }
}
