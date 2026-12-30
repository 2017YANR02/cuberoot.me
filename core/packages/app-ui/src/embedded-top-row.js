// Shared by the website and the document-start adapter for older website builds.
// Only the first content row needs the narrower status-bar guide.
(() => {
  if (typeof window === 'undefined' || window.parent === window || !/^cuberoot-mobile-tools(?:-no-generative-ai|-apple-store)?$/.test(window.name)) return;
  const start = () => {
    const root = document.documentElement;
    // The page and WKUserScript can run in different JS worlds in the same DOM.
    if (root.hasAttribute('data-embedded-row-observer')) return;
    root.setAttribute('data-embedded-row-observer', '');
    let row;
    let parentOrigin;
    let acknowledged;
    let frame = 0;
    const content = new MutationObserver(schedule);

    function firstRow(container) {
      for (const child of container.children) {
        if (!(child instanceof HTMLElement) || child.hidden || child.matches('script, style, link, template, [role="dialog"], [aria-hidden="true"]')) continue;
        // Fullscreen hides the simulator header. Keep it as the inset target
        // so a later DOM update cannot move the status-bar margins onto WebGL.
        if (child.matches('.sim-page > .sim-header')) return child;
        const style = getComputedStyle(child);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        if (style.display !== 'contents' && !child.getClientRects().length) continue;
        if (child.matches('header, nav, h1, h2, a, button, input, img, canvas, iframe, [role="toolbar"], .page-notice-wrap')) return child;
        // A flex row owns its sibling actions. Column and display:contents
        // wrappers just lead to the next row in normal document order.
        const rowLayout = style.display.includes('grid') || (style.display.includes('flex') && style.flexDirection.startsWith('row'));
        if (rowLayout && child.childElementCount > 1 && child.offsetHeight < window.innerHeight / 2) return child;
        const nested = firstRow(child);
        if (nested) return nested;
        if (child.textContent.trim()) return child;
      }
    }
    function fit() {
      frame = 0;
      if (/^\/(?:en\/?|zh\/?)?$/.test(location.pathname)) {
        // Tools Home owns its own top layout; never tag or acknowledge a row there.
        row?.removeAttribute('data-embedded-top-row');
        row = undefined;
        return;
      }
      // The persistent chat header is outside the route and already uses the
      // bar guide. A hidden loading placeholder must not inset the frame again.
      const chat = root.hasAttribute('data-installed-chat-tab');
      const page = document.querySelector('[data-installed-route]') || document.body;
      const next = chat ? undefined : page && firstRow(page);
      if (row !== next) {
        row?.removeAttribute('data-embedded-top-row');
        next?.setAttribute('data-embedded-top-row', '');
        row = next;
      }
      // Keep the frame full-bleed while dialogs are open so the background page
      // does not shift down and expose a blank strip behind the status capsule.
      // Dialog overlays keep their cards clear via --tools-safe-top.
      const ready = chat || Boolean(row);
      if (ready !== acknowledged) {
        window.parent.postMessage({ type: 'cuberoot:mobile:embedded-top-ready', surface: 'tools', top: ready, search: false }, parentOrigin);
        acknowledged = ready;
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(fit);
    }
    function sync() {
      content.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      parentOrigin = root.getAttribute('data-installed-subpage-top') || root.getAttribute('data-native-subpage-top');
      acknowledged = undefined;
      if (parentOrigin) {
        fit();
        content.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'data-installed-reviewed'] });
        window.addEventListener('resize', schedule);
      } else {
        window.removeEventListener('resize', schedule);
        row?.removeAttribute('data-embedded-top-row');
        row = undefined;
      }
    }
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-installed-subpage-top', 'data-native-subpage-top'] });
    sync();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
