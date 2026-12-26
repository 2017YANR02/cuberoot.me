// Standalone pages and both public App frames share the same hit targets.
export const competitionWaterPages = '.calendar-page,.comp-detail-page';

export const waterGesture = {
  holdMs: 500,
  dragThreshold: 10,
  pages: '.landing-page,' + competitionWaterPages,
  controls: 'a,button,input,textarea,select,label,summary,video,audio,table,canvas,[contenteditable],[role="button"],[role="link"],[role="search"],[role="textbox"],[role="combobox"],.landing-page [data-site-surface="panel"],[role="dialog"],[role="menu"],[role="tablist"],.card,.landing-card,.comp-card,.appearance-menu,.maplibregl-map',
};

export const waterGestureEvent = 'cuberoot:mobile:water-gesture';
export type WaterGesture = { clientX: number; clientY: number; pointerType: string; hold: boolean };

/** Called only for the active public frame after the shell checks source and origin. */
export function forwardWaterGesture(frame: HTMLIFrameElement, data: Record<string, unknown>) {
  const { u, v, pointerType, hold } = data;
  if (typeof u !== 'number' || !(u >= 0 && u <= 1) || typeof v !== 'number' || !(v >= 0 && v <= 1)
    || (pointerType !== 'touch' && pointerType !== 'pen' && pointerType !== 'mouse') || typeof hold !== 'boolean') return;
  const canvas = frame.closest('.app-shell')?.querySelector(':scope > canvas.home-scene[data-scene="tide"]');
  if (!canvas || frame.closest('[hidden],[inert],[aria-hidden="true"]')) return;
  const { left, top, width, height } = frame.getBoundingClientRect();
  if (!width || !height) return;
  canvas.dispatchEvent(new CustomEvent<WaterGesture>(waterGestureEvent, {
    detail: { clientX: left + u * width, clientY: top + v * height, pointerType, hold },
  }));
}
