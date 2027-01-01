const overlays = 'dialog[open], [role="dialog"], [role="alertdialog"], [role="menu"], [aria-modal="true"], .fc-export-menu';

// Focus can remain on the opener (or body) while a portal is visible.
export function allowsVideoShortcut(event: KeyboardEvent | WheelEvent, cutHistory = false, player?: HTMLElement | null) {
  if (event.defaultPrevented || event.altKey) return false;
  if ('isComposing' in event && (event.isComposing || event.keyCode === 229)) return false;
  if ((event.ctrlKey || event.metaKey) && !(cutHistory && 'key' in event &&
      event.key.toLowerCase() === 'z' && event.ctrlKey !== event.metaKey)) return false;
  if (event.target instanceof Element && event.target.closest(
    'textarea, select, input:not([type="range"]), [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"]'
  )) return false;
  // A player hosted by a dialog still owns playback keys. Nested dialogs and menus block them.
  const tools = player ?? document.querySelector('.video-tools-page.frame-count-page:not([hidden])');
  const host = tools?.closest('dialog[open], [role="dialog"]');
  return !Array.from(document.querySelectorAll(overlays)).some(el =>
    el !== host && !el.closest('[hidden], [inert], [aria-hidden="true"], dialog:not([open])'));
}

export const PLAY_PAUSE_KEYS = [' ', 'K'] as const;
export const FRAME_STEPS = new Map([
  ['q', -10], ['a', -1], [',', -1],
  ['e', 10], ['d', 1], ['.', 1],
]);

export function shortcutKey(e: KeyboardEvent) {
  if (e.key === '。' || e.key === '．') return '.';
  if (e.key === '，') return ',';
  return e.key.toLowerCase();
}

export function frameShortcutKey(e: KeyboardEvent, cutting: boolean, reviewPlayer?: HTMLElement | null) {
  if (!allowsVideoShortcut(e, false, reviewPlayer)) return;
  const key = shortcutKey(e);
  const playback = PLAY_PAUSE_KEYS.some(binding => binding.toLowerCase() === key);
  // CutPanel owns editing. Only playback and stepping are shared between modes.
  if (!playback && !FRAME_STEPS.has(key)) {
    if (cutting || (reviewPlayer && key !== 'l' && key !== 'c')) return;
  }
  if (e.target instanceof HTMLInputElement && !playback && !FRAME_STEPS.has(key) && key !== 'm') return;
  if (key === ' ' && e.target instanceof Element && e.target.closest('button, [role="button"], [role="tab"]')) return;
  return key;
}
