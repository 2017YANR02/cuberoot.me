// Installed in WebKit's isolated world on Apple platforms. The homepage owns
// every action, including permission checks, labels, navigation and the drawer.
(() => {
  const native = window.webkit?.messageHandlers?.cubeRootHomeToolbar;
  if (!native || globalThis.cubeRootHomeToolbarInstalled) return;
  globalThis.cubeRootHomeToolbarInstalled = true;
  const geometry = 'cuberoot:home-toolbar:geometry';
  const request = 'cuberoot:home-toolbar:measure';
  const site = 'https://cuberoot.me';
  const observe = (update, attributes) => {
    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; update(); });
    };
    new MutationObserver(schedule).observe(document, {
      subtree: true, childList: true, attributes: true, attributeFilter: attributes,
    });
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.visualViewport?.addEventListener('resize', schedule);
    document.addEventListener('visibilitychange', update);
    return schedule;
  };

  if (window === window.top) {
    let previous, lastWindow;
    function measure(force = false) {
      const frame = document.querySelector('.app-shell--tools .web-surface:not([hidden]) iframe[name^="cuberoot-mobile-tools"]');
      const rect = frame?.getBoundingClientRect();
      const visible = rect?.width > 0 && !document.hidden &&
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + Math.min(rect.height / 2, 30)) === frame;
      const viewport = visible ? { x: rect.x, y: rect.y, width: rect.width, height: innerHeight } : null;
      const key = JSON.stringify(viewport);
      if (!force && previous === key && lastWindow === frame?.contentWindow) return;
      if (lastWindow && lastWindow !== frame?.contentWindow) lastWindow.postMessage({ type: geometry, viewport: null }, site);
      lastWindow = frame?.contentWindow;
      previous = key;
      if (!visible) native.postMessage(null).catch(() => {});
      lastWindow?.postMessage({ type: geometry, viewport }, site);
    }
    observe(measure, ['class', 'hidden', 'style', 'open', 'inert']);
    window.addEventListener('message', event => {
      if (event.origin === site && event.data?.type === request &&
          event.source === document.querySelector('iframe[name^="cuberoot-mobile-tools"]')?.contentWindow) measure(true);
    });
    measure();
    return;
  }

  if (location.origin !== site || !/^cuberoot-mobile-tools(?:-no-generative-ai)?$/.test(window.name)) return;
  const selector = ':scope > .home-navigation-brand, :scope > .home-navigation-desktop button, :scope > .landing-auth :is(a,button), :scope > .home-navigation-toggle';
  const ids = new WeakMap();
  let serial = 0, revision = 0, previous, header, viewport;
  let controls = new Map();
  let activeDrawer;
  function describe(el) {
    if (!el?.getClientRects().length || el.closest('[hidden], [inert]')) return null;
    const label = el.getAttribute('aria-label') || el.querySelector('.landing-card-name')?.textContent.trim() || el.title || el.textContent.trim();
    if (!label) return null;
    let id = ids.get(el);
    if (!id) { id = String(++serial); ids.set(el, id); }
    controls.set(id, el);
    const svg = el.querySelector('svg');
    const icon = el.matches('.home-navigation-toggle') ? 'menu' : svg?.dataset.homeIcon
      ?? Array.from(svg?.classList ?? []).find(c => c.startsWith('lucide-'))?.slice(7);
    const image = el.querySelector('img');
    const color = svg && getComputedStyle(svg).color;
    return { id, label, icon: icon ?? (el.classList.contains('is-avatar') ? 'user' : undefined),
      image: image?.currentSrc || image?.src, avatar: el.classList.contains('is-avatar'),
      selected: el.hasAttribute('aria-current'), disabled: el.matches(':disabled,[aria-disabled=true]'),
      tint: color?.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)?.slice(1).map(Number) };
  }
  function describeDrawer(panel) {
    const close = describe(panel.querySelector('.home-navigation-drawer-toggle'));
    if (!close) return null;
    const rows = [];
    const candidates = '.home-navigation-submenu-toggle,.home-navigation-submenu-links :is(button,a),.home-navigation-drawer-actions :is(a,button,[role="link"])';
    for (const el of panel.querySelectorAll(candidates)) {
      const row = describe(el);
      if (!row) continue;
      if (el.hasAttribute('aria-expanded')) row.expanded = el.getAttribute('aria-expanded') === 'true';
      row.child = Boolean(el.closest('.home-navigation-submenu-links'));
      rows.push(row);
    }
    return { title: panel.closest('[role=dialog]').getAttribute('aria-label'), close, rows };
  }
  function showNative(visible) {
    if (!header || header.hasAttribute('data-apple-home-toolbar') === visible) return;
    header.toggleAttribute('data-apple-home-toolbar', visible);
  }
  const style = document.createElement('style');
  style.textContent = '.home-navigation[data-apple-home-toolbar] > :is(.home-navigation-brand,.home-navigation-desktop,.landing-auth,.home-navigation-toggle,.home-navigation-surface){visibility:hidden;pointer-events:none}.settings-dialog-backdrop[data-apple-home-menu]{visibility:hidden;pointer-events:none}';
  function update() {
    const next = document.querySelector('.landing-page > .home-navigation');
    if (header !== next) { showNative(false); header = next; }
    const home = /^\/(?:en\/?|zh\/?)?$/.test(location.pathname);
    const drawer = document.querySelector('.landing-page > .settings-dialog-backdrop .home-navigation-drawer');
    const dialog = drawer?.closest('[role=dialog]');
    const otherModal = Array.from(document.querySelectorAll('dialog[open], [aria-modal="true"]:not([hidden])'))
      .some(el => el !== dialog && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    const blocked = header?.inert || otherModal;
    const rect = header?.getBoundingClientRect();
    let state = null;
    controls = new Map();
    activeDrawer = null;
    if (home && viewport && !document.hidden && drawer && !otherModal && !header?.hasAttribute('data-drawer-closing')) {
      const menu = describeDrawer(drawer);
      if (menu) {
        activeDrawer = drawer;
        state = { menu, dark: getComputedStyle(drawer).colorScheme.includes('dark') || document.documentElement.dataset.theme === 'dark' };
      }
    } else if (home && viewport && !document.hidden && !blocked && rect?.width && rect.bottom > 0 && rect.top >= -1) {
      const items = [];
      for (const el of header.querySelectorAll(selector)) {
        const item = describe(el);
        if (item) items.push({ ...item, section: Boolean(el.closest('.home-navigation-desktop')),
          leading: el.classList.contains('home-navigation-brand') });
      }
      if (items.length) state = { items, floating: header.hasAttribute('data-floating'),
        dark: getComputedStyle(header).colorScheme.includes('dark') || document.documentElement.dataset.theme === 'dark',
        x: viewport.x + rect.x, y: viewport.y + rect.y, width: rect.width, height: rect.height, viewportHeight: viewport.height };
    }
    const key = JSON.stringify(state);
    if (key === previous) return;
    previous = key;
    const version = ++revision;
    const closing = drawer && header?.hasAttribute('data-drawer-closing');
    if (!state && !closing) showNative(false);
    if (!style.isConnected && document.head) document.head.append(style);
    native.postMessage(state && JSON.parse(key)).then(rendered => {
      if (version !== revision) return;
      if (closing) return;
      showNative(Boolean(rendered && state));
      drawer?.closest('.settings-dialog-backdrop')?.toggleAttribute('data-apple-home-menu', Boolean(rendered && state?.menu));
    }).catch(() => { if (version === revision) { showNative(false); previous = undefined; } });
  }
  globalThis.cubeRootHomeToolbarSelect = (id, pointer) => {
    const el = controls.get(id);
    if (!el?.isConnected || el.closest('[inert]') || el.matches(':disabled,[aria-disabled=true]')) return;
    if (activeDrawer) {
      if (!activeDrawer.contains(el)) return;
    } else if (!header?.hasAttribute('data-apple-home-toolbar') || header.inert) return;
    if (pointer) {
      const rect = el.getBoundingClientRect();
      el.dispatchEvent(new PointerEvent(pointer, { bubbles: true, pointerType: 'mouse', clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2 }));
    } else el.click();
  };
  const schedule = observe(update, ['class', 'style', 'inert', 'open', 'aria-modal', 'hidden', 'disabled',
    'aria-label', 'aria-expanded', 'aria-current', 'aria-disabled', 'data-drawer-closing', 'src', 'data-floating', 'data-theme']);
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.data?.type !== geometry) return;
    viewport = event.data.viewport;
    update();
  });
  window.addEventListener('pagehide', () => { viewport = null; update(); });
  const measure = () => window.parent.postMessage({ type: request }, '*');
  window.addEventListener('pageshow', measure);
  document.addEventListener('load', schedule, true);
  measure();
})();
