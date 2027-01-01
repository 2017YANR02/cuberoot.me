// TwistyPlayer replaces a root’s stylesheet list as well as mutating it in place.
export function installShadowStylesheets() {
  const sheets = new WeakMap<ShadowRoot, CSSStyleSheet[]>();
  Object.defineProperty(ShadowRoot.prototype, 'adoptedStyleSheets', {
    configurable: true,
    get(this: ShadowRoot) {
      if (!sheets.has(this)) sheets.set(this, []);
      return sheets.get(this)!;
    },
    set(this: ShadowRoot, value: CSSStyleSheet[]) {
      sheets.set(this, Array.from(value));
    },
  });
}
