import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { createSampleCube } from '../sampleCube';
import { drawField, installed, magnetSites, type Circuit } from './field';
import { turn } from './motion';
import type { Pair, Trial } from './protocol';
import { drawWindow } from './window';

function specimen(initial: Trial, invalidate: () => void, plainCaps: boolean) {
  const model = createSampleCube(initial.choice, invalidate, plainCaps);
  const scene = new Scene();
  scene.add(model.root);
  let choice = initial.choice;
  let active: Trial | undefined;
  let gears = false;
  let stroke: ReturnType<typeof turn> | undefined;
  let field: Circuit | undefined;
  let sites: ReturnType<typeof magnetSites> | undefined;
  return {
    scene,
    update(t: Trial, ms: number, scale: number, circuit?: Circuit, expose = false) {
      model.root.scale.setScalar(scale);
      if (t !== active || gears !== expose) {
        stroke?.dispose();
        stroke = undefined;
        if (choice !== t.choice || gears !== expose) {
          gears = expose;
          model.configure(t.choice, 0, false, gears ? 'gears' : undefined);
          choice = t.choice;
          sites = undefined;
        }
        stroke = turn(model.cube, t);
        active = t;
      }
      stroke!.seek(ms);
      if (!circuit || circuit === 'range' || !installed(choice, circuit)) return;
      if (!sites || circuit !== field) {
        field = circuit;
        sites = magnetSites(model.root, circuit, choice);
      }
      return sites;
    },
    dispose() {
      stroke?.dispose();
      model.dispose();
    },
  };
}

/** A single WebGL context and camera render two independently timed
 * instances. No global animation loop or scene owned by the player. */
export function createStage(host: HTMLElement, plainCaps = false) {
  const canvas = document.createElement('canvas');
  const overlay = document.createElement('canvas');
  const options = { antialias: true, alpha: true, stencil: true };
  const context = canvas.getContext('webgl2', options);
  if (!context || !('texStorage2D' in context) || context.isContextLost()) return;
  const gl = context;
  const renderer = new WebGLRenderer({ ...options, canvas, context: gl });
  renderer.setScissorTest(true);
  const pen = overlay.getContext('2d');
  const camera = new PerspectiveCamera(28, 1, .1, 20);
  const samples: ReturnType<typeof specimen>[] = [];
  let trials: Pair<Trial> | undefined;
  let ms = 0, frame = 0;
  let gears = false;
  let field: Circuit | undefined;
  function draw() {
    const width = host.clientWidth, height = host.clientHeight;
    if (!trials || !width || !height || gl.isContextLost()) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(width * ratio / 2), h = Math.round(height * ratio);
    if (w * 2 !== canvas.width || h !== canvas.height) {
      renderer.setSize(w * 2, h, false);
      overlay.width = w * 2;
      overlay.height = h;
    }
    const diagram = !!field && !!pen;
    const stacked = diagram && w < h * 1.28;
    const viewportWidth = diagram && !stacked ? Math.round(w * .5) : w;
    const viewportHeight = stacked ? Math.round(h * .56) : h;
    const event = trials[0].choice.product.event;
    const clock = event === 'clock', pyra = event === 'pyram', minx = event === 'minx';
    if (clock) camera.position.set(0, 0, 4.8);
    else if (pyra) camera.position.set(1.8, .7, 6).setLength(4.8);
    else camera.position.set(3.35, 3.25, 5.8).setLength(4.8);
    camera.lookAt(0, 0, 0);
    const radius = clock ? .6 : pyra ? .69 : minx ? .678 : .886;
    const sizes = trials.map(t => t.choice.hardware.mm ?? 0);
    const largest = Math.max(...sizes);
    camera.aspect = viewportWidth / viewportHeight;
    camera.fov = 360 / Math.PI * Math.atan(radius / (camera.position.length() * Math.min(1, camera.aspect)));
    camera.updateProjectionMatrix();
    pen?.clearRect(0, 0, w * 2, h);
    renderer.setScissor(0, 0, w * 2, h);
    if (diagram) renderer.clear();
    for (let i = 0; i < 2; i++) {
      const sample = samples[i] ??= specimen(trials[i], invalidate, plainCaps);
      const scale = sizes[i] && largest ? sizes[i] / largest : 1;
      const sites = sample.update(trials[i], ms, scale, field, gears);
      const x = i * w, y = h - viewportHeight;
      renderer.setViewport(x, y, viewportWidth, viewportHeight);
      renderer.setScissor(x, y, viewportWidth, viewportHeight);
      renderer.render(sample.scene, camera);
      if (field && pen && (sites || field === 'range')) {
        pen.save();
        pen.translate(i * w, 0);
        pen.scale(ratio, ratio);
        if (field === 'range') {
          drawWindow(pen, trials[i], ms, w / ratio, h / ratio, viewportWidth / ratio, viewportHeight / ratio);
        } else if (sites) {
          const hw = trials[i].choice.hardware;
          drawField(pen, camera, w / ratio, h / ratio, field, sites, hw.controls.magnet ? hw.magnet : 2,
            viewportWidth / ratio, viewportHeight / ratio);
        }
        pen.restore();
      }
    }
  }

  function invalidate() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
  }
  host.append(canvas, overlay);
  const observer = new ResizeObserver(invalidate);
  observer.observe(host);
  canvas.addEventListener('webglcontextrestored', invalidate);
  return {
    show(pair: Pair<Trial>, time: number, circuit?: Circuit, expose = false) {
      trials = pair;
      gears = expose;
      ms = time;
      field = circuit;
      draw();
    },
    dispose() {
      observer.disconnect();
      canvas.removeEventListener('webglcontextrestored', invalidate);
      cancelAnimationFrame(frame);
      samples.forEach(sample => sample.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      overlay.remove();
    },
  };
}
