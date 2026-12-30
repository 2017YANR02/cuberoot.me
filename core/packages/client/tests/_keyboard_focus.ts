// jsdom dispatches key events but doesn't move focus for Tab.
export function tabTo(element: HTMLElement) {
  const doc = element.ownerDocument;
  const key = { key: 'Tab', bubbles: true, cancelable: true };
  (doc.activeElement ?? doc.body).dispatchEvent(new KeyboardEvent('keydown', key));
  element.focus();
  element.dispatchEvent(new KeyboardEvent('keyup', key));
}
