import { retailBox } from '@/lib/wca-hardware/kits';
import type { FactoryChoice } from '../factorySelection';
import { createGan16Pack } from './pack';
import { createCarton } from './pack/carton';
import { assemble } from './pack/collection';
import { expose } from './pack/illustration';
import { retailPlan } from './pack/plan';
import { createSampleCube } from './sampleCube';
import type { createStudio } from './studio';

type Studio = ReturnType<typeof createStudio>;

export function drawCover(studio: Studio, choice: FactoryChoice) {
  const { scene, camera, renderer } = studio;
  const spec = retailBox(choice);
  if (!spec) {
    const pack = createGan16Pack(choice.edition.id, { closedOnly: true });
    try {
      scene.add(pack.root);
      const cy = pack.size.y / 2;
      const upright = pack.size.y < 2;
      if (upright) pack.root.rotation.x = Math.PI / 2;
      camera.position.set(-.42, .34, 1).normalize().multiplyScalar(upright ? 5.65 : 7.14);
      if (upright) camera.position.z += cy;
      else camera.position.y += cy;
      camera.lookAt(0, upright ? 0 : cy, upright ? cy : 0);
      renderer.render(scene, camera);
    } finally {
      pack.root.removeFromParent();
      pack.dispose();
    }
    return;
  }
  // In a multi-window display both the puzzle and its separate charger
  // show through the film. Share the player's actual closed tray pose.
  const gift = spec.presentation && createSampleCube(choice, () => {});
  const kit = gift && assemble(choice, spec, retailPlan(spec), gift.root);
  const pack = kit?.carton ?? createCarton(choice, spec, true);
  const root = kit?.root ?? pack.root;
  const { width, depth, height, slotX, slotZ } = pack.size;
  const display = spec.clearShell || spec.aperture || spec.box === 'window';
  const sample = gift ?? (pack.ink || display ? createSampleCube(choice, () => {}) : undefined);
  let photo: ReturnType<typeof expose>;
  try {
    if (sample) {
      photo = expose(studio, sample, choice, pack, spec, true);
      if (kit) kit.pose(0);
      else if (display) {
        if (spec.clearShell) sample.displayPose();
        pack.root.add(sample.root);
        sample.root.position.set(slotX, height - (choice.product.event === 'clock' ? .179 : .552), slotZ);
        if (choice.product.event === 'clock') sample.root.rotation.x = -Math.PI / 2;
      }
    }
    scene.add(root);
    const size = Math.max((width + .32 * height + .17 * depth) / camera.aspect, depth + .53 * height + .17 * width);
    if (pack.header) pack.stand(root, 1);
    const y = pack.header ? (depth + pack.header) * .46 : height / 2;
    if (pack.header) camera.position.set(.4, .29, 1);
    else camera.position.set(.31, 1, .38);
    camera.position.normalize().multiplyScalar((size + pack.header) * 2.57);
    camera.position.y += y;
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
  } finally {
    sample?.dispose();
    photo?.dispose();
    root.removeFromParent();
    (kit ?? pack).dispose();
  }
}
