import { bindTrackpadZoom, isTrackpadSwipe, wheelZoomFactor } from '@/lib/cube-trackpad';
import type World from './world';

export const MIN_VIEW_SCALE = 0.3;

/** Practice, in-place lessons and the grip atlas all use World.resize().
 * Its framing changes with the puzzle and when the forearms are visible.
 * Read the projected extent at the puzzle centre instead of assuming 3×3. */
export function bindWorldZoom(
  host: HTMLElement,
  world: World,
  options: {
    locked?: () => boolean;
    touching?: () => boolean;
    orbit?: (dx: number, dy: number) => void;
    onZoom?: () => void;
  } = {},
) {
  const zoom = (factor: number, point: { clientX?: number; clientY?: number }) => {
    const previous = world.scale;
    const scale = Math.max(MIN_VIEW_SCALE, previous * factor);
    if (!Number.isFinite(scale) || scale === previous) return;
    // An explicit pan lock still permits a centred trackpad pinch.
    if (!options.locked?.() && point.clientX != null && point.clientY != null) {
      const rect = host.getBoundingClientRect();
      const projection = world.camera.projectionMatrix.elements;
      // Some native gestures omit the cursor or report an off-canvas origin.
      if (rect.width && rect.height && projection[0] && projection[5]
        && point.clientX >= rect.left && point.clientX <= rect.right
        && point.clientY >= rect.top && point.clientY <= rect.bottom) {
        const x = (point.clientX - rect.left) * 2 / rect.width - 1;
        const y = 1 - (point.clientY - rect.top) * 2 / rect.height;
        const shift = world.camera.position.z * (1 - previous / scale);
        world.panX += x * shift / projection[0];
        world.panY += y * shift / projection[5];
      }
    }
    world.scale = scale;
    world.resize();
    options.onZoom?.();
  };
  return bindTrackpadZoom(host, (factor, point) => {
    if (!options.touching?.()) zoom(factor, point);
  }, event => {
    // A vertical pixel wheel has no reliable device identifier. In particular,
    // standard WheelEvents need not carry WebKit's legacy wheelDeltaY.
    // Tiny lateral drift during a vertical stroke is still a zoom.
    if (Math.abs(event.deltaX) > .18 * Math.abs(event.deltaY) && isTrackpadSwipe(event)) {
      event.preventDefault();
      const orbit = options.orbit ?? world.controller.onOrbit;
      orbit?.(-event.deltaX, -event.deltaY);
      return;
    }
    if (options.locked?.() || !event.deltaY) return;
    event.preventDefault();
    zoom(wheelZoomFactor(event), event);
  });
}
