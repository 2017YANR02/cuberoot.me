import type { DifficultyHost, NativeTimerMenu, TimerMenuChoice, TimerWcaSourceConfigProps } from '@cuberoot/timer-ui';

type Bridge = { postMessage(body: string): Promise<string | null> };
const selector = '.timer-solo-topbar .shell-topbar-left button:is(.solver-light-trigger, .timer-solo-control, .shell-device-center-trigger, .timer-native-menu-trigger, .timer-scramble-source-trigger, .timer-difficulty-trigger)';
const position = (element: HTMLElement) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
};
const dark = () => getComputedStyle(document.documentElement).getPropertyValue('--site-color-scheme').trim() === 'dark';

// The shared toolbar owns layout, availability and actions. Keep its anchors
// measurable for dialogs but expose only the AppKit buttons to the user.
function mountButtons(send: (message: object) => Promise<unknown>) {
  const sheet = document.createElement('style');
  sheet.textContent = '[data-mac-timer-anchor] { opacity: 0 !important; }';
  document.head.append(sheet);
  const keys = new WeakMap<HTMLButtonElement, number>();
  const original = new Map<HTMLButtonElement, { tab: string | null; hidden: string | null }>();
  const visible = new Map<number, HTMLButtonElement>();
  const observed = new Set<HTMLButtonElement>();
  const sizes = new ResizeObserver(schedule);
  let next = 0, frame = 0, revision = 0;
  let previous = '';
  const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const tints = new Map<string, number[]>();
  function color(value: string) {
    const cached = tints.get(value);
    if (cached) return cached;
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = value;
    pixel.fillRect(0, 0, 1, 1);
    const rgba = Array.from(pixel.getImageData(0, 0, 1, 1).data);
    if (tints.size > 64) tints.clear();
    tints.set(value, rgba);
    return rgba;
  }
  function release(button: HTMLButtonElement) {
    const saved = original.get(button);
    if (!saved) return;
    const { tab, hidden } = saved;
    if (tab === null) button.removeAttribute('tabindex');
    else button.setAttribute('tabindex', tab);
    if (hidden === null) button.removeAttribute('aria-hidden');
    else button.setAttribute('aria-hidden', hidden);
    button.removeAttribute('data-mac-timer-anchor');
    original.delete(button);
  }
  function update() {
    frame = 0;
    const buttons = new Set(document.querySelectorAll<HTMLButtonElement>(selector));
    for (const button of observed) if (!buttons.has(button)) {
      sizes.unobserve(button);
      observed.delete(button);
    }
    visible.clear();
    const items = [];
    for (const button of buttons) {
      if (!observed.has(button)) { sizes.observe(button); observed.add(button); }
      const rect = position(button);
      const { x, y, width, height } = rect;
      if (!width || !height || button.closest('[inert], [hidden], [data-timer-hide-ui]')
          || !button.contains(document.elementFromPoint(x + width / 2, y + height / 2))) continue;
      const key = keys.get(button) ?? ++next;
      keys.set(button, key);
      const icon = button.querySelector('svg');
      const title = button.textContent?.trim() ?? '';
      if (!icon && !title) continue;
      visible.set(key, button);
      const style = getComputedStyle(icon ?? button);
      items.push({ key, frame: rect, title, label: button.getAttribute('aria-label') || title,
        svg: icon?.outerHTML, tint: color(style.color), size: parseFloat(style.fontSize),
        disabled: button.disabled, expanded: button.getAttribute('aria-expanded') === 'true' });
    }
    for (const button of original.keys()) if (!visible.has(keys.get(button)!)) release(button);
    const state = { kind: 'toolbar', items, viewportHeight: innerHeight, dark: dark() };
    const signature = JSON.stringify(state);
    if (signature === previous) return;
    previous = signature;
    const pending = ++revision;
    void send(state).then(() => {
      if (revision !== pending) return;
      for (const button of visible.values()) if (!original.has(button)) {
        original.set(button, { tab: button.getAttribute('tabindex'), hidden: button.getAttribute('aria-hidden') });
        button.setAttribute('data-mac-timer-anchor', '');
        button.setAttribute('aria-hidden', 'true');
        button.tabIndex = -1;
      }
    }).catch(() => {
      if (revision !== pending) return;
      previous = '';
      for (const button of original.keys()) release(button);
    });
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('cuberoot:timer-control', event => {
    const button = visible.get((event as CustomEvent).detail);
    if (button?.isConnected && !button.disabled && !button.closest('[inert]')) button.click();
  });
  // Clock digits can change every frame. Only text inside the toolbar
  // changes its buttons. Also watch mounted dialogs and shell visibility.
  new MutationObserver(records => {
    if (records.some(({ type, target }) => type !== 'characterData' || target.parentElement?.closest('.timer-solo-topbar'))) schedule();
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ['class', 'disabled', 'hidden', 'inert', 'data-timer-hide-ui', 'data-use-top-bar',
      'style', 'open', 'data-theme', 'aria-label', 'aria-expanded', 'data-lit', 'data-active'] });
  window.addEventListener('scroll', schedule, true);
  window.addEventListener('resize', schedule);
  window.addEventListener('transitionend', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  schedule();
}

export function macTimerControls() {
  const bridge = (window as Window & { webkit?: { messageHandlers?: { cubeRootTimer?: Bridge } } }).webkit?.messageHandlers?.cubeRootTimer;
  if (!bridge) return {};
  const send = (message: object) => bridge.postMessage(JSON.stringify({ viewportHeight: innerHeight, ...message }));
  mountButtons(send);
  const nativeTimerEventMenu: NativeTimerMenu = async (anchor, config) => {
    const icons: Record<string, string> = {};
    const names = new Set<string>();
    function collect(item: TimerMenuChoice) {
      if (item.iconClass) names.add(item.iconClass);
      item.children?.forEach(collect);
    }
    config.groups.forEach(group => group.items.forEach(collect));
    if ([...names].some(name => !name.startsWith('device-'))) {
      const { SVG_BY_KEY } = await import('@cuberoot/event-icon/maps');
      for (const name of names) if (SVG_BY_KEY[name]) icons[name] = SVG_BY_KEY[name];
    }
    if (!anchor.isConnected || anchor.matches(':disabled')) return;
    return await send({ kind: 'menu', ...position(anchor), ...config, dark: dark(), icons }) ?? undefined;
  };
  const nativeDifficulty: DifficultyHost = {
    async update(config) { await send({ kind: 'difficulty', ...config }); },
    async dismiss(session) { await send({ kind: 'dismiss', session }); },
    async listen(callback) {
      const listener = (event: Event) => callback((event as CustomEvent).detail);
      window.addEventListener('cuberoot:timer-difficulty', listener);
      return { remove: async () => window.removeEventListener('cuberoot:timer-difficulty', listener) };
    },
  };
  const nativeCompetitionPicker: NonNullable<TimerWcaSourceConfigProps['nativePicker']> = (anchor, act) => {
    const session = crypto.randomUUID();
    const listener = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail.session === session) act(detail.action, detail.value ?? '');
    };
    window.addEventListener('cuberoot:timer-competition', listener);
    let previous = '';
    return {
      update(competition) {
        const message = { kind: 'competition', session, ...position(anchor), dark: dark(), competition };
        const signature = JSON.stringify(message);
        if (signature === previous) return;
        previous = signature;
        void send(message).catch(() => act('cancel', ''));
      },
      dismiss() {
        window.removeEventListener('cuberoot:timer-competition', listener);
        void send({ kind: 'dismiss', session });
      },
    };
  };
  return { nativeTimerEventMenu, nativeDifficulty, nativeCompetitionPicker };
}
