// Ported from huazhechen/cuber (MIT) — src/vue/Viewport/toucher.ts
import { TouchAction } from "./engine/nxn/controller";

export default class Toucher {
  dom!: HTMLElement;
  callback!: (action: TouchAction) => void;
  target: EventTarget | null = null;
  last: Touch | null = null;

  init(dom: HTMLElement, callback: (action: TouchAction) => void): void {
    this.dom = dom;
    this.callback = callback;
    // Keep the canvas in document order. Touch events stay on their initial
    // target until release, so only the canvas needs a non-passive listener.
    dom.tabIndex = 0;
    dom.addEventListener("touchstart", this.touch, { passive: false });
    dom.addEventListener("touchmove", this.touch, { passive: false });
    dom.addEventListener("touchend", this.touch, { passive: false });
    dom.addEventListener("touchcancel", this.touch, { passive: false });
    document.addEventListener("mousedown", this.mouse);
    document.addEventListener("mousemove", this.mouse);
    document.addEventListener("mouseup", this.mouse);
  }

  destroy(): void {
    this.dom.removeEventListener("touchstart", this.touch);
    this.dom.removeEventListener("touchmove", this.touch);
    this.dom.removeEventListener("touchend", this.touch);
    this.dom.removeEventListener("touchcancel", this.touch);
    document.removeEventListener("mousedown", this.mouse);
    document.removeEventListener("mousemove", this.mouse);
    document.removeEventListener("mouseup", this.mouse);
  }

  mouse = (event: MouseEvent): boolean => {
    if (event.type === "mousedown") {
      this.target = event.target;
    }
    if (this.target !== this.dom) {
      return true;
    }
    this.dom.focus();
    const rect = this.dom.getBoundingClientRect();
    const action = new TouchAction(
      event.type,
      event.clientX - rect.left,
      event.clientY - rect.top,
      event.shiftKey,
      event.button,
      event.altKey,
    );
    this.callback(action);
    if (event.cancelable) event.preventDefault();
    if (event.type === "mouseup") {
      this.target = null;
    }
    return false;
  };

  touch = (event: TouchEvent): boolean => {
    const first = event.changedTouches[0];
    if (!first) return false;
    if (event.type === "touchstart") {
      this.target = event.target;
      if (this.last) {
        const action = new TouchAction(
          "touchcancel",
          this.last.clientX - this.dom.getBoundingClientRect().left,
          this.last.clientY - this.dom.getBoundingClientRect().top
        );
        this.callback(action);
      }
      this.last = first;
    }
    if (this.target !== this.dom || this.last?.identifier != first.identifier) {
      return false;
    }
    this.dom.focus();
    const action = new TouchAction(
      event.type,
      first.clientX - this.dom.getBoundingClientRect().left,
      first.clientY - this.dom.getBoundingClientRect().top,
      event.shiftKey,
    );
    this.callback(action);
    if (event.cancelable) event.preventDefault();
    if (event.type === "touchend" || event.type === "touchcancel") {
      this.last = null;
      this.target = null;
    }
    return true;
  };
}
