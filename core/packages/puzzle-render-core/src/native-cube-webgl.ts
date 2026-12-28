import { createLiveTurnVoice, type TurnVoice } from './engine/nxn/turn-voice';
import { AmbientLight, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { liveSpeedCubeOptions, setSpeedCube } from './engine/nxn/speedCube';
import { SIZE } from './engine/define';
import tweener from './engine/tweener';
import { createNativeCubeScene } from './native-cube-scene';
import type { NativeCubeCanvas, NativeCubeWebgl, NativeCubeWebglOptions } from './native-cube-webgl-contract';

/** Draws the same NxN scene on a native, WebGL2-capable canvas. */
export function createNativeCubeWebgl(
  canvas: NativeCubeCanvas,
  width: number,
  height: number,
  pixelRatio = 1,
  onUnavailable?: (error: unknown) => void,
  options?: NativeCubeWebglOptions,
): NativeCubeWebgl | null {
  let renderer: WebGLRenderer | undefined;
  let engine: ReturnType<typeof createNativeCubeScene> | undefined;
  let restoreTweenClock: (() => void) | undefined;
  let pending: ReturnType<typeof setTimeout> | number | undefined;
  let disposed = false;
  let voice: TurnVoice | undefined;
  let audio: BaseAudioContext | undefined;
  function disconnectVoice() {
    try { voice?.disconnect(); } catch { /* The host may already be closed. */ }
    voice = undefined;
  }
  const useCanvasFrame = typeof canvas.requestAnimationFrame === 'function' && typeof canvas.cancelAnimationFrame === 'function';
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (pending !== undefined) {
      if (useCanvasFrame) canvas.cancelAnimationFrame!(pending as number);
      else clearTimeout(pending);
    }
    disconnectVoice();
    restoreTweenClock?.();
    if (engine) setSpeedCube(engine.cube, null);
    engine?.dispose();
    // Three tears down its unused browser clock after releasing GPU resources.
    try { renderer?.dispose(); } catch (error) {
      if (typeof self !== 'undefined' && typeof self?.cancelAnimationFrame === 'function') throw error;
    }
  }
  try {
    const context = canvas.getContext('webgl2') as WebGL2RenderingContext | null;
    if (typeof context?.createVertexArray !== 'function') return null;
    // The injected context already renders into the native canvas. The browser
    // host facade supplies dimensions and event hooks without global DOM shims.
    const rendererCanvas = {
      get width() { return canvas.width; },
      set width(value: number) { canvas.width = value; },
      get height() { return canvas.height; },
      set height(value: number) { canvas.height = value; },
      addEventListener() {},
      removeEventListener() {},
    } as unknown as HTMLCanvasElement;
    renderer = new WebGLRenderer({ canvas: rendererCanvas, context, alpha: true, antialias: true });
    renderer.setClearColor(0, 0);
    const cube = engine = createNativeCubeScene(options?.solverBackdrop);
    let previous = 0;
    if (options?.turnAudio) cube.cube.callbacks.push(() => {
      try { voice?.finish(); } catch { disconnectVoice(); }
    });
    const speed = liveSpeedCubeOptions(options?.deviceName, options?.finish);
    if (speed) setSpeedCube(cube.cube, speed);
    const wasPaused = tweener.paused;
    tweener.paused = true;
    restoreTweenClock = () => { tweener.paused = wasPaused; };
    const world = new Scene();
    const light = new DirectionalLight(0xffffff, Math.PI * 0.4);
    light.position.set(SIZE, SIZE * 3, SIZE * 2);
    world.add(cube.root, new AmbientLight(0xffffff, Math.PI * 0.75), light);
    const camera = new PerspectiveCamera(50, 1, 1, SIZE * 32);
    camera.position.z = SIZE * 15;
    const draw = () => {
      pending = undefined;
      if (disposed) return;
      try {
        if (context.isContextLost()) throw new Error('Native cube canvas context lost');
        const now = Date.now();
        if (options?.turnAudio) {
          try {
            const next = options.turnAudio() as BaseAudioContext | undefined;
            if (next !== audio) {
              disconnectVoice();
              audio = next;
              if (next) voice = createLiveTurnVoice(next);
            }
            // Sample the initial target too, in case one frame consumes the turn.
            voice?.frame(cube.cube, 0);
          } catch { disconnectVoice(); }
        }
        const active = cube.tick(now);
        try { voice?.frame(cube.cube, previous ? now - previous : 16); }
        catch { disconnectVoice(); }
        previous = now;
        renderer!.render(world, camera);
        if (active) invalidate();
      } catch (error) {
        dispose();
        onUnavailable?.(error);
      }
    };
    function invalidate() {
      if (disposed || pending !== undefined) return;
      pending = useCanvasFrame ? canvas.requestAnimationFrame!(draw) : setTimeout(draw, 16);
    }
    function resize(nextWidth: number, nextHeight: number, rate = pixelRatio) {
      if (disposed) return;
      const w = Math.max(1, nextWidth), h = Math.max(1, nextHeight);
      renderer!.setPixelRatio(Math.max(1, rate));
      renderer!.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = 2 * Math.atan(h / Math.min(w, h) / 5) * 180 / Math.PI;
      camera.updateProjectionMatrix();
      invalidate();
    }
    resize(width, height);
    function update(apply: () => void) {
      if (disposed) return;
      apply();
      invalidate();
    }
    return {
      reset(facelets) { update(() => { voice?.reset(); cube.reset(facelets); }); },
      move(token, facelets, timestamp) { update(() => cube.move(token, facelets, timestamp, Date.now())); },
      gyro(pose) { update(() => cube.gyro(pose)); },
      pose(pose) { update(() => cube.pose(pose)); },
      resetOrientation(pose) { update(() => cube.resetOrientation(pose)); },
      orbit(dx, dy) { update(() => cube.orbit(dx, dy)); },
      setStickering(mask) { update(() => cube.setStickering(mask)); },
      replaySetup(algorithm) { update(() => { voice?.reset(); cube.replaySetup(algorithm); }); },
      replayMove(token, durationTicks) { update(() => cube.replayMove(token, durationTicks)); },
      resize, dispose,
    };
  } catch (error) {
    dispose();
    onUnavailable?.(error);
    return null;
  }
}
