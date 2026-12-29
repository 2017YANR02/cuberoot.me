import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createSampleCube } from '../../sim/experience/sampleCube';
import { createStudio } from '../../sim/experience/studio';
import { resetFactory, selectFactory } from '../../sim/factorySelection';
import type { Entry } from './collection';

export function specimen({ product, edition }: Entry, draw: () => void) {
  const choice = selectFactory([product], product.event, {
    ...resetFactory, hardware: product.id, edition: edition.id, film: null,
  });
  if (!choice || choice.edition.id !== edition.id) throw new Error('Unavailable edition');
  return createSampleCube(choice, draw);
}

// The journal and the non-interactive shelf open a standalone viewer.
export function mountExhibit(host: HTMLElement) {
  const canvas = document.createElement('canvas');
  const studio = createStudio(canvas, false);
  const { camera, renderer, scene } = studio;
  renderer.setSize(720, 720, false);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  const draw = () => renderer.render(scene, camera);
  controls.addEventListener('change', draw);
  host.appendChild(canvas);
  let model: ReturnType<typeof createSampleCube> | undefined;
  return {
    show(item: Entry) {
      model?.dispose();
      model = specimen(item, draw);
      scene.add(model.root);
      const kind = item.product.event;
      if (kind === 'clock') camera.position.set(.42, .35, 5);
      else if (kind === 'pyram') camera.position.set(1.5, 1, 6);
      else camera.position.set(3.6, 3.35, 5.8);
      const radius = kind === 'clock' ? .61 : kind === 'pyram' ? .67 : kind === 'minx' || kind === 'fto' ? .64 : .86;
      camera.position.setLength(4.8);
      camera.fov = 360 / Math.PI * Math.atan(radius / 4.8);
      camera.updateProjectionMatrix();
      controls.update();
      controls.saveState();
      draw();
    },
    reset: () => controls.reset(),
    dispose() {
      controls.dispose();
      model?.dispose();
      canvas.remove();
      studio.dispose();
    },
  };
}
