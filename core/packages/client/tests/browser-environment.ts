// jsdom has no layout engine or system media preferences. Tests that exercise
// resizing or theme changes provide their own observable implementations.
if (typeof window !== 'undefined') {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.matchMedia ??= (media: string) => Object.assign(new EventTarget(), {
    matches: false, media, onchange: null, addListener() {}, removeListener() {},
  });
}
