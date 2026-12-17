import * as T from 'three';
import type { BoxSpec } from '@/lib/wca-hardware/kits/types';
import type { FactoryChoice } from '../../factorySelection';
import type { createStudio } from '../studio';
import type { createSampleCube } from '../sampleCube';
import type { Carton } from './carton';
import { artStyle } from './art';

// Make a still of a lifted U layer using copies of the instance matrices.
// Each mould has its own basis. Locate the centre of each piece in world
// space before lifting it so that the cap, edges and corners stay together.
function raisedTop(root: T.Group, gap: number) {
  const still = new T.Group();
  const pose = new T.Matrix4(), center = new T.Vector3();
  root.updateMatrixWorld(true);
  root.getObjectByName('SpeedCube')?.traverseVisible(node => {
    if (!(node instanceof T.InstancedMesh)) return;
    const part = node.clone(false);
    const homes = part.geometry.getAttribute('bodyInfo');
    for (let i = 0; i < part.count; i++) {
      node.getMatrixAt(i, pose);
      pose.premultiply(node.matrixWorld);
      const above = homes && center.fromBufferAttribute(homes, i).applyMatrix4(pose).y > .17;
      pose.elements[13] += above ? gap / 2 : -gap / 2;
      part.setMatrixAt(i, pose);
    }
    part.matrix.identity();
    part.matrixAutoUpdate = false;
    part.computeBoundingBox();
    still.add(part);
  });
  return still;
}

// A single off-screen exposure, using the actual edition. No request for
// external pack photographs and no canvas readback or second WebGL context.
export function expose(studio: ReturnType<typeof createStudio>, sample: ReturnType<typeof createSampleCube>,
  choice: FactoryChoice, carton: Carton, spec: BoxSpec, thumbnail = false) {
  if (!carton.ink) return;
  const { renderer, scene } = studio;
  const stage = new T.Scene();
  const { root } = sample;
  const saved = root.parent;
  const pose = root.quaternion.clone();
  const previous = renderer.getRenderTarget();
  const edge = thumbnail ? 256 : 768;
  const plate = new T.WebGLRenderTarget(edge, edge, { samples: 2, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20);
  const structure = artStyle(choice, spec) === 'structure';
  const model = choice.product.id;
  const raised = model === '333-aolong-v6' && ['20m', 'magnetic-uv'].includes(choice.edition.id);
  const v11 = model.startsWith('333-weilong-v11');
  const estar = model === 'sq1-estar' && 'puzzleType' in sample.cube && sample.cube.puzzleType === 'sq1' ? sample.cube : undefined;
  const basic = v11 && choice.edition.id === 'magnetic';
  const maglev = v11 && choice.edition.id === '20m';
  const shadow = renderer.shadowMap.enabled;
  stage.environment = scene.environment;
  stage.environmentIntensity = v11 ? .21 : .31;
  stage.add(new T.HemisphereLight(0xf4fbff, 0xb1cdeb, .82));
  const key = new T.DirectionalLight(0xfffaff, 1.64);
  key.position.set(2, 5, v11 ? -4 : 4);
  stage.add(key);
  const flat = choice.product.event === 'clock';
  if (flat) camera.position.set(.16, .21, 5);
  else if (estar) {
    camera.position.set(-2.76, 2.53, -3.71);
    camera.up.set(.16, 1, .23);
  } else if (model === '222-gan251-ui' || model === '444-gan460-v2') {
    camera.position.set(0, 5, .002);
    if (model === '222-gan251-ui') camera.up.set(-1, 0, -1);
  } else if (model === '444-mgc4-elite') {
    camera.position.set(1.97, 3.52, -2.88);
    camera.up.set(1, -.24, 0);
  } else if (model === '444-jinghong') {
    camera.position.set(1.98, 4.2, -2.19);
    camera.up.set(.31, 1, .72);
  } else if (model === '222-weipo-v5' || model === '222-weipo-v5-ai') {
    camera.position.set(-3, 3.38, 3.21);
  } else if (model === '333-aolong-v6') {
    if (choice.edition.id === 'magnetic') {
      camera.position.set(0, 5, -.42);
      camera.up.set(-1, 0, .15);
    } else if (choice.edition.id === '8m') {
      camera.position.set(3.1, 3.9, -3.4);
      camera.up.set(1, -.26, 0);
    } else {
      camera.position.set(3, 3.64, -3);
      if (choice.edition.id === '20m-nano') camera.up.set(.32, 1, 0);
    }
  } else if (model === '333-super-weilong-v2') {
    camera.position.set(0, 5, .001);
    camera.up.set(-1, 0, 1);
  } else if (v11) {
    if (basic) camera.position.set(0, 5, .024);
    else if (maglev) camera.position.set(2.72, 4.03, -1.88);
    else if (choice.edition.id === '8m') camera.position.set(3.54, 3.42, -3.57);
    else camera.position.set(3.46, 2.52, -3.31);
    camera.up.set(basic ? -1 : maglev ? -.36 : 0, 1, basic ? 1 : maglev ? -.61 : 0);
  } else camera.position.set(3, 2.61, 4);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  stage.add(root);
  root.quaternion.identity();
  let still: T.Group | undefined;
  try {
    if (estar) {
      // Both cartons depict the black-top puzzle, with the equator offset.
      // Only pose the isolated print specimen for the off-screen exposure.
      if (choice.edition.id === 'uv-yellow') {
        sample.configure({ ...choice, hardware: { ...choice.hardware, edition: 'uv' } });
      }
      estar.applyMoveSilent({ kind: 'turn', top: 1, bot: -1 });
    } else if (raised) {
      still = raisedTop(root, choice.edition.id === '20m' ? .24 : .42);
      stage.remove(root);
      stage.add(still);
    } else if (structure) sample.configure(choice, model === '222-gan251-ui' ? .69 : basic ? .27 : maglev ? .41 : .31, true);
    const bounds = new T.Box3().setFromObject(still ?? root);
    let radius = 0;
    const point = new T.Vector3();
    for (let i = 0; i < 8; i++) {
      point.set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y,
        i & 4 ? bounds.max.z : bounds.min.z).applyMatrix4(camera.matrixWorldInverse);
      radius = Math.max(radius, Math.abs(point.x), Math.abs(point.y));
    }
    camera.zoom = .994 / radius;
    camera.updateProjectionMatrix();
    renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(plate);
    renderer.render(stage, camera);
    carton.print(plate.texture);
  } catch (error) {
    plate.dispose();
    throw error;
  } finally {
    renderer.setRenderTarget(previous);
    renderer.shadowMap.enabled = shadow;
    if (still) {
      for (const part of still.children) if (part instanceof T.InstancedMesh) part.dispose();
    } else if (estar) {
      estar.reset();
      sample.configure(choice);
    } else if (structure) sample.configure(choice);
    root.quaternion.copy(pose);
    root.removeFromParent();
    if (saved) saved.add(root);
    key.dispose();
    stage.clear();
  }
  return plate;
}
