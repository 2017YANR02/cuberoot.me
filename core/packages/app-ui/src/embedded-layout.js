// Runs at document start in the two installed App frames. This keeps the
// bundled shell compatible with site builds that predate the chrome bridge.
if (window.parent === window || location.origin !== 'https://cuberoot.me') return;
const surface = /^cuberoot-mobile-(account|tools)(?:-no-generative-ai)?$/.exec(window.name)?.[1];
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
  return Boolean(page.querySelector('.mem-plan-sections, .mem-empty'));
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

let lastInit;
let appliedPath;
function applyInit(data, origin) {
  const pathname = framePath();
  const supportedPage = pathname === (surface === 'tools' ? '/' : '/account');
  const root = document.documentElement;
  appliedPath = pathname;
  shellOrigin = origin;
  root.toggleAttribute('data-installed-embed', true);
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
  if (data.type === 'cuberoot:mobile:init') {
    lastInit = data;
    applyInit(data, origin);
  }
});
