import { createSceneGL } from './home-scene-gl';
import { createSceneRenderer, type SceneMessage } from './home-scene-renderer';

let render: ReturnType<typeof createSceneRenderer> | undefined;

// A lost context or a driver-specific shader failure should only replace
// the decoration, never surface as a failed page bootstrap.
function fallback() {
  render?.({ type: 'pause' });
  render = undefined;
  self.postMessage('fallback');
}

self.onmessage = ({ data }: MessageEvent<SceneMessage>) => {
  try {
    if (data.type === 'init') {
      const gl = data.demo ? null : data.canvas.getContext('webgl2', { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
      if (gl) data.canvas.addEventListener('webglcontextlost', fallback);
      const ctx = gl ? createSceneGL(gl) : data.canvas.getContext('2d');
      if (!ctx || typeof requestAnimationFrame !== 'function') return fallback();
      if (!gl && !data.demo) self.postMessage('software');
      render = createSceneRenderer(ctx);
    } else {
      render?.(data);
    }
  } catch {
    fallback();
  }
};
