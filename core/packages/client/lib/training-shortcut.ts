// Global shortcuts must not act on the trainer behind a dialog or focused control.
export function allowsTrainingShortcut(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return false;
  if (event.target instanceof Element && event.target.closest(
    'button, a, input, textarea, select, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="switch"], [role="combobox"], [role="listbox"], [role="menu"], [role="dialog"]',
  )) return false;
  return !document.querySelector('dialog[open], [aria-modal="true"]:not([hidden], [aria-hidden="true"], dialog:not([open]))');
}
