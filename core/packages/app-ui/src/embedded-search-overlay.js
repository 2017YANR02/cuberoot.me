// The website and native document-start adapters run in different JS worlds.
// Both use the parent origin recorded by their validated navigation handshake.
(() => {
  if (typeof window === 'undefined' || window.parent === window
    || !/^cuberoot-mobile-tools(?:-no-generative-ai|-apple-store)?$/.test(window.name)) return;
  const start = () => {
    const root = document.documentElement;
    if (root.hasAttribute('data-search-overlay-listening')) return;
    root.setAttribute('data-search-overlay-listening', '');
    const post = type => {
      const origin = root.getAttribute('data-search-overlay-origin') || root.getAttribute('data-inline-search-origin');
      if (origin) window.parent.postMessage({ type }, origin);
    };
    document.addEventListener('click', event => {
      if (root.hasAttribute('data-embedded-search-open') && event.target instanceof Element && !event.target.closest('.landing-search, [role="dialog"]')) post('cuberoot:mobile:search-overlay-close');
    });
    document.addEventListener('keydown', event => {
      if (root.hasAttribute('data-embedded-search-open') && event.key === 'Escape' && !event.isComposing) post('cuberoot:mobile:search-overlay-close');
    });
    if (new URL(location.href).searchParams.get('navigationSearch') !== '1') return;
    const ready = () => {
      const input = document.querySelector('.landing-page > .landing-search .landing-search-field');
      if (!root.hasAttribute('data-search-overlay-origin') || !root.hasAttribute('data-embedded-search-open')
        || !input?.getClientRects().length) return;
      observer.disconnect();
      post('cuberoot:mobile:search-overlay-ready');
    };
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.origin !== root.getAttribute('data-search-overlay-origin')
        || event.data?.type !== 'cuberoot:mobile:focus-navigation-search') return;
      const input = document.querySelector('.landing-page > .landing-search .landing-search-field');
      if (!input) return;
      if (window.webkit?.messageHandlers?.cuberootSearchKeyboard) window.webkit.messageHandlers.cuberootSearchKeyboard.postMessage(null);
      else input.focus({ preventScroll: true });
    });
    const observer = new MutationObserver(ready);
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: [
      'data-search-overlay-origin', 'data-embedded-search-open', 'data-installed-reviewed',
    ] });
    ready();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
