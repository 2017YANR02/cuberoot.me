import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { DifficultyHost, NativeTimerMenu } from '@cuberoot/timer-ui';

const plugin = registerPlugin<{
  focusManualScrambleInput(): Promise<void>;
  // UIKit dismissal completes the Capacitor call without a payload.
  present(options: object): Promise<{ id: string } | undefined>;
  needsTouchAnchors(): Promise<{ needed: boolean }>;
  setTouchAnchors(options: { anchors: object[] }): Promise<void>;
  addListener(name: 'requestMenu', callback: (event: { key: number }) => void): Promise<PluginListenerHandle>;
}>('TimerMenu');

export const focusManualScrambleInput = () => plugin.focusManualScrambleInput();

// A deferred UIKit action needs an answer even if the JS click handler rejects
// the tap before calling presentTimerMenu (e.g. the timer started meanwhile).
let requestedAnchor: number | undefined;
const anchorKeys = new WeakMap<HTMLElement, number>();
const isDark = (element: HTMLElement) => getComputedStyle(element).getPropertyValue('--site-color-scheme').trim() === 'dark';

// UIKit on iOS 15–17.3 needs a real button under the finger before the touch begins.
export async function initializeTimerMenuAnchors() {
  if (!(await plugin.needsTouchAnchors()).needed) return;
  let nextKey = 0;
  let scheduled = false;
  let previous = '';
  const visible = new Map<number, HTMLButtonElement>();
  const sizes = new ResizeObserver(schedule);
  const observed = new Set<HTMLButtonElement>();

  function update() {
    scheduled = false;
    visible.clear();
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button.timer-native-menu-trigger'));
    for (const button of observed) {
      if (!buttons.includes(button)) { sizes.unobserve(button); observed.delete(button); }
    }
    const anchors = buttons.flatMap(button => {
      if (!observed.has(button)) { sizes.observe(button); observed.add(button); }
      const { x, y, width, height } = button.getBoundingClientRect();
      if (button.matches(':disabled') || button.closest('[inert]') || !width || !height || !button.contains(document.elementFromPoint(x + width / 2, y + height / 2))) return [];
      const key = anchorKeys.get(button) ?? ++nextKey;
      anchorKeys.set(button, key);
      visible.set(key, button);
      return [{ key, x, y, width, height, dark: isDark(button), label: button.getAttribute('aria-label') ?? button.textContent }];
    });
    const signature = JSON.stringify(anchors);
    if (signature !== previous) {
      previous = signature;
      void plugin.setTouchAnchors({ anchors });
    }
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }

  await plugin.addListener('requestMenu', ({ key }) => {
    const button = visible.get(key);
    requestedAnchor = key;
    try {
      if (button?.isConnected && !button.disabled) button.click();
    } finally {
      if (requestedAnchor === key) {
        requestedAnchor = undefined;
        void plugin.present({ key, groups: [] });
      }
    }
  });
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true,
    attributeFilter: ['class', 'disabled', 'hidden', 'inert', 'data-timer-hide-ui', 'data-use-top-bar', 'style', 'open', 'data-theme', 'aria-label'] });
  window.addEventListener('scroll', schedule, true);
  window.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  document.addEventListener('transitionend', schedule);
  schedule();
}

export const presentTimerMenu: NativeTimerMenu = async (anchor, config) => {
  if (!anchor.isConnected) return;
  const rect = anchor.getBoundingClientRect();
  const key = anchorKeys.get(anchor);
  if (requestedAnchor === key) requestedAnchor = undefined;
  const result = await plugin.present({ key, groups: config.groups, selected: config.selected, orderInput: config.orderInput,
    dark: isDark(anchor),
    x: rect.x, y: rect.y, width: rect.width, height: rect.height });
  return result?.id;
};

const difficulty = registerPlugin<{
  update(config: object): Promise<void>;
  dismiss(config: { session: string }): Promise<void>;
  addListener(name: string, callback: Parameters<DifficultyHost['listen']>[0]): ReturnType<DifficultyHost['listen']>;
}>('TimerDifficulty');
export const nativeDifficulty: DifficultyHost = {
  update: config => difficulty.update(config),
  dismiss: session => difficulty.dismiss({ session }),
  listen: callback => difficulty.addListener('change', callback),
};
