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

  // "timer", "trainer", "signin" and "appearance" are local to the app, "competitions" accepts WCA
  // competition pages, and "all" includes other pages using the versioned model.
  const scope = new Set((globalThis.cubeRootSegmentScope ?? '').split('+'));
  const appearanceRoot = '.app-shell--appearance .app-appearance-settings';
  const appearanceSelector = appearanceRoot + ' :is([data-cr-segments],[data-cr-menu],[data-cr-toggle])';
  const segmentAttributes = ['data-discrete-transition', 'data-cr-menu', 'data-cr-toggle', 'data-cr-segments', 'aria-checked', 'data-overflow', 'aria-hidden', 'disabled', 'data-theme'];
  function createSegments(local, schedule, invalidate) {
    const competitionPage = () => !local && /^\/(?:zh\/|en\/)?wca\/comp(?:\/|$)/.test(location.pathname);
    document.addEventListener('cuberoot:segments:v1', event => {
      if (local || scope.has('all') || competitionPage()) event.preventDefault();
    });
    const appearance = local && scope.has('appearance');
    if (appearance) document.addEventListener('cuberoot:appearance-menu:v1', event => {
      if (event.target.closest(appearanceRoot)) event.preventDefault();
    });
    const segmentHosts = new Map();
    const segmentSize = new ResizeObserver(schedule);
    const style = document.createElement('style');
    style.textContent = '[data-apple-segments] > :first-child{visibility:hidden}';
    const popup = '[data-site-surface="popover"],[role=menu],[role=listbox],[role=dialog],dialog[open],.comp-filters-panel,.comp-picker-popup';
    const symbols = { monitor: 'display', moon: 'moon', sun: 'sun.max', 'calendar-days': 'calendar', 'layout-grid': 'square.grid.2x2', list: 'list.bullet',
      earth: 'globe', 'image-down': 'photo', table: 'tablecells' };
    const ids = new WeakMap();
    let serial = 0;
    function showSegments(visible) {
      if (visible && !style.isConnected && document.head) document.head.append(style);
      for (const host of segmentHosts.values()) host.toggleAttribute('data-apple-segments', visible);
    }

    // The App and website ship independently. Only pre-v1 competition pages
    // need the old DOM adapter. Never infer controls on other unmarked pages.
    function legacySegments(group) {
      const buttons = [...group.querySelectorAll('button[role=radio]')];
      const items = buttons.map(button => {
        const image = button.querySelector('.site-segment-label[role=img]');
        const label = image?.getAttribute('aria-label') || button.textContent.trim();
        const icon = Array.from(image?.querySelector('svg')?.classList ?? []).find(c => c.startsWith('lucide-'));
        return { key: label, label, icon: icon?.slice(7) || '', disabled: button.matches(':disabled,[aria-disabled=true]') };
      });
      return { items, selected: buttons.findIndex(b => b.getAttribute('aria-checked') === 'true'),
        name: group.getAttribute('aria-label') || '' };
    }
    function segmentModel(host) {
      if (appearance && host.dataset.crToggle !== undefined) {
        const toggle = host.querySelector('[role=switch]:enabled');
        if (!toggle) return;
        return { kind: 'toggle', selected: Number(host.dataset.crToggle === 'true'),
          name: toggle.getAttribute('aria-label') || '', items: [{ key: 'off' }, { key: 'on' }] };
      }
      const menu = appearance && host.dataset.crMenu !== undefined;
      const raw = menu ? host.dataset.crMenu : host.dataset.crSegments;
      let model;
      if (raw === undefined) {
        const group = competitionPage() && host.querySelector('[role=radiogroup]');
        if (!group) return;
        model = legacySegments(group);
      } else {
        if (raw === 'web') return;
        try { model = JSON.parse(raw); } catch { return; }
      }
      // Only send well-formed, bounded data from the page to UIKit.
      if (!Array.isArray(model?.items) || model.items.length < 2 || model.items.length > 32 ||
          !Number.isInteger(model.selected) || !model.items[model.selected] || typeof model.name !== 'string' || model.name.length > 256 ||
          !model.items.every(item => typeof item?.key === 'string' && item.key.length <= 512 &&
            typeof item.icon === 'string' && typeof item.label === 'string' &&
            item.label && item.label.length <= 128 && typeof item.disabled === 'boolean')) return;
      const items = model.items.map(({ key, label, icon, disabled, swatch }) => {
        if (menu && swatch === 'var(--accent)') swatch = getComputedStyle(host).getPropertyValue('--accent').trim();
        const color = menu && typeof swatch === 'string' && /^#[0-9a-f]{6}$/i.test(swatch) ? { tint: swatch.slice(1).match(/../g).map(hex => parseInt(hex, 16)) } : {};
        return { key, label, disabled, symbol: Object.hasOwn(symbols, icon) ? symbols[icon] : '', ...color };
      });
      return { items, selected: model.selected, name: model.name, ...(menu && { kind: 'menu' }) };
    }

    function segmentState(active, viewport, localSelector) {
      if (!active && !segmentHosts.size) return null;
      const segments = [];
      const settings = localSelector === appearanceSelector;
      let clipBox;
      const current = new Set();
      const competition = competitionPage();
      if (active && (local || scope.has('all') || competition) && !document.hidden && window.visualViewport?.scale === 1) {
        const overlays = [...document.querySelectorAll(popup)].filter(el =>
          el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
        const root = overlays.at(-1) ?? document;
        const selector = localSelector ?? (competition ? '[data-cr-segments],.segment-viewport' : '[data-cr-segments]');
        for (const host of root.querySelectorAll(selector)) {
          if (host.closest('[hidden],[inert],fieldset:disabled,[aria-hidden=true]')) continue;
          const group = host.firstElementChild;
          const model = group && segmentModel(host);
          if (!model) continue;
          const rect = group.getBoundingClientRect();
          const outer = host.getBoundingClientRect();
          if (!outer.width || !rect.height) continue;
          // Fixed surfaces and nested scrollers use client coordinates. Normal
          // document rows move with the native frame during momentum and bounce.
          let fixed = local, clipped = false, scrollBox;
          for (let parent = host.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
            const style = getComputedStyle(parent);
            if (style.position === 'fixed' || style.position === 'sticky') fixed = true;
            if (style.overflowY !== 'visible' && parent.scrollHeight > parent.clientHeight) {
              const clip = parent.getBoundingClientRect();
              if (settings && parent.matches('.app-appearance-settings-scroll')) {
                // Clip the native layer at the header, including during a drag.
                clipBox = { x: clip.x, y: clip.y, width: clip.width, height: clip.height };
                clipped = rect.bottom <= clip.top || rect.top >= clip.bottom;
              } else clipped = rect.top < clip.top || rect.bottom > clip.bottom;
              fixed = true;
              if (clipped) break;
              // Use the nearest scrolling panel, never the page behind a dialog.
              if (!scrollBox && /^(auto|scroll)$/.test(style.overflowY)) {
                scrollBox = { x: clip.x + (viewport?.x ?? 0), y: clip.y + (viewport?.y ?? 0),
                  width: clip.width, height: clip.height };
              }
            }
          }
          if (clipped || (fixed && (rect.bottom <= 0 || rect.top >= innerHeight))) continue;
          // Dialog transforms can finish without a resize or DOM mutation.
          // Leave the web control in place until the panel settles.
          if (host.closest('[role=dialog],dialog')?.getAnimations?.().some(a => a.playState === 'running')) {
            schedule();
            continue;
          }
          // Keep the host hit-testable to detect sticky headers and custom popups.
          const y = clipBox
            ? (Math.max(rect.top, clipBox.y) + Math.min(rect.bottom, clipBox.y + clipBox.height)) / 2
            : rect.top + rect.height / 2;
          // WebKit hit-tests the snapshot instead of the settings rows during
          // a theme transition. Keep native controls until live hit-testing resumes.
          const snapshot = settings && document.documentElement.dataset.discreteTransition === 'appearance';
          if (!snapshot && y > 0 && y < innerHeight && [0.1, 0.5, 0.9].some(fraction => {
            const x = outer.left + outer.width * fraction;
            return x > 0 && x < innerWidth && !host.contains(document.elementFromPoint(x, y));
          })) continue;
          let id = ids.get(host);
          if (!id) { id = String(++serial); ids.set(host, id); }
          if (!segmentHosts.has(id)) {
            segmentHosts.set(id, host);
            segmentSize.observe(host);
          }
          current.add(id);
          segments.push({ id, ...model, fixed, ...(scrollBox && { scrollBox }),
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
      return { segments, ...(clipBox && { clipBox }), dark: usesDarkAppearance(getComputedStyle(document.documentElement)),
        frameWidth: innerWidth, frameHeight: innerHeight, frameX: viewport?.x ?? 0, frameY: viewport?.y ?? 0 };
    }
    globalThis.cubeRootSelectSegment = (id, index, key) => {
      const host = segmentHosts.get(id);
      if (!host?.isConnected || !host.hasAttribute('data-apple-segments')) return;
      // Re-read before dispatch. React may replace the choices during a gesture.
      const model = segmentModel(host);
      const item = model?.items[index];
      if (item && item.key === key && !item.disabled && !host.closest('[inert],fieldset:disabled')) {
        if (model.kind === 'menu') host.dispatchEvent(new CustomEvent('cuberoot:appearance-choice', { detail: key }));
        else if (model.kind === 'toggle') {
          if (index !== model.selected) host.querySelector('[role=switch]:enabled')?.click();
        } else {
          const button = host.querySelectorAll('button')[index];
          if (button && !button.matches(':disabled,[aria-disabled=true]')) button.click();
        }
      }
      // A controlled page may decline the change. Restore its actual value.
      invalidate();
    };
    return { measure: segmentState, show: showSegments };
  }

  if (window === window.top) {
    const session = crypto.getRandomValues(new Uint32Array(4)).join('-');
    const loadedFrames = new WeakSet();
    const timerEnabled = scope.has('timer') || scope.has('all');
    // AppKit opts into the draw settings only. UIKit already owns the full timer.
    const trainerSelector = '.trainer-draw-mode > [data-cr-segments]';
    const trainerEnabled = scope.has('trainer');
    const signInEnabled = scope.has('signin') || scope.has('all');
    const appearanceEnabled = scope.has('appearance');
    const signInSelector = '.app-shell--account .installed-account-signin .auth-channel-switch[data-cr-segments]';
    const localSegments = (timerEnabled || trainerEnabled || signInEnabled || appearanceEnabled) &&
      createSegments(true, () => schedule(), () => { previous = undefined; schedule(); });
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
    // Parked surfaces retain their dimensions and may share a frame name.
    // Only the foreground document can own UIKit controls.
    const surfaceFrame = '.web-surface:not([hidden]):not([inert]) > iframe:not([hidden]):not([inert]):not([aria-hidden="true"])';
    const activeFrame = () => document.querySelector(surfaceFrame);
    function measure(force = false) {
      const frame = activeFrame();
      const rect = frame?.getBoundingClientRect();
      const visible = rect?.width > 0 && rect.height > 0 && !document.hidden &&
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + Math.min(rect.height / 2, 30)) === frame;
      // The native toolbar is outside the scroller. Use the iframe's layout
      // position, which does not follow the web view's elastic scroll offset.
      const viewport = visible ? { x: rect.x, y: layoutTop(frame), width: rect.width, height: innerHeight } : null;
      // Keep native rows inside the current surface. Parked frames and unrelated
      // segmented controls must never take over the sign-in switch.
      const signIn = !visible && signInEnabled && document.querySelector(signInSelector);
      const timer = !visible && (timerEnabled || trainerEnabled) && document.querySelector('[data-cr-segments]') && document.querySelector(
        ':is(.app-shell--timer,.app-shell--history):not(.is-solving):not([data-timer-hide-ui])');
      const appearance = !visible && appearanceEnabled && document.querySelector(appearanceRoot);
      const rows = localSegments && localSegments.measure(signIn || appearance || timer, null,
        signIn ? signInSelector : appearance ? appearanceSelector : timerEnabled ? undefined : trainerSelector);
      const key = JSON.stringify(rows || viewport);
      const child = frame?.contentWindow;
      if (!force && previous === key && lastWindow === child) return;
      if (force && previous === key && lastWindow === child) {
        if (!viewport || presentedEpoch === epoch) send(child, viewport, epoch);
        return;
      }
      const switching = visible && lastWindow && lastWindow !== child;
      const generation = ++epoch;
      if (lastWindow && lastWindow !== child) send(lastWindow, null, generation);
      lastWindow = child;
      previous = key;
      const reuse = Boolean(visible && key === reusableViewport && child === reusableWindow);
      if (visible) { reusableViewport = key; reusableWindow = child; }
      else send(child, null, generation);
      const presented = native.postMessage({ session, epoch: generation, visible: Boolean(visible), reuse, ...rows });
      if (rows) {
        presented.then(ok => {
          if (epoch === generation) localSegments.show(Boolean(ok));
        }).catch(() => {
          if (epoch === generation) { localSegments.show(false); previous = undefined; }
        });
        return;
      }
      if (visible) {
        const notify = () => {
          if (epoch !== generation) return;
          presentedEpoch = generation;
          send(child, viewport, generation);
        };
        // Both documents can occupy identical bounds. Wait for the visibility
        // change to paint before UIKit matches a scroller by those bounds.
        const ready = switching ? () => requestAnimationFrame(() => requestAnimationFrame(notify)) : notify;
        presented.then(ready, ready);
      } else presented.catch(() => {});
    }
    const schedule = observe(measure, ['class', 'hidden', 'style', 'open', 'inert', 'aria-hidden', 'data-timer-hide-ui',
      ...(localSegments ? segmentAttributes : [])]);
    // Switch with the shell commit, ahead of the next geometry measurement.
    new MutationObserver(records => {
      // Only a web surface commit needs the synchronous pass. Shell class changes such as
      // `is-solving` toggle on every solve and can wait for the frame-throttled measurement.
      if (records.some(({ target }) => target.matches?.('.web-surface'))) measure();
      else if (records.some(({ target }) => target.matches?.('.app-shell'))) schedule();
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    document.addEventListener('load', event => {
      const frame = event.target;
      if (!frame.matches?.('.web-surface > iframe')) return;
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
          event.source === activeFrame()?.contentWindow) measure(true);
    });
    measure();
    return;
  }

  if (location.origin !== site || window.parent !== window.top) return;
  const selector = ':scope > .home-navigation-brand, :scope > .home-navigation-desktop button, :scope > .landing-auth :is(a,button), :scope > .home-navigation-toggle';
  const ids = new WeakMap();
  let serial = 0, revision = 0, previous, header, viewport, session, epoch = 0;
  let controls = new Map();
  let activeDrawer;
  function describe(el, { drawer = false } = {}) {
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
    // Toolbar symbols inherit the system contrast over the scrolling content.
    const color = drawer && svg ? getComputedStyle(svg).color : undefined;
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
    const close = describe(panel.querySelector('.home-navigation-drawer-toggle'), { drawer: true });
    if (!close) return null;
    const rows = [];
    const candidates = '.home-navigation-submenu-toggle,.home-navigation-submenu-links :is(button,a),.home-navigation-drawer-actions :is(a,button,[role="link"])';
    for (const el of panel.querySelectorAll(candidates)) {
      const row = describe(el, { drawer: true });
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
  const style = document.createElement('style');
  style.textContent = '.home-navigation[data-apple-home-toolbar] > :is(.home-navigation-brand,.home-navigation-desktop,.landing-auth,.home-navigation-toggle,.home-navigation-surface){visibility:hidden;pointer-events:none}.settings-dialog-backdrop[data-apple-home-menu]{visibility:hidden;pointer-events:none}';
  let retries = 0;
  const webSegments = (scope.has('competitions') || scope.has('all')) &&
    createSegments(false, () => schedule(), () => { previous = undefined; schedule(); });
  function update() {
    // A parked page retains its chosen renderer until it is shown again.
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
      if (items.length) state = { items,
        dark: usesDarkAppearance(headerStyle),
        x: viewport.x + rect.x, y: viewport.y + top, width: rect.width, height: rect.height, viewportHeight: viewport.height };
    }
    if (webSegments) {
      const segments = webSegments.measure(!home, viewport);
      if (segments) state = segments;
      else retries = 0;
    }
    const key = JSON.stringify(state);
    if (key === previous) return;
    previous = key;
    const version = ++revision;
    const closing = drawer && header?.hasAttribute('data-drawer-closing');
    if (!state && !closing) showNative(false);
    if (!state?.segments && webSegments) webSegments.show(false);
    if (!style.isConnected && document.head) document.head.append(style);
    native.postMessage({ ...(state ?? { clear: true }), session, epoch }).then(rendered => {
      if (version !== revision) return;
      if (closing) return;
      if (state?.segments) {
        webSegments.show(Boolean(rendered));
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
      if (webSegments) webSegments.show(false);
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
    'aria-label', 'aria-expanded', 'aria-current', 'aria-disabled', 'data-drawer-closing', 'data-flyout-section', 'src', 'data-theme',
    ...(webSegments ? segmentAttributes : [])]);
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
    if (!viewport && webSegments) webSegments.show(false);
    update();
  });
  window.addEventListener('pagehide', () => {
    viewport = null;
    if (webSegments) webSegments.show(false);
    previous = undefined;
    revision++;
    if (session) native.postMessage({ clear: true, session, epoch }).catch(() => {});
  });
  const measure = () => window.parent.postMessage({ type: request }, '*');
  window.addEventListener('pageshow', measure);
  document.addEventListener('load', schedule, true);
  measure();
})();
