// ArkWeb can keep the previous canvas's GPU viewport after a context switch,
// even though WebGL reports the correct per-context rectangle. Three.js caches
// unchanged viewports, so replay the requested rectangle at the start of a pass.
(() => {
  const proto = globalThis.WebGL2RenderingContext?.prototype;
  if (!proto) return;
  const clear = proto.clear;
  proto.clear = function (mask) {
    if (mask & this.COLOR_BUFFER_BIT) {
      const rect = this.getParameter(this.VIEWPORT);
      // Preserve subviews and render targets. A lost context can return null.
      if (rect) this.viewport(rect[0], rect[1], rect[2], rect[3]);
    }
    return clear.call(this, mask);
  };
})();
