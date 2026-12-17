import { describe, expect, it } from 'vitest';
import { Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import { setSpeedCube } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { resetFactory, selectFactory } from '@/app/[lang]/sim/factorySelection';
import { factoryLines } from '@/lib/wca-hardware/catalog';
import { sizeForPuzzle } from '@/lib/wca-hardware/events';
import Controller, { TouchAction } from '@/app/[lang]/sim/engine/nxn/controller';
import Cube from '@/app/[lang]/sim/engine/nxn/cube';
import type World from '@/app/[lang]/sim/engine/world';

// Project a drag onto the front plane. Always start the second stroke on
// a stationary row so even an off-centre held strip can't hide the target.
function rig(order: number, hardware: string | null = null, edition: string | null = null) {
  const cube = new Cube(order);
  const camera = new PerspectiveCamera(50, 1, 1, 1000);
  camera.position.z = 500;
  camera.updateMatrixWorld(true);
  const scene = new Scene();
  const controller = new Controller({ puzzleKind: order, width: 600, height: 600, camera, scene, cube } as World);
  controller.sensitivity = 1;
  controller.holdPartial = true;
  const moves: string[] = [];
  controller.userTwist.push(action => moves.push(action.value));
  const renderer = cube.instancedRenderer;
  const size = sizeForPuzzle(order);
  const selected = size && selectFactory(factoryLines, size, { ...resetFactory, hardware, edition, film: null });
  setSpeedCube(cube, { finish: 'stock', spread: 0, maglev: selected?.legacy, factory: selected?.hardware });
  function drag(horizontal: boolean, layer: number, start: number, shift = false, wide = false) {
    const boundary = renderer.sliceModel?.boundary ?? ((i: number) => i / order - .5);
    const pos = (i: number) => 1.5 * (boundary(i) + boundary(i + 1));
    return (type: string, degrees: number) => {
      const p = horizontal
        ? new Vector3(pos(start) - degrees / 180, pos(layer), 1.5)
        : new Vector3(pos(layer), pos(start) + degrees / 180, 1.5);
      p.multiplyScalar(SIZE).project(camera);
      controller.touch(new TouchAction(type, 300 * (1 + p.x), 300 * (1 - p.y), shift, 0, wide));
    };
  }
  function hold(layer: number, degrees: number, wide = false) {
    const finger = drag(true, layer, Math.floor(order / 2), true, wide);
    finger('touchstart', 0);
    finger('touchend', degrees);
  }
  const pose = (index: number) => renderer.getCubeletRenderMatrix(index, new Matrix4())!;
  const poses = () => Array.from(cube.initials.keys(), pose).filter(Boolean);
  const difference = (from: Matrix4[]) => Math.max(...poses().map((p, i) =>
    Math.max(...p.elements.map((v, j) => Math.abs(v - from[i].elements[j])))));
  function advance() {
    for (let i = 0; i < 12; i++) {
      controller.update();
      tweener.update(1);
    }
  }
  function dispose() {
    controller.stop();
    setSpeedCube(cube, null);
    cube.dispose();
  }
  return { cube, scene, controller, moves, renderer, drag, hold, poses, difference, advance, dispose };
}

describe('NxN crossing layers', () => {
  it.each([2, 3, 4, 5, 6, 7, 8, 9])('picks every row and column on an order %i cube', order => {
    const { cube, scene, renderer, drag, moves, dispose } = rig(order);
    try {
      const diagonal = new Vector3(1, 1, 1).normalize();
      const groups = cube.table.groups;
      // Rotating the view cycles through the three face normals. Swapping
      // the drag directions covers all six ordered pairs of axes.
      for (const [view, [x, y]] of ['xy', 'zx', 'yz'].entries()) {
        scene.matrix.makeRotationAxis(diagonal, view * 2 * Math.PI / 3);
        for (const horizontal of [true, false]) {
          for (let a = 0; a < order; a++) for (let b = 0; b < order; b++) {
            const first = drag(horizontal, a, Math.floor(order / 2), true);
            const second = drag(!horizontal, b, a === 0 ? order - 1 : 0);
            const firstGroup = groups[horizontal ? y : x][a];
            const secondGroup = groups[horizontal ? x : y][b];
            const offset = (a % 2 ? 1 : -1) * (order >= 8 ? 4 : order === 7 ? 6 : 8);
            const sign = b % 2 ? -1 : 1;
            first('touchstart', 0);
            first('touchend', offset);
            expect(firstGroup.angle).toBeCloseTo(offset * Math.PI / 180);
            second('touchstart', 0);
            second('touchmove', sign * 5);
            expect(renderer.cornerCut?.next === secondGroup).toBe(true);
            second('touchend', sign * 90);
            tweener.finish();
            expect(cube.busy).toBe(false);
            expect(renderer.cornerCut).toBeUndefined();
            expect(moves.splice(0)).toHaveLength(1);
          }
        }
      }
    } finally { dispose(); }
  });

  it('respects both sides of the GAN562 outer, inner and mixed cut limits in both directions', () => {
    const { cube, controller, moves, hold, drag, dispose } = rig(5, '555-gan562-m', 'uv');
    const { x, y } = cube.table.groups;
    try {
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const first = y[i], second = x[j];
        const finger = drag(false, j, i === 0 ? 4 : 0);
        for (const sign of [1, -1]) for (const direction of [1, -1]) {
          const reverse = sign * direction * (i <= 2 ? -1 : 1) * (j <= 2 ? -1 : 1) > 0;
          const limits = first.outerLayer && second.outerLayer ? [42, 22] : [20, 12];
          const degrees = limits[reverse ? 1 : 0];
          hold(i, sign * (degrees + .05));
          const before = first.angle;
          finger('touchstart', 0);
          finger('touchend', direction * 90);
          expect(first.angle).toBeCloseTo(before);
          expect(moves).toHaveLength(0);
          controller.clearFrozen();
          hold(i, sign * (degrees - .05));
          finger('touchstart', 0);
          finger('touchend', direction * 90);
          tweener.finish();
          expect(moves.splice(0)).toHaveLength(1);
          expect(cube.busy).toBe(false);
        }
      }
    } finally { dispose(); }
  });

  it.each([
    [2, 1, 80, 1, 'U', "M'"], [1, 2, 100, -1, "E'", "R'"],
    [1, 1, -80, 1, 'E', "M'"], [1, 1, -100, -1, 'E', 'M'],
    [0, 1, -80, -1, 'D', 'M'], [1, 0, 80, 1, "E'", "L'"],
  ] as const)('hands off row %i to column %i at %i° going %i without snapping', (a, b, angle, direction, first, second) => {
    const { cube, renderer, moves, hold, drag, poses, difference, advance, dispose } = rig(3);
    try {
      hold(a, angle);
      const before = poses();
      const finger = drag(false, b, a === 1 ? 0 : 1);
      finger('touchstart', 0);
      finger('touchmove', direction * 8);
      expect(renderer.cornerCut).toBeDefined();
      expect(difference(before)).toBeLessThan(.0001);
      advance();
      expect(difference(before)).toBeGreaterThan(.1);
      expect(renderer.cornerCut).toBeDefined();
      expect(poses().every(m => Math.abs(m.determinant() - 1) < .0001)).toBe(true);
      finger('touchend', direction * 90);
      tweener.finish();
      expect(moves).toEqual([first, second]);
      expect(renderer.cornerCut).toBeUndefined();
      expect(cube.busy).toBe(false);
    } finally { dispose(); }
  });

  it('keeps two returning parallel slices visible when an intersecting M starts', () => {
    const { cube, moves, hold, drag, controller, renderer, poses, difference, dispose } = rig(3);
    try {
      hold(2, 80);
      const e = drag(true, 1, 1);
      e('touchstart', 0);
      e('touchmove', 80);
      controller.update();
      e('touchend', 80);
      expect(cube.table.groups.y.filter(g => g.isSettling)).toHaveLength(2);
      const before = poses();
      const m = drag(false, 1, 0);
      m('touchstart', 0);
      m('touchmove', 6);
      expect(renderer.cornerCut?.next === cube.table.groups.x[1]).toBe(true);
      expect(difference(before)).toBeLessThan(.0001);
      m('touchend', 90);
      tweener.finish();
      expect(moves).toEqual(['U', "E'", "M'"]);
      expect(cube.busy).toBe(false);
    } finally { dispose(); }
  });

  it('checks the working seam of a wide turn and records it only once', () => {
    const { cube, moves, hold, drag, renderer, poses, difference, advance, dispose } = rig(5);
    try {
      const right = drag(false, 3, 0, false, true);
      hold(4, 16);
      right('touchstart', 0);
      right('touchend', 90);
      expect(moves).toHaveLength(0);
      const before = poses();
      right('touchstart', 0);
      right('touchmove', -6);
      expect(renderer.cornerCut).toBeDefined();
      expect(difference(before)).toBeLessThan(.0001);
      advance();
      expect(cube.table.groups.x[3].angle).toBeCloseTo(cube.table.groups.x[4].angle);
      right('touchend', -90);
      const during = poses();
      const up = drag(true, 3, 0, false, true);
      up('touchstart', 0);
      up('touchmove', 6);
      expect(renderer.cornerCut?.next === cube.table.groups.y[3]).toBe(true);
      expect(difference(during)).toBeLessThan(.0001);
      up('touchend', 90);
      tweener.finish();
      expect(moves).toEqual(["Rw'", 'Uw']);
      expect(cube.busy).toBe(false);
    } finally { dispose(); }
  });

  it('rechecks clearance when the same drag crosses back through zero', () => {
    const { cube, moves, hold, drag, advance, dispose } = rig(5);
    try {
      hold(4, 16);
      const column = drag(false, 3, 0);
      column('touchstart', 0);
      column('touchmove', -6);
      advance();
      expect(cube.table.groups.x[3].angle).toBeLessThan(0);
      column('touchmove', 6);
      advance();
      column('touchend', 90);
      tweener.finish();
      expect(moves).toHaveLength(0);
      expect(cube.busy).toBe(false);
    } finally { dispose(); }
  });

  it.each([
    [1, 20, true], [1, 20.1, false], [-1, 36, true], [-1, 36.1, false],
  ] as const)('tries Rw direction %i with Uw held at %f degrees (pass=%s)', (direction, degrees, pass) => {
    const { cube, hold, moves, controller, drag, renderer, poses, difference, dispose } = rig(5);
    try {
      hold(3, degrees, true);
      const { x, y } = cube.table.groups;
      expect(controller.partialTurn?.held).toBe(true);
      expect(y[3].angle).toBeCloseTo(y[4].angle);
      const before = poses();
      const finger = drag(false, 3, 0, false, true);
      finger('touchstart', 0);
      finger('touchmove', 5 * direction);
      expect(renderer.cornerCut?.next === x[3]).toBe(pass);
      if (pass) expect(difference(before)).toBeLessThan(.0001);
      finger('touchend', 90 * direction);
      if (!pass) {
        expect(difference(before)).toBeLessThan(.0001);
        controller.clearFrozen();
      }
      tweener.finish();
      expect(moves).toEqual(pass ? [direction > 0 ? 'Rw' : "Rw'"] : []);
      expect(cube.busy).toBe(false);
    } finally { dispose(); }
  });

  it('resumes the same held band and commits only its wide notation', () => {
    const { cube, hold, moves, drag, renderer, poses, difference, dispose } = rig(5);
    try {
      hold(3, 33, true);
      hold(3, 47, true);
      const before = poses();
      const m = drag(false, 2, 0);
      m('touchstart', 0);
      m('touchmove', 6);
      expect(renderer.cornerCut).toBeDefined();
      expect(difference(before)).toBeLessThan(.0001);
      m('touchend', 90);
      tweener.finish();
      expect(moves).toEqual(['Uw', "M'"]);
      expect(cube.busy).toBe(false);
    } finally { dispose(); }
  });

  it('lets a returning row join a wider parallel turn without snapping to its neighbour', () => {
    const { cube, hold, moves, controller, drag, poses, difference, advance, dispose } = rig(5);
    try {
      hold(4, 24);
      const band = drag(true, 3, 2, false, true);
      band('touchstart', 0);
      const before = poses();
      band('touchmove', -8);
      expect(difference(before)).toBeLessThan(.0001);
      controller.update();
      const [inner, outer] = cube.table.groups.y.slice(3);
      expect(inner.angle).toBeLessThan(0);
      expect(outer.angle).toBeGreaterThan(0);
      advance();
      expect(outer.angle).toBeCloseTo(inner.angle, 3);
      band('touchend', -90);
      tweener.finish();
      expect(moves).toEqual(["Uw'"]);
      expect(cube.busy).toBe(false);
    } finally { dispose(); }
  });
});
