import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import FtoCube from '@/app/[lang]/sim/engine/fto/FtoCube';
import { parseFtoEifMoveGroups } from '@/app/[lang]/sim/engine/fto/ftoEifMoves';
import { ftoPickHit, ftoResolveMove } from '@/app/[lang]/sim/engine/fto/ftoDrag';
import { ftoAnimationMoveToString } from '@cuberoot/puzzle-render-core/engine/fto/ftoAnimation';
import { setSpeedCube } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { worldToScreenPx } from '@/app/[lang]/sim/engine/cuberDrag';

const colors = { U: 'ffffff', F: '44ee00', R: 'ff0000', L: '8800dd', B: '2266ff', BL: 'ff8000', BR: '888888', D: 'f4f400' };
const cube = new FtoCube();
const scene = new THREE.Scene();
scene.add(cube);
const camera = new THREE.PerspectiveCamera(38, 1, 1, 2000);
const width = 600;
const stickers: { mesh: THREE.Mesh; center: THREE.Vector3; color: string }[] = [];
cube.traverse(object => {
  if (object.userData.simRole !== 'sticker') return;
  const mesh = object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhongMaterial[]>;
  const corners: number[] = mesh.userData.schematicPoly;
  const center = new THREE.Vector3();
  for (let i = 0; i < corners.length; i += 3) center.add(new THREE.Vector3().fromArray(corners, i));
  center.multiplyScalar(3 / corners.length);
  stickers.push({ mesh, center, color: mesh.material[0].color.getHexString() });
});

function positions() {
  return stickers.map(({ mesh, center }) => mesh.localToWorld(center.clone()));
}

// Measure each solved face plane from its nine coloured meshes, independently of the move tables.
const planes = Object.entries(colors).map(([face, color]) => {
  const tiles = stickers.filter(sticker => sticker.color === color);
  expect(tiles).toHaveLength(9);
  const center = tiles.reduce((sum, tile) => sum.add(tile.center), new THREE.Vector3()).divideScalar(9);
  return { face, normal: center.clone().normalize(), radius: center.length() };
});

describe('physical FTO face turns', () => {
  afterAll(() => {
    setSpeedCube(cube, null);
    cube.dispose();
  });

  it.each(planes)('$face rotates exactly the stickers on its side of the cut', ({ face }) => {
    cube.reset();
    const tokens = ["R'", "F'", "Bl'", face, face + "'"];
    for (const token of tokens) {
      const plane = planes.find(p => p.face === token.replace("'", '').toUpperCase())!;
      const before = positions();
      const selected = before.map(p => p.dot(plane.normal) > plane.radius / 3);
      expect(selected.filter(Boolean)).toHaveLength(27);
      const angle = (token.endsWith("'") ? 1 : -1) * Math.PI * 2 / 3;
      for (const move of parseFtoEifMoveGroups(token, 'simulator').groups.flat()) cube.applyMoveSilent(move);
      positions().forEach((after, i) => {
        const expected = selected[i] ? before[i].applyAxisAngle(plane.normal, angle) : before[i];
        expect(after.distanceTo(expected), token).toBeLessThan(0.001);
      });
    }
  });

  it('replays a recorded middle slice when undoing and redoing the following turn', () => {
    cube.twister.setup("Bl'");
    const [middle, outer] = parseFtoEifMoveGroups("Rs' B", 'simulator').groups.flat();
    cube.applyMoveInstant(middle);
    const afterSlice = positions();
    cube.applyMoveInstant(outer);
    const afterBoth = positions();
    cube.twister.undo();
    positions().forEach((p, i) => expect(p.distanceTo(afterSlice[i])).toBeLessThan(0.001));
    cube.twister.redo();
    positions().forEach((p, i) => expect(p.distanceTo(afterBoth[i])).toBeLessThan(0.001));
  });

  const swipes = ['group', 'speed'].flatMap(renderer => planes.map(plane => ({ ...plane, renderer })));
  it.each(swipes)('$renderer swipes along the edges of $face turn the grabbed row', ({ renderer, normal, radius }) => {
    setSpeedCube(cube, renderer === 'speed' ? { finish: 'uv', spread: 0 } : null);
    cube.reset();
    for (const move of parseFtoEifMoveGroups("R' F' Bl'", 'simulator').groups.flat()) cube.applyMoveSilent(move);
    const side = new THREE.Vector3(1, 0, 0).cross(normal).normalize();
    camera.position.copy(normal).addScaledVector(side, 1.4).normalize().multiplyScalar(750);
    camera.up.copy(normal);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const tiles = positions().filter(p => Math.abs(p.dot(normal) - radius) < 0.01);
    expect(tiles).toHaveLength(9);
    for (const neighbor of planes.filter(p => Math.abs(p.normal.dot(normal) - 1 / 3) < 0.001)) {
      const opposite = planes.find(p => p.normal.dot(neighbor.normal) < -0.999)!;
      const slice = ['U', 'F', 'L', 'R'].includes(neighbor.face) ? neighbor : opposite;
      // Two corner stickers on the common edge give its direction on the touched face.
      const row = tiles.filter(p => p.dot(neighbor.normal) > radius / 3);
      const alongEdge = row.flatMap(a => row.map(b => b.clone().sub(a)))
        .sort((a, b) => b.lengthSq() - a.lengthSq())[0].normalize();
      for (const point of tiles) {
        const across = point.dot(neighbor.normal);
        const outer = across > radius / 3 ? neighbor : across < -radius / 3 ? opposite : null;
        const axis = outer ?? slice;
        const forward = point.clone().applyAxisAngle(axis.normal, -0.001).sub(point);
        const start = worldToScreenPx(point, camera, width, width);
        const hit = ftoPickHit(cube, scene, camera, start.x, start.y, width, width)!;
        for (const direction of [-1, 1]) {
          const drag = alongEdge.clone().multiplyScalar(direction * 24);
          const end = worldToScreenPx(point.clone().add(drag), camera, width, width);
          const move = ftoResolveMove(cube, hit, scene, camera, end.x - start.x, end.y - start.y, width, width);
          const token = axis.face + (outer ? '' : 's') + (forward.dot(drag) < 0 ? "'" : '');
          expect(move && ftoAnimationMoveToString(move)).toBe(token);
        }
      }
    }
  });
});
