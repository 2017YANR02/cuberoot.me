import { Box3, Group, Matrix4, Vector3, type InstancedMesh, type Mesh } from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import ClockBoard from '@cuberoot/puzzle-render-core/engine/clock/clockBoard';
import FtoCube from '@cuberoot/puzzle-render-core/engine/fto/FtoCube';
import MegaminxCube from '@cuberoot/puzzle-render-core/engine/mega/MegaminxCube';
import PyraCube from '@cuberoot/puzzle-render-core/engine/pyra/PyraCube';
import SkewbCube from '@cuberoot/puzzle-render-core/engine/skewb/SkewbCube';
import Sq1Cube from '@cuberoot/puzzle-render-core/engine/sq1/Sq1Cube';
import { setSpeedCube, type SpeedPuzzle } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { puzzleForSize } from '@/lib/wca-hardware/events';
import type { Size } from '@/lib/wca-hardware/wca-types';
import { capMark, loadLogoTexture } from '../engine/nxn/logo';
import type { FactoryChoice } from '../factorySelection';

function physicalPuzzle(size: Size): SpeedPuzzle {
  const kind = puzzleForSize[size];
  switch (kind) {
    case 'clock': return new ClockBoard();
    case 'megaminx': return new MegaminxCube();
    case 'pyraminx': return new PyraCube();
    case 'skewb': return new SkewbCube();
    case 'sq1': return new Sq1Cube();
    case 'fto': return new FtoCube();
    default: return new Cube(kind);
  }
}

// Use the visible factory moulds, never the hidden standard stickers or the
// Clock's invisible reverse pose. Measure the closed puzzle once per outfit.
function measure(cube: SpeedPuzzle) {
  cube.updateMatrixWorld(true);
  const body = cube.getObjectByName('SpeedCube') ?? cube.getObjectByName('SpeedClock');
  const bounds = new Box3(), cell = new Box3(), instance = new Matrix4(), point = new Vector3();
  // The Megaminx sits in a spherical case. Its tips are oblique to all three
  // axes, so even a tight bounding box clips them. Use the actual vertex
  // radius about the mechanism's center, including the sculpted ridges.
  const spherical = cube instanceof MegaminxCube;
  let radiusSq = 0;
  body?.traverseVisible(part => {
    const mesh = part as Mesh;
    if (!mesh.isMesh || !mesh.layers.mask) return;
    const geometry = mesh.geometry;
    const batch = mesh as InstancedMesh;
    if (spherical) {
      const p = geometry.getAttribute('position');
      for (let i = 0; i < (batch.isInstancedMesh ? batch.count : 1); i++) {
        if (batch.isInstancedMesh) {
          batch.getMatrixAt(i, instance);
          instance.premultiply(mesh.matrixWorld);
        } else instance.copy(mesh.matrixWorld);
        for (let j = 0; j < p.count; j++) {
          radiusSq = Math.max(radiusSq, point.fromBufferAttribute(p, j).applyMatrix4(instance).lengthSq());
          bounds.expandByPoint(point);
        }
      }
    } else if (batch.isInstancedMesh) {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, instance);
        bounds.union(cell.copy(geometry.boundingBox!).applyMatrix4(instance.premultiply(mesh.matrixWorld)));
      }
    } else {
      // Oblique tips and pentagonal faces do not fill their local AABBs.
      const p = geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) bounds.expandByPoint(point.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
    }
  });
  const { x, y, z } = bounds.getSize(point);
  const span = spherical ? 2 * Math.sqrt(radiusSq) : Math.max(x, y, z);
  if (!Number.isFinite(span) || span <= 0) throw new Error('Factory puzzle has no visible geometry');
  const center = spherical ? new Vector3() : bounds.getCenter(new Vector3());
  return { span, center, baseOffset: (center.y - bounds.min.y) / span };
}

/** Isolated solved specimen. Install all the player's factory geometry, but
 * keep the simulation's history, active gestures, pose and textures intact.
 * The longest assembled dimension is one unit (tip diameter for Megaminx). */
export function createSampleCube(choice: FactoryChoice, invalidate: () => void, plainCaps = false) {
  const root = new Group();
  const mount = new Group();
  let size = choice.product.event;
  let cube = physicalPuzzle(size);
  let fitted: string | undefined;
  let baseOffset = 0;
  let disposed = false;
  const texture = (src: string) => loadLogoTexture(src, () => {
    if (!disposed) invalidate();
  });

  function release() {
    cube.removeFromParent();
    setSpeedCube(cube, null);
    cube.dispose();
  }

  function configure({ product, hardware, legacy }: FactoryChoice, spread = 0, uncap = false, part?: 'gears') {
    if (disposed) return;
    if (product.event !== size) {
      release();
      size = product.event;
      cube = physicalPuzzle(size);
      fitted = undefined;
    }
    const mark = !plainCaps && capMark(legacy, hardware);
    const artwork = !plainCaps && hardware.surface?.artwork;
    // A/B scales by physical width after measuring. Refit resized designs
    // even if they have the same finish, or that scale would be applied twice.
    const outfit = hardware.id + '/' + hardware.edition + '/' + hardware.surface?.form + '/' + hardware.design?.size;
    const options = {
      factory: hardware, maglev: legacy, finish: 'stock' as const,
      decal: mark ? { ...mark, texture: texture(mark.src) } : undefined,
      print: artwork ? texture('/images/brands/gan-' + artwork + '-film.svg') : undefined,
    };
    if (fitted !== outfit) {
      cube.removeFromParent();
      setSpeedCube(cube, { ...options, spread: 0 });
      const { center, span, baseOffset: offset } = measure(cube);
      baseOffset = offset;
      mount.scale.setScalar(1 / span);
      mount.position.copy(center).multiplyScalar(-1 / span);
      mount.add(cube);
      fitted = outfit;
      if (!spread && !uncap && !part) return;
    }
    setSpeedCube(cube, { ...options, spread, uncap, part });
  }

  /** In a cubic display pack four tips occupy alternating corners. Rotate
   * the whole puzzle. Face assignments and individual pieces stay unchanged. */
  function displayPose() {
    if (size !== 'pyram') return;
    const normal = cube.quaternion.clone();
    const corners = normal.clone().setFromRotationMatrix(new Matrix4().set(
      0, 1, 0, 0, 0, 0, -1, 0, -1, 0, 0, 0, 0, 0, 0, 1,
    ));
    const offset = mount.position.clone().divideScalar(mount.scale.x);
    mount.remove(cube);
    cube.quaternion.copy(corners);
    const { center, span } = measure(cube);
    center.negate();
    mount.add(cube);
    mount.scale.setScalar(1 / span);
    const pose = (upright: number) => {
      cube.quaternion.slerpQuaternions(corners, normal, upright);
      mount.position.lerpVectors(center, offset, upright).divideScalar(span);
    };
    pose(0);
    return pose;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    release();
  }

  root.add(mount);
  try {
    configure(choice);
  } catch (error) {
    dispose();
    throw error;
  }
  // Support height of the closed, upright model, independent of its yaw.
  return { root, get cube() { return cube; }, get baseOffset() { return baseOffset; }, configure, displayPose, dispose };
}
