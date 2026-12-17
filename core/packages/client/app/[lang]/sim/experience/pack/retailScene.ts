import * as T from 'three';
import type { BoxSpec } from '@/lib/wca-hardware/kits/types';
import type { FactoryChoice } from '../../factorySelection';
import { fitViewport, frameAt, frameCamera, type Orbit } from '../framing';
import type { DetailPose } from '../inspection';
import { createSampleCube } from '../sampleCube';
import { createStudio } from '../studio';
import { inspection, shots } from './angles';
import { assemble } from './collection';
import { expose } from './illustration';
import type { RetailPlan } from './plan';

export function createRetailScene(canvas: HTMLCanvasElement, choice: FactoryChoice,
  invalidate: () => void, spec: BoxSpec, plan: RetailPlan, plainCaps: boolean) {
  const studio = createStudio(canvas, true);
  const { renderer, scene, camera } = studio;
  const sample = createSampleCube(choice, invalidate, plainCaps);
  const display = spec.clearShell && sample.displayPose();
  const objects = assemble(choice, spec, plan, sample.root);
  const { root, carton, parts, puzzle } = objects;
  const plate = expose(studio, sample, choice, carton, spec);
  scene.add(root);
  sample.root.traverse(node => {
    if (node instanceof T.Mesh && !node.material.transparent && node.material.colorWrite) node.castShadow = true;
  });
  const ground = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .117, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.005;
  ground.receiveShadow = true;
  const bounce = new T.DirectionalLight(0xf4f7ff, 0);
  bounce.position.set(-2.2, -5, 1.5);
  scene.add(ground, bounce);
  const aim = new T.Vector3();
  let path = shots(objects, plan);
  const ray = new T.Raycaster();
  const pickable = [carton.base, carton.cover, ...parts.map(o => o.root), puzzle];
  const ids = new Map<T.Object3D, string>(pickable.map(o => [o, carton.hinged && (o === carton.base || o === carton.cover)
    ? 'carton' : o.name]));

  function render(seconds: number, orbit: Orbit, focus: string, detail: DetailPose) {
    const t = focus === 'kit' ? plan.layTime : seconds;
    const closeup = !!focus && focus !== 'kit';
    // Turn the tips upright while the puzzle is in the air, before it
    // lands. In the tray the tetrahedron still occupies alternating corners.
    if (display) display(closeup ? 1 : T.MathUtils.smoothstep(t, plan.lift + .54, plan.settle - .18));
    let elevation: number;
    if (closeup) {
      objects.inspect(focus, detail.open, detail.flip);
      elevation = frameCamera(camera, aim, orbit, ...inspection(objects, focus, aim));
    } else {
      objects.pose(t);
      const [, x, y, z, yaw, pitch, width, height] = frameAt(t, path);
      aim.set(x, y, z);
      elevation = frameCamera(camera, aim, orbit, yaw, pitch, width, height);
    }
    bounce.intensity = 2.1 * T.MathUtils.smoothstep(-elevation, .08, 1.42);
    ground.visible = !closeup && elevation > 0;
    ground.material.opacity = .12 - .086 * T.MathUtils.smoothstep(t, plan.pickEnd, plan.duration);
    renderer.render(scene, camera);
  }
  function pickAt(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x, y), camera);
    // Pick each physical cluster, including tiny parts and open sockets.
    const hit = ray.intersectObjects(pickable.filter(o => o.visible && o.parent?.visible), true)
      .find(({ object }) => {
        for (let node: T.Object3D | null = object; node; node = node.parent) {
          if (!node.visible) return false;
        }
        return true;
      });
    for (let o: T.Object3D | null = hit?.object ?? null; o; o = o.parent) {
      if (ids.has(o)) return ids.get(o)!;
    }
    const pad = .04;
    const box = new T.Box3();
    for (const item of parts) {
      if (item.root.visible && ray.ray.intersectsBox(box.setFromObject(item.root).expandByScalar(pad))) return item.part.id;
    }
    return '';
  }
  function resize(w: number, h: number) {
    fitViewport(renderer, camera, w, h);
    objects.layout(camera.aspect);
    path = shots(objects, plan);
  }
  function dispose() {
    sample.dispose();
    objects.dispose();
    plate?.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
    bounce.dispose();
    studio.dispose();
  }
  return { render, resize, dispose, pickAt, pickPanel: () => undefined, preview: (next: FactoryChoice) => sample.configure(next) };
}
