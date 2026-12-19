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
    const session = crypto.getRandomValues(new Uint32Array(4)).join('-');
    const loadedFrames = new WeakSet();
    let previous, lastWindow, epoch = 0, presentedEpoch = 0;
    let reusableViewport, reusableWindow;
    function send(child, viewport, epoch) {
      child?.postMessage({ type: geometry, viewport, epoch, session }, site);
    }
    function layoutTop(element) {
      let top = 0;
      for (let ancestor = element; ancestor; ancestor = ancestor.offsetParent) top += ancestor.offsetTop;
      return top;
    }
    function measure(force = false) {
      const frame = document.querySelector('.web-surface iframe[name^="cuberoot-mobile-tools"]');
      const rect = frame?.getBoundingClientRect();
      const visible = frame?.closest('.app-shell--tools .web-surface:not([hidden])') && rect?.width > 0 && rect.height > 0 && !document.hidden &&
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + Math.min(rect.height / 2, 30)) === frame;
      // The native toolbar is outside the scroller. Use the iframe's layout
      // position, which does not follow the web view's elastic scroll offset.
      const viewport = visible ? { x: rect.x, y: layoutTop(frame), width: rect.width, height: innerHeight } : null;
      const key = JSON.stringify(viewport);
      const child = frame?.contentWindow;
      if (!force && previous === key && lastWindow === child) return;
      if (force && previous === key && lastWindow === child) {
        if (!viewport || presentedEpoch === epoch) send(child, viewport, epoch);
        return;
      }
      const generation = ++epoch;
      if (lastWindow && lastWindow !== child) send(lastWindow, null, generation);
      lastWindow = child;
      previous = key;
      const reuse = Boolean(visible && key === reusableViewport && child === reusableWindow);
      if (visible) { reusableViewport = key; reusableWindow = child; }
      else send(child, null, generation);
      const presented = native.postMessage({ session, epoch: generation, visible: Boolean(visible), reuse });
      if (visible) {
        const notify = () => {
          if (epoch !== generation) return;
          presentedEpoch = generation;
          send(child, viewport, generation);
        };
        presented.then(notify, notify);
      } else presented.catch(() => {});
    }
    observe(measure, ['class', 'hidden', 'style', 'open', 'inert']);
    // Switch with the shell commit, ahead of the next geometry measurement.
    new MutationObserver(records => {
      if (records.some(({ target }) => target.matches?.('.app-shell, .web-surface'))) measure();
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    document.addEventListener('load', event => {
      const frame = event.target;
      if (!frame.matches?.('iframe[name^="cuberoot-mobile-tools"]')) return;
      if (!loadedFrames.has(frame)) { loadedFrames.add(frame); return; }
      if (reusableWindow !== frame.contentWindow) return;
      // A WindowProxy survives a new document. Reuse only within the same page.
      reusableViewport = undefined;
      reusableWindow = undefined;
      previous = undefined;
      measure();
    }, true);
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
  let serial = 0, revision = 0, previous, header, viewport, session, epoch = 0;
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
  // "light dark" advertises support for both. It does not mean dark is active.
  function usesDarkAppearance(style) {
    const theme = document.documentElement.dataset.theme;
    if (theme === 'light' || theme === 'dark') return theme === 'dark';
    const supported = style.colorScheme.split(/\s+/);
    if (supported.includes('dark') !== supported.includes('light')) return supported.includes('dark');
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }
  // The mobile app opts in from WebKit's isolated world. The Mac and
  // browser versions share the same navigation without this device action.
  const trackpad = globalThis.cubeRootTrackpadEnabled;
  const trackpadLabel = () => document.documentElement.lang.startsWith('zh') ? '触控板' : 'Trackpad';
  function isTools(element) {
    return ['tool','tools'].includes(element?.dataset?.homeSection) ||
      /^(工具|Tools)$/i.test(element?.getAttribute('aria-label') || element?.textContent.trim() || '');
  }
  function toolsOpen(header) {
    return ['tool','tools'].includes(header.dataset.flyoutSection) ||
      isTools(header.querySelector('.home-navigation-desktop [aria-expanded="true"]'));
  }
  function updateTrackpad(header) {
    if (!trackpad || !header) return;
    const page = header.closest('.landing-page');
    const section = page?.querySelector('#section-tool, #section-tools, .cards-section[aria-label="工具"], .cards-section[aria-label="Tools"]');
    const cards = section?.querySelector('.cards-container');
    if (cards) mountTrackpad(cards, header, false);
    const grid = header.querySelector('.home-navigation-flyout-grid') ?? header.querySelector('.home-navigation-flyout .home-navigation-card')?.parentElement;
    if (!grid) return;
    if (toolsOpen(header)) mountTrackpad(grid, header, true);
    else grid.querySelector('[data-trackpad]')?.remove();
  }
  function mountTrackpad(grid, header, flyout) {
    if (grid.querySelector('[data-trackpad]')) return;
    const item = document.createElement('button');
    item.type = 'button';
    item.dataset.trackpad = '';
    item.className = flyout ? 'home-navigation-card af-glass-surface' : 'landing-card tier-medium af-glass-surface';
    item.innerHTML = '<div class="landing-card-icon"><svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 15h20M12 15v5"/></svg></div><div class="landing-card-name"></div>';
    item.lastElementChild.textContent = trackpadLabel();
    item.addEventListener('click', event => {
      if (!event.isTrusted || !session || item.closest('[inert],[hidden]')) return;
      if (flyout) header.querySelector('.home-navigation-curtain')?.click();
      native.postMessage({ openTrackpad: true, session, epoch }).catch(() => {});
    });
    grid.prepend(item);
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
      if (trackpad && row.expanded && isTools(el)) {
        rows.push({ id:'cuberoot.home.trackpad', trackpad:true, child:true, label:trackpadLabel() });
      }
    }
    return { title: panel.closest('[role=dialog]').getAttribute('aria-label'), close, rows };
  }
  function showNative(visible) {
    if (!header || header.hasAttribute('data-apple-home-toolbar') === visible) return;
    header.toggleAttribute('data-apple-home-toolbar', visible);
  }
  // UIKit draws the controls. Glisse still owns layout, options and actions.
  const nativeSegments = globalThis.cubeRootCompetitionSegments === true;
  const segmentHosts = new Map();
  const segmentSize = nativeSegments && new ResizeObserver(() => schedule());
  const popup = '[data-site-surface="popover"],[role=menu],[role=listbox],[role=dialog],dialog[open],.comp-filters-panel,.comp-picker-popup';
  const symbols = { 'calendar-days': 'calendar', 'layout-grid': 'square.grid.2x2', list: 'list.bullet',
    earth: 'globe', 'image-down': 'photo', table: 'tablecells' };
  let retries = 0;
  function showSegments(visible) {
    for (const host of segmentHosts.values()) host.toggleAttribute('data-apple-segments', visible);
  }
  function segmentItem(button) {
    const image = button.querySelector('.site-segment-label[role=img]');
    const label = image?.getAttribute('aria-label') || button.textContent.trim();
    const icon = Array.from(image?.querySelector('svg')?.classList ?? []).find(c => c.startsWith('lucide-'));
    return { label, symbol: symbols[icon?.slice(7)] || '', disabled: button.matches(':disabled,[aria-disabled=true]') };
  }
  function competitionState() {
    const segments = [];
    const current = new Set();
    if (/^\/(?:zh\/|en\/)?wca\/comp(?:\/|$)/.test(location.pathname) && !document.hidden && window.visualViewport?.scale === 1) {
      // Only replace controls inside the topmost surface. Web popovers must
      // never end up underneath a UIKit control from the page behind them.
      const overlays = [...document.querySelectorAll(popup)].filter(el =>
        el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      const root = overlays.at(-1) ?? document.querySelector('.comp-globe-view') ?? document.querySelector('.calendar-page, .comp-detail-page');
      for (const host of root?.querySelectorAll('.segment-viewport') ?? []) {
        if (host.closest('[hidden],[inert]')) continue;
        const group = host.querySelector('[role=radiogroup]');
        if (!group) continue;
        const buttons = [...group.querySelectorAll('button[role=radio]')];
        const selected = buttons.findIndex(b => b.getAttribute('aria-checked') === 'true');
        const rect = group.getBoundingClientRect();
        const outer = host.getBoundingClientRect();
        if (selected < 0 || buttons.length < 2 || !outer.width || !rect.height) continue;
        const items = buttons.map(segmentItem);
        if (items.some(item => !item.label)) continue;
        const fixed = !!host.closest('.comp-globe-view,[role=dialog],dialog');
        const clip = host.closest('.ct-scroll')?.getBoundingClientRect();
        if (clip && (rect.top < clip.top || rect.bottom > clip.bottom)) continue;
        // Keep the host hit-testable to detect sticky headers and custom popups.
        const y = rect.top + rect.height / 2;
        if (y > 0 && y < innerHeight && [0.1, 0.5, 0.9].some(fraction => {
          const x = outer.left + outer.width * fraction;
          return x > 0 && x < innerWidth && !host.contains(document.elementFromPoint(x, y));
        })) continue;
        let id = ids.get(host);
        if (!id) { id = String(++serial); ids.set(host, id); }
        if (!segmentHosts.has(id)) {
          segmentHosts.set(id, host);
          segmentSize.observe(host);
          retries = 0;
        }
        current.add(id);
        segments.push({ id, items, selected, fixed, name: group.getAttribute('aria-label') || '',
          x: outer.x + (fixed ? 0 : scrollX), y: rect.y + (fixed ? 0 : scrollY),
          width: outer.width, height: rect.height, contentWidth: rect.width });
      }
    }
    for (const [id, host] of segmentHosts) {
      if (current.has(id)) continue;
      host.removeAttribute('data-apple-segments');
      segmentSize.unobserve(host);
      segmentHosts.delete(id);
    }
    if (!segments.length) return null;
    return { segments, dark: usesDarkAppearance(getComputedStyle(document.documentElement)),
      frameWidth: innerWidth, frameHeight: innerHeight, frameX: viewport.x, frameY: viewport.y };
  }
  if (nativeSegments) globalThis.cubeRootSelectCompetition = (id, index, label) => {
    const host = segmentHosts.get(id);
    if (!host?.isConnected || !host.hasAttribute('data-apple-segments') || host.closest('[inert]')) return;
    const button = host.querySelectorAll('button[role=radio]')[index];
    if (!button) return;
    const item = segmentItem(button);
    if (item.label === label && !item.disabled) button.click();
  };

  const style = document.createElement('style');
  style.textContent = '.home-navigation[data-apple-home-toolbar] > :is(.home-navigation-brand,.home-navigation-desktop,.landing-auth,.home-navigation-toggle,.home-navigation-surface){visibility:hidden;pointer-events:none}.settings-dialog-backdrop[data-apple-home-menu]{visibility:hidden;pointer-events:none}';
  if (nativeSegments) style.textContent += '.segment-viewport[data-apple-segments] > [role=radiogroup]{visibility:hidden}';
  function update() {
    // A parked Tools page retains its chosen renderer until it is shown again.
    if (!viewport) return;
    const next = document.querySelector('.landing-page > .home-navigation');
    if (header !== next) { showNative(false); header = next; }
    const home = /^\/(?:en\/?|zh\/?)?$/.test(location.pathname);
    if (home) updateTrackpad(header);
    const drawer = document.querySelector('.landing-page > .settings-dialog-backdrop .home-navigation-drawer');
    const dialog = drawer?.closest('[role=dialog]');
    const otherModal = Array.from(document.querySelectorAll('dialog[open], [aria-modal="true"]:not([hidden])'))
      .some(el => el !== dialog && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    const blocked = header?.inert || otherModal;
    const rect = header?.getBoundingClientRect();
    const headerStyle = header && getComputedStyle(header);
    const pinnedTop = header && Number.parseFloat(getComputedStyle(header.parentElement).paddingTop);
    // The landing page reserves the bar's safe inset in its top padding.
    // The header's box and sticky offset can both move during a scroll.
    const top = Number.isFinite(pinnedTop) ? pinnedTop : rect?.y;
    let state = null;
    controls = new Map();
    activeDrawer = null;
    if (home && viewport && !document.hidden && drawer && !otherModal && !header?.hasAttribute('data-drawer-closing')) {
      const menu = describeDrawer(drawer);
      if (menu) {
        activeDrawer = drawer;
        state = { menu, dark: usesDarkAppearance(getComputedStyle(drawer)) };
      }
    } else if (home && viewport && !document.hidden && !blocked && rect?.width && rect.height && Number.isFinite(top)) {
      const items = [];
      for (const el of header.querySelectorAll(selector)) {
        const item = describe(el);
        if (item) items.push({ ...item, section: Boolean(el.closest('.home-navigation-desktop')),
          leading: el.classList.contains('home-navigation-brand') });
      }
      if (items.length) state = { items, floating: header.hasAttribute('data-floating'),
        dark: usesDarkAppearance(headerStyle),
        x: viewport.x + rect.x, y: viewport.y + top, width: rect.width, height: rect.height, viewportHeight: viewport.height };
    }
    if (nativeSegments && (!home || segmentHosts.size)) {
      const segments = competitionState();
      if (segments) state = segments;
    }
    const key = JSON.stringify(state);
    if (key === previous) return;
    previous = key;
    const version = ++revision;
    const closing = drawer && header?.hasAttribute('data-drawer-closing');
    if (!state && !closing) showNative(false);
    if (!state?.segments) showSegments(false);
    if (!style.isConnected && document.head) document.head.append(style);
    native.postMessage({ ...(state ?? { clear: true }), session, epoch }).then(rendered => {
      if (version !== revision) return;
      if (closing) return;
      if (state?.segments) {
        showSegments(Boolean(rendered));
        // WebKit may create the frame's scroll view after the first layout.
        if (rendered) retries = 0;
        else if (++retries <= 5) setTimeout(() => {
          if (version === revision) { previous = undefined; schedule(); }
        }, 100);
        return;
      }
      showNative(Boolean(rendered && state));
      drawer?.closest('.settings-dialog-backdrop')?.toggleAttribute('data-apple-home-menu', Boolean(rendered && state?.menu));
    }).catch(() => { if (version === revision) {
      showSegments(false);
      showNative(false);
      previous = undefined;
    } });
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
    'aria-label', 'aria-expanded', 'aria-current', 'aria-disabled', 'data-drawer-closing', 'data-flyout-section', 'src', 'data-floating', 'data-theme',
    ...(nativeSegments ? ['aria-checked', 'data-overflow'] : [])]);
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.data?.type !== geometry) return;
    if (epoch !== event.data.epoch || session !== event.data.session) {
      epoch = event.data.epoch;
      session = event.data.session;
      revision++;
      retries = 0;
      previous = undefined;
    }
    viewport = event.data.viewport;
    if (!viewport) showSegments(false);
    update();
  });
  window.addEventListener('pagehide', () => {
    viewport = null;
    showSegments(false);
    previous = undefined;
    revision++;
    if (session) native.postMessage({ clear: true, session, epoch }).catch(() => {});
  });
  const measure = () => window.parent.postMessage({ type: request }, '*');
  window.addEventListener('pageshow', measure);
  document.addEventListener('load', schedule, true);
  measure();
})();
