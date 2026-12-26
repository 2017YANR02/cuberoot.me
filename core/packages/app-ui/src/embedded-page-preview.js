// Runs in the site and in the installed document-start adapter (including older sites).
// Listen after the site's capture handlers so native tab handoffs and blocked links win.
(() => {
  if (typeof window === 'undefined' || window.parent === window
    || location.origin !== 'https://cuberoot.me' || !/^cuberoot-mobile-tools(?:-no-generative-ai|-apple-store)?$/.test(window.name)) return;

  function start() {
    const root = document.documentElement;
    if (root.hasAttribute('data-installed-page-feedback')) return;
    root.setAttribute('data-installed-page-feedback', '');
    let preview, cleanupTimer, sourcePath, destinationPath;
    function clear() {
      preview?.remove();
      preview = null;
      clearTimeout(cleanupTimer);
      root.style.removeProperty('--installed-page-title');
    }
    function routeChanged() {
      if (location.pathname !== sourcePath) {
        preview?.remove();
        preview = null;
        // Directory aliases such as /alg resolve to their default child.
        if (location.pathname === destinationPath || location.pathname.startsWith(destinationPath + '/')) {
          destinationPath = location.pathname;
          if (sourcePath && typeof Element.prototype.animate === 'function'
            && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            const incoming = document.querySelector('[data-installed-route]') || document.querySelector('main');
            incoming?.animate(
              [{ transform: 'translateX(14px)' }, { transform: 'none' }],
              { duration: 180, easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' },
            );
          }
          sourcePath = undefined;
        } else clear();
      }
    }
    document.addEventListener('click', event => {
      if (event.defaultPrevented) return;
      const link = event.target.closest?.('a[href]');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey
        || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      clear();
      if (link.matches('.back-home, [data-entry-navigation="return"]')) return;
      const label = (link.querySelector('.landing-card-name, .alg-card-title')?.textContent
        || link.getAttribute('aria-label') || link.textContent || '').replace(/\s+/g, ' ').trim();
      if (!label || label.length > 80) return;
      sourcePath = location.pathname;
      destinationPath = url.pathname;
      root.style.setProperty('--installed-page-title', '"' + label.replace(/["\\]/g, '\\$&') + '"');
      cleanupTimer = setTimeout(clear, 20_000);

      // A homepage directory card has an unambiguous destination. Attach the preview
      // to the outgoing page so a completed, failed or redirected route removes it.
      const landing = link.closest('.landing-page');
      if (!landing || !link.matches('a.landing-card[data-analytics-entry]')) return;
      preview = document.createElement('div');
      preview.className = 'installed-page-preview';
      preview.setAttribute('role', 'status');
      const skeleton = document.createElement('div');
      skeleton.className = 'installed-page-skeleton';
      const title = document.createElement('strong');
      title.textContent = label;
      skeleton.append(title);
      preview.append(skeleton);
      landing.append(preview);
      // A cancelled navigation must return its source even if the URL never changes.
      const current = preview;
      setTimeout(() => {
        if (!document.querySelector('.app-navigation-loading:not(.is-leaving)')) current.remove();
      }, 800);
    });
    window.navigation?.addEventListener('currententrychange', routeChanged);
    window.addEventListener('popstate', clear);
    window.addEventListener('pagehide', clear);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
