import { PCFShadowMap, WebGLRenderer, ImageLoader, SRGBColorSpace } from 'three';
import { buildScene, defaultPitch, studioGeometry } from './scene';
import { paint } from './rig';
import coat from '../../public/deskpet/rootbeast/coat.png';

export const ready = new ImageLoader().loadAsync(coat.src).then(image => {
  paint.colorSpace = SRGBColorSpace;
  paint.anisotropy = 4;
  paint.image = image;
  paint.needsUpdate = true;
});

export type Clip = { id: string; durationMs: number; poster: number };
export type Player = {
  control: (pause: boolean, at?: number) => void;
  time: () => number;
  orbit: (x: number, y: number) => void;
  reset: () => void;
  snapshot: () => Promise<Blob>;
  dispose: () => void;
};

// Reuse the studio across detail changes. Each view takes ownership of its completed
// GPU frame, with no pixel readback or 2D compositing.
function studio() {
  const output = new OffscreenCanvas(1, 1);
  const attributes = { alpha: true, antialias: true };
  const context = output.getContext('webgl2', attributes);
  if (!context) throw new Error('WebGL2 unavailable');
  const renderer = new WebGLRenderer({ canvas: output, context, ...attributes });
  renderer.shadowMap.type = PCFShadowMap;
  return { renderer, output };
}

let shared: ReturnType<typeof studio> | undefined;
let clients = 0;
let release: number | undefined;

export function attach(canvas: HTMLCanvasElement, clip: Clip, detail: boolean, still: boolean, target?: { x: number; y: number }): Player {
  const screen = canvas.getContext('bitmaprenderer');
  if (!screen) throw new Error('Bitmap presentation is unavailable');
  // If context creation fails, the host can play the transparent film without
  // allocating the scene's meshes and materials.
  const { renderer, output } = shared ??= studio();
  const view = buildScene(clip.id, detail);
  const portrait = detail && clip.id === 'idle';
  window.clearTimeout(release);
  clients++;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = still || reduced.matches;
  let elapsed = paused ? clip.poster * clip.durationMs : 0;
  let start = performance.now() - elapsed;
  let last = 0, frame = 0, yaw = 0, pitch = defaultPitch, size = 0;

  const gaze = target && { x: 0, y: 0 };
  function render() {
    if (target && gaze) {
      gaze.x += (target.x - gaze.x) * .32;
      gaze.y += (target.y - gaze.y) * .32;
    }
    view.pose(elapsed / clip.durationMs, yaw, target ? .155 : pitch, gaze);
    if (output.width !== size || output.height !== canvas.height) renderer.setSize(size, canvas.height, false);
    renderer.shadowMap.enabled = detail;
    renderer.render(view.scene, view.camera);
    screen!.transferFromImageBitmap(output.transferToImageBitmap());
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (!detail && now - last < 1000 / 30 - 1) return;
    last = now;
    // Search and onboarding can hide the whole desktop pet without changing its pose.
    if (target && canvas.checkVisibility && !canvas.checkVisibility({ visibilityProperty: true })) return;
    elapsed = Math.max(0, now - start) % clip.durationMs;
    render();
  }
  function control(pause: boolean, at = elapsed) {
    cancelAnimationFrame(frame);
    elapsed = at;
    paused = pause;
    start = performance.now() - elapsed;
    render();
    if (!paused) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const css = portrait ? canvas.clientWidth : Math.min(canvas.clientWidth, canvas.clientHeight);
    const edge = Math.max(1, Math.round(css * Math.min(2.5, window.devicePixelRatio || 1)));
    const next = detail ? Math.max(960, edge) : Math.min(768, Math.ceil(edge / 32) * 32);
    if (next === size) return;
    size = next;
    canvas.width = size;
    canvas.height = portrait ? Math.round(size * 9 / 16) : size;
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if (!paused) frame = requestAnimationFrame(tick);
  function motion() {
    control(still || reduced.matches, reduced.matches ? clip.poster * clip.durationMs : elapsed);
  }
  if (!detail && !still) reduced.addEventListener('change', motion);
  return {
    time: () => elapsed,
    control,
    orbit(dx, dy) {
      yaw += dx * 2 * Math.PI;
      pitch = Math.max(.025, Math.min(1.29, pitch + dy * Math.PI));
      render();
    },
    reset() { yaw = 0; pitch = defaultPitch; render(); },
    snapshot: () => new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Empty frame')), 'image/png');
    }),
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener('change', motion);
      view.dispose();
      if (--clients === 0) {
        release = window.setTimeout(() => {
          for (const g of studioGeometry) g.dispose();
          paint.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
          shared = undefined;
        }, 1000);
      }
    },
  };
}
