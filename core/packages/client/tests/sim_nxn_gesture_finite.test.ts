import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import { factoryResponse, maglevResponse, maglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import Controller, { TouchAction } from '@/app/[lang]/sim/engine/nxn/controller';
import Cube from '@/app/[lang]/sim/engine/nxn/cube';
import World from '@/app/[lang]/sim/engine/world';

function controllerWorld(cube?: Cube): World {
  const scene = new THREE.Scene();
  scene.updateMatrix();
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 1000);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  return {
    puzzleKind: 3,
    width: 100,
    height: 100,
    scene,
    camera,
    cube,
    dirty: false,
  } as unknown as World;
}

describe('sim NxN finite gesture boundary', () => {
  it('hover hit testing matches taps without starting a gesture or changing its held target', () => {
    const cube = new Cube(3);
    const world = controllerWorld(cube);
    world.camera.position.set(0, 0, 500);
    world.camera.updateMatrixWorld(true);
    const controller = new Controller(world);
    const point = new THREE.Vector2(50, 50);
    const hit = controller.hitTest(point)!;
    expect(hit.index).toBe(22);
    expect(controller.holder.index).toBe(-1);
    expect(controller.dragging).toBe(false);
    controller.down.copy(point);
    controller.handleDown();
    expect(controller.holder.index).toBe(hit.index);
    expect(controller.holder.plane).toBe(hit.plane);
    expect(controller.hitTest(new THREE.Vector2(-1000, -1000))).toBeNull();
    expect(controller.holder.index).toBe(hit.index);
    controller.handleUp();
    cube.dispose();
  });
  it('returns null when a pointer ray is parallel to the drag plane', () => {
    const controller = new Controller(controllerWorld());
    const parallelPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), -1);

    expect(controller.intersect(new THREE.Vector2(50, 50), parallelPlane)).toBeNull();
  });

  it('releases a held slice instead of starting a non-finite tween', () => {
    const cube = new Cube(3);
    const group = cube.table.groups.y[0];
    expect(group.drag()).toBe(true);
    group.angle = Math.PI / 8;

    expect(group.twist(Number.NaN, false)).toBe(false);
    expect(group.angle).toBe(0);
    expect(cube.busy).toBe(false);
    expect(cube.instancedRenderer.movingFrame.count).toBe(0);
    cube.dispose();
  });

  it('does not record DNaN when a gesture reaches pointer-up with an invalid angle', () => {
    const cube = new Cube(3);
    const controller = new Controller(controllerWorld(cube));
    const group = cube.table.groups.y[0];
    expect(group.drag()).toBe(true);
    controller.group = group;
    controller.rotating = true;
    controller.angle = Number.NaN;

    controller.handleUp();

    expect(cube.history.length).toBe(0);
    expect(cube.history.exp).not.toContain('NaN');
    expect(cube.busy).toBe(false);
    expect(cube.instancedRenderer.movingFrame.count).toBe(0);
    cube.dispose();
  });
});

// Project a known distance on the front face so the same test traverses
// the actual hit test, drag, release, tween and history paths as a pointer.
function handTurn(inner = false) {
  const cube = new Cube(3);
  const world = controllerWorld(cube);
  world.camera.position.z = 500;
  world.camera.updateMatrixWorld(true);
  const controller = new Controller(world);
  controller.holdPartial = true;
  controller.sensitivity = 1;
  const renderer = cube.instancedRenderer;
  renderer.turnResponse = maglevResponse(maglevSettings(), 40, 'max');
  renderer.innerTurnResponse = factoryResponse({
    id: '333-gan16', edition: 'standard', brand: 'GAN', mechanism: 'maglev-repelling',
    controls: {}, travel: 1, tension: 1, magnet: 1, cap: 1, edge: 1,
  }, 90, 3, true);
  const group = cube.table.groups.y[inner ? 1 : 2];
  const moves: string[] = [];
  controller.userTwist.push(action => moves.push(action.value));
  function point(type: string, angle: number, shift = false) {
    const p = new THREE.Vector3(SIZE * angle / 180, inner ? 0 : SIZE, SIZE * 1.5).project(world.camera);
    controller.touch(new TouchAction(type, (1 + p.x) * world.width / 2, (1 - p.y) * world.height / 2, shift));
  }
  function stroke(degrees: number, lastMove = degrees, shift = false, cancel = false) {
    point('touchstart', 0, shift);
    point('touchmove', lastMove, shift);
    controller.update();
    point(cancel ? 'touchcancel' : 'touchend', degrees, shift);
    group.finish();
  }
  function rightPoint(type: string, degrees: number, row = 0) {
    const p = new THREE.Vector3(SIZE, SIZE * (row - degrees / 180), SIZE * 1.5).project(world.camera);
    controller.touch(new TouchAction(type, (1 + p.x) * world.width / 2, (1 - p.y) * world.height / 2));
  }
  function right(degrees: number) {
    rightPoint('touchstart', 0);
    rightPoint('touchend', degrees);
    group.finish();
    cube.table.groups.x[2].finish();
  }
  return { cube, controller, group, moves, point, stroke, right, rightPoint };
}

describe('manual layer alignment with partial turns enabled', () => {
  it.each([-100.6, -100, -80, 80, 100, 100.6])('seats a %s degree stroke on outer and weaker inner tracks, including a coalesced release', degrees => {
    for (const inner of [false, true]) {
      const { cube, controller, group, moves, stroke } = handTurn(inner);
      try {
        stroke(degrees, Math.sign(degrees) * 45);
        expect(moves).toHaveLength(1);
        expect(cube.busy).toBe(false);
        expect(group.angle).toBe(0);
        // A fresh small stroke is relative to the newly baked position.
        stroke(9);
        expect(cube.busy).toBe(false);
        stroke(-9);
        expect(cube.busy).toBe(false);
        expect(moves).toHaveLength(1);
      } finally {
        controller.stop();
        cube.dispose();
      }
    }
  });

  it('uses both sides of a 45 degree field without consuming a deliberate midpoint', () => {
    const { cube, controller, moves, stroke } = handTurn();
    try {
      const path = maglevResponse(maglevSettings({ model: 'gan17' }), 45, 'uv');
      cube.instancedRenderer.turnResponse = path;
      for (const sign of [-1, 1]) {
        for (const middle of [45, 135]) {
          const angle = (x: number) => x * sign * Math.PI / 180;
          expect(path.capture(angle(middle - .1))).toBeCloseTo(angle(middle - 45));
          expect(path.capture(angle(middle))).toBeUndefined();
          expect(path.capture(angle(middle + .1))).toBeCloseTo(angle(middle + 45));
        }
        stroke(44 * sign);
        expect(cube.busy).toBe(false);
        expect(moves).toHaveLength(0);
        stroke(46 * sign);
        expect(cube.busy).toBe(false);
        expect(moves.splice(0)).toEqual([sign < 0 ? 'U' : "U'"]);
        stroke(45 * sign);
        expect(cube.busy).toBe(true);
        controller.clearFrozen();
      }
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('keeps upper detents effective on published magnetic tracks', () => {
    const pioneer = (magnet: number, edge: number) => factoryResponse({
      id: '333-tornado-v5', edition: 'pioneer', brand: 'QiYi', mechanism: 'maglev-repelling',
      controls: { travel: 8, tension: 8, magnet: 9, edge: 7 }, travel: 4, tension: 4,
      alignment: 40, magnet, edge, cap: 1,
    }, 90, 3);
    const q = Math.PI / 180;
    expect(pioneer(5, 4).rangeDegrees).toBeCloseTo(40);
    for (let n = 2; n <= 9; n++) {
      expect(pioneer(n, 7).rangeDegrees).toBeGreaterThan(pioneer(n - 1, 7).rangeDegrees);
    }
    for (let n = 2; n <= 7; n++) {
      expect(pioneer(9, n).rangeDegrees).toBeGreaterThan(pioneer(9, n - 1).rangeDegrees);
    }
    for (const angle of [48, 132]) {
      expect(pioneer(9, 1).capture(angle * q)).toBeUndefined();
      expect(pioneer(9, 7).capture(angle * q)).toBeCloseTo(90 * q);
    }
    const smart = (travel: number, tension: number) => maglevResponse(
      maglevSettings({ model: 'gan16-ui', travel, tension }), 30, 'uv').rangeDegrees;
    expect(smart(6, 1)).toBeCloseTo(30);
    expect(smart(6, 1)).toBeGreaterThan(smart(5, 1));
    expect(smart(6, 1)).toBeGreaterThan(smart(6, 2));
  });

  it('keeps GAN16 corner-rod changes out of the middle track', () => {
    const slice = (magnet: number, edition = 'max') => factoryResponse({
      id: '333-gan16', edition, brand: 'GAN', mechanism: 'maglev-repelling',
      controls: { magnet: 3 }, travel: 3, tension: 6, magnet, cap: 1, edge: 1,
    }, 90, 3, true);
    expect(slice(1).rangeDegrees).toBe(slice(3).rangeDegrees);
    expect(slice(1).settle).toBe(slice(3).settle);
    expect(slice(2).rangeDegrees).toBeGreaterThan(slice(2, 'standard').rangeDegrees);
  });

  it('distinguishes stronger magnets and inner rails even at matching magnet counts', () => {
    const path = (id: string, edition: string, grams: number, order: number, inside: boolean) => factoryResponse({
      id, edition, grams, brand: id.endsWith('nezha') ? 'DaYan' : 'QiYi', mechanism: 'magnetic',
      controls: {}, travel: 1, tension: 1, magnet: 1, cap: 1, edge: 1,
    }, 90, order, inside);
    for (const inner of [true, false]) {
      expect(path('555-nezha', 'strong', 114, 5, inner).rangeDegrees)
        .toBeGreaterThan(path('555-nezha', 'medium', 113.5, 5, inner).rangeDegrees);
    }
    expect(path('666-warrior', 'uv', 140, 6, true).rangeDegrees)
      .toBe(path('666-warrior', 'magnetic', 140, 6, true).rangeDegrees);
    expect(path('555-warrior', 'magnetic', 111, 5, true).rangeDegrees)
      .toBeGreaterThan(path('555-warrior', 'black', 111, 5, true).rangeDegrees);
  });

  it('starts the next stroke from the committed seat even during the preceding spring animation', () => {
    for (const inner of [false, true]) {
      const { cube, controller, group, moves, point, stroke } = handTurn(inner);
      try {
        for (const hold of [true, false]) {
          controller.holdPartial = hold;
          for (const next of [9, 82, -98]) {
            moves.length = 0;
            point('touchstart', 0);
            point('touchmove', 82);
            controller.update();
            point('touchend', 82);
            expect(group.isSettling).toBe(true);
            expect(moves).toHaveLength(1);
            const first = moves[0];
            stroke(next);
            expect(cube.busy).toBe(false);
            expect(group.angle).toBe(0);
            const inverse = first.endsWith("'") ? first.slice(0, -1) : first + "'";
            expect(moves).toEqual(next === 9 ? [first] : [first, next > 0 ? first : inverse]);
          }
        }
      } finally {
        controller.stop();
        cube.dispose();
      }
    }
  });

  it('does not treat a rendering delay as a jam when switching axes', () => {
    for (const frames of [0, 1, 2]) for (const hold of [true, false]) {
      const { cube, controller, group, moves, point, right } = handTurn();
      try {
        controller.holdPartial = hold;
        point('touchstart', 0);
        if (frames) point('touchmove', 82);
        for (let i = 0; i < frames; i++) controller.update();
        point('touchend', 82);
        expect(group.isSettling).toBe(true);
        right(-98);
        expect(moves).toEqual(["U'", 'R']);
        expect(cube.busy).toBe(false);
      } finally {
        controller.stop();
        cube.dispose();
      }
    }
  });

  it('closes a skewed face at its nearest detent when an adjacent turn clears it', () => {
    const { cube, controller, group, moves, stroke, right } = handTurn();
    try {
      // Shift deliberately holds a pose within the normal capture range.
      stroke(85, 85, true);
      expect(moves).toHaveLength(0);
      right(82);
      expect(moves).toEqual(["U'", "R'"]);
      expect(cube.busy).toBe(false);
      stroke(-100, -100, true);
      right(-98);
      expect(moves).toEqual(["U'", "R'", 'U', 'R']);
      expect(cube.busy).toBe(false);
      // The same direction still jams at the reverse-cutting limit.
      stroke(44);
      const before = group.angle;
      right(82);
      expect(group.angle).toBeCloseTo(before);
      expect(moves).toHaveLength(4);
      right(-98);
      expect(cube.busy).toBe(false);
      expect(moves).toHaveLength(5);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it.each([80, 100, -80, -100])('hands off a held %s° face without moving a single piece at the switch', degrees => {
    const { cube, controller, moves, stroke, rightPoint } = handTurn();
    const renderer = cube.instancedRenderer;
    renderer.turnResponse = maglevResponse(maglevSettings({ model: 'weilong-v11' }));
    const pose = (id: number) => renderer.getCubeletRenderMatrix(id, new THREE.Matrix4())!;
    const delta = (i: number) => {
      const piece = cube.cubelets.get(i)!;
      return pose(piece.initial).multiply(piece.matrix.clone().invert());
    };
    const angle = (i: number) => new THREE.Quaternion().setFromRotationMatrix(delta(i)).angleTo(new THREE.Quaternion());
    try {
      stroke(degrees, degrees, true);
      const before = [...cube.initials.keys()].map(id => [id, pose(id)] as const);
      rightPoint('touchstart', 0);
      rightPoint('touchmove', -10);
      for (const [id, previous] of before) {
        if (!previous) continue;
        const next = pose(id);
        expect(next.elements.every((n, j) => Math.abs(n - previous.elements[j]) < .0001)).toBe(true);
      }
      for (let i = 0; i < 12; i++) {
        controller.update();
        tweener.update(1);
      }
      // UF hasn't seated, RF has already started climbing. The common
      // corner has moved out of its seat without scaling or shearing.
      expect(angle(25)).toBeGreaterThan(.002);
      expect(angle(25)).toBeLessThan(Math.PI / 18);
      expect(angle(23)).toBeGreaterThan(.02);
      expect(new THREE.Vector3().setFromMatrixPosition(delta(26)).length()).toBeGreaterThan(.05);
      expect(delta(26).determinant()).toBeCloseTo(1);
      const midway = delta(26);
      tweener.update(60);
      expect(delta(26).elements).toEqual(midway.elements);
      rightPoint('touchend', -88);
      tweener.finish();
      expect(moves).toEqual([degrees > 0 ? "U'" : 'U', 'R']);
      expect(cube.busy).toBe(false);
      expect(renderer.cornerCut).toBeUndefined();
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('uses the visible column when dragging a corner that has crossed the midpoint', () => {
    const { cube, controller, moves, stroke, rightPoint } = handTurn();
    try {
      stroke(80, 80, true);
      rightPoint('touchstart', 0, 1);
      expect(controller.holder.index % 3).toBe(0);
      rightPoint('touchend', -90, 1);
      tweener.finish();
      expect(moves).toEqual(["U'", 'R']);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('keeps the real lag of an interrupted magnetic return on the first frame', () => {
    const { cube, controller, point, rightPoint, moves } = handTurn();
    try {
      point('touchstart', 0);
      point('touchmove', 82);
      controller.update();
      point('touchend', 82);
      const corner = () => cube.instancedRenderer.getCubeletRenderMatrix(24, new THREE.Matrix4())!;
      const before = corner();
      rightPoint('touchstart', 0);
      rightPoint('touchend', -99);
      expect(corner().elements.every((n, j) => Math.abs(n - before.elements[j]) < .0001)).toBe(true);
      tweener.update(1);
      expect(corner().equals(before)).toBe(false);
      tweener.finish();
      expect(moves).toEqual(["U'", 'R']);
      expect(cube.busy).toBe(false);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it.each([false, true])('keeps the contact pose on a short or interrupted next stroke (interrupt=%s)', interrupt => {
    const { cube, controller, moves, stroke, point, rightPoint } = handTurn();
    const renderer = cube.instancedRenderer;
    renderer.turnResponse = maglevResponse(maglevSettings({ model: 'weilong-v11' }));
    const poses = () => [...cube.initials.keys()].map(id => renderer.getCubeletRenderMatrix(id, new THREE.Matrix4()));
    try {
      stroke(72, 72, true);
      if (interrupt) {
        rightPoint('touchstart', 0);
        rightPoint('touchend', -86);
        tweener.update(1);
      }
      const before = poses();
      if (interrupt) {
        point('touchstart', 0);
        point('touchend', 86);
      } else {
        // Release before B's first rendered frame. B drops immediately,
        // but A still has 18 degrees to travel.
        rightPoint('touchstart', 0);
        rightPoint('touchend', -10);
      }
      const after = poses();
      before.forEach((matrix, i) => {
        if (matrix) expect(matrix.elements.every((n, j) => Math.abs(n - after[i]!.elements[j]) < .0001)).toBe(true);
      });
      tweener.finish();
      expect(moves).toEqual(interrupt ? ["U'", "R", "U'"] : ["U'"]);
      expect(cube.busy).toBe(false);
      expect(renderer.cornerCut).toBeUndefined();
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it.each([31.6, 34.3, 35])('pushes R up under a V11 top held at %s° without Shift or an extra U', degrees => {
    const { cube, controller, moves, stroke, rightPoint } = handTurn();
    const renderer = cube.instancedRenderer;
    renderer.turnResponse = maglevResponse(maglevSettings({ model: 'weilong-v11', version: '20m' }));
    const angle = (id: number) => {
      const pose = renderer.getCubeletRenderMatrix(id, new THREE.Matrix4())!;
      return new THREE.Quaternion().setFromRotationMatrix(pose).angleTo(new THREE.Quaternion());
    };
    try {
      stroke(-degrees);
      expect(controller.partialTurn?.held).toBe(true);
      const start = angle(25);
      expect(start).toBeCloseTo(degrees * Math.PI / 180);
      rightPoint('touchstart', 0);
      rightPoint('touchmove', -18);
      expect(angle(25)).toBeCloseTo(start);
      for (let i = 0; i < 12; i++) {
        controller.update();
        tweener.update(1);
      }
      // RF is climbing while UF is still returning to its original seat.
      expect(angle(23)).toBeGreaterThan(.02);
      expect(angle(25)).toBeGreaterThan(.02);
      expect(angle(25)).toBeLessThan(start);
      expect(moves).toEqual([]);
      rightPoint('touchend', -90);
      tweener.finish();
      expect(moves).toEqual(['R']);
      expect(cube.busy).toBe(false);
      expect(renderer.cornerCut).toBeUndefined();
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('respects the V11 reverse limit and both wheels without blocking the forward direction', () => {
    for (const [version, travel, tension, degrees, accepted] of [
      ['20m', 4, 4, 35.2, false], ['20m', 1, 1, 35.2, false],
      ['20m', 8, 4, 34, false], ['20m', 4, 8, 34, false],
      ['8m', 3, 3, 34, true], ['8m', 8, 8, 34, false],
      ['magnetic', 4, 4, 34, true], ['magnetic-uv', 4, 4, 34, true],
    ] as const) {
      const { cube, controller, moves, stroke, right } = handTurn();
      cube.instancedRenderer.turnResponse = maglevResponse(maglevSettings({
        model: 'weilong-v11', version, travel, tension,
      }));
      try {
        stroke(-degrees, -degrees, true);
        right(-90);
        expect(moves).toEqual(accepted ? ['R'] : []);
        if (!accepted) {
          right(90);
          expect(moves).toEqual(["R'"]);
        }
        expect(cube.busy).toBe(false);
      } finally {
        controller.stop();
        cube.dispose();
      }
    }
  });

  it('previews the real release even when the magnet gets ahead of the hand', () => {
    const { cube, controller, moves, point, group } = handTurn();
    cube.instancedRenderer.turnResponse = maglevResponse(maglevSettings({ model: 'weilong-v11' }));
    try {
      expect(controller.partialTurn).toBeNull();
      point('touchstart', 0);
      point('touchmove', -55);
      expect(controller.partialTurn?.target).toBeUndefined();
      for (const angle of [80, 100]) {
        point('touchmove', -angle);
        controller.update();
        expect(controller.partialTurn?.angle).toBeCloseTo(angle * Math.PI / 180);
        expect(controller.partialTurn?.target).toBeCloseTo(Math.PI / 2);
        controller.setTurnShift(true);
        expect(controller.partialTurn?.target).toBeUndefined();
        controller.setTurnShift(false);
        expect(controller.partialTurn?.target).toBeCloseTo(Math.PI / 2);
      }
      controller.setTurnShift(true);
      point('touchend', -100, true);
      expect(controller.partialTurn?.held).toBe(true);
      expect(controller.partialTurn?.angle).toBeCloseTo(group.angle);
      expect(moves).toEqual([]);
      controller.clearFrozen();
      expect(controller.partialTurn).toBeNull();
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('uses the release modifier and current hold setting even when the finger stops', () => {
    const { cube, controller, group, moves, point } = handTurn();
    try {
      for (const shift of [true, false]) {
        controller.holdPartial = shift;
        point('touchstart', 0, !shift);
        point('touchmove', 84, !shift);
        controller.update();
        controller.holdPartial = true;
        point('touchend', 84, shift);
        group.finish();
        expect(cube.busy).toBe(shift);
        expect(moves).toHaveLength(shift ? 0 : 1);
        if (shift) expect(Math.abs(group.angle)).toBeCloseTo(84 * Math.PI / 180);
        controller.clearFrozen();
      }
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('cancels live and held layers when manual turns are switched off', () => {
    const { cube, controller, group, moves, point, stroke } = handTurn();
    try {
      stroke(43);
      expect(cube.busy).toBe(true);
      controller.turnsLocked = true;
      expect(cube.busy).toBe(false);
      controller.turnsLocked = false;
      point('touchstart', 0);
      point('touchmove', 82);
      controller.update();
      controller.turnsLocked = true;
      point('touchend', 82);
      group.finish();
      expect(moves).toHaveLength(0);
      expect(cube.busy).toBe(false);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('keeps the inspected layer across camera zoom and picks its protruding corner', () => {
    for (const angled of [false, true]) {
      const { cube, controller, group, moves, stroke } = handTurn();
      try {
        stroke(45);
        controller.setDisabled(true, true);
        controller.setDisabled(false, true);
        expect(Math.abs(group.angle)).toBeCloseTo(Math.PI / 4);
        const { camera, scene, width, height } = controller.world;
        if (angled) {
          scene.rotation.set(Math.PI / 6, -Math.PI / 6, 0);
          scene.updateMatrix();
        }
        const i = angled ? 6 : 26;
        const model = cube.instancedRenderer.getCubeletRenderMatrix(i, new THREE.Matrix4())!;
        const p = (angled ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, 1))
          .multiplyScalar(SIZE * .5).applyMatrix4(model).applyMatrix4(cube.matrix)
          .applyMatrix4(scene.matrix).project(camera);
        const x = (1 + p.x) * width / 2;
        const y = (1 - p.y) * height / 2;
        controller.touch(new TouchAction('mousedown', x, y));
        expect(controller.holder.index).toBe(i);
        const front = controller.intersect(controller.down, controller.planes[2])!;
        const end = front.add(new THREE.Vector3(SIZE * 37 / 180, 0, 0)).applyMatrix4(scene.matrix).project(camera);
        controller.touch(new TouchAction('mouseup', (1 + end.x) * width / 2, (1 - end.y) * height / 2));
        group.finish();
        expect(moves).toEqual(["U'"]);
        expect(cube.busy).toBe(false);
      } finally {
        controller.stop();
        cube.dispose();
      }
    }
  });

  it('does not grab the old corner footprint after a half turn', () => {
    const { cube, controller, stroke } = handTurn();
    try {
      stroke(45);
      const { camera, scene } = controller.world;
      controller.world.width = controller.world.height = 600;
      camera.position.z = 18 * SIZE;
      camera.fov = 2 * Math.atan(1 / 6) * 180 / Math.PI;
      camera.updateMatrixWorld(true);
      camera.updateProjectionMatrix();
      scene.rotation.set(Math.PI / 6, -Math.PI / 6, 0);
      scene.updateMatrix();
      expect(controller.hitTest(new THREE.Vector2(110, 230))).toBeNull();
      expect(controller.hitTest(new THREE.Vector2(110, 270))?.index).toBe(21);
      expect(controller.hitTest(new THREE.Vector2(130, 184))?.index).toBe(6);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('accepts a fast turn reported only on release and keeps a stationary tap', () => {
    const { cube, controller, group, moves, point } = handTurn();
    const tap = vi.fn();
    controller.taps.push(tap);
    try {
      point('touchstart', 0);
      point('touchend', 0);
      expect(tap).toHaveBeenCalledTimes(1);
      point('touchstart', 0);
      point('touchend', 82);
      group.finish();
      expect(tap).toHaveBeenCalledTimes(1);
      expect(moves).toHaveLength(1);
      expect(cube.busy).toBe(false);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('pulls a stationary finger into the detent without committing, and preserves exact inspection', () => {
    vi.useFakeTimers();
    const { cube, controller, group, moves, point } = handTurn();
    try {
      for (const shift of [false, true]) {
        point('touchstart', 0, shift);
        point('touchmove', 10, shift);
        controller.update();
        expect(Math.abs(group.angle)).toBeGreaterThan(.01);
        vi.advanceTimersByTime(350);
        for (let frame = 0; frame < 25; frame++) controller.update();
        expect(Math.abs(group.angle)).toBeCloseTo(shift ? Math.PI / 18 : 0, 6);
        expect(moves).toHaveLength(0);
        point('touchcancel', 10);
        group.finish();
        expect(cube.busy).toBe(false);
      }
    } finally {
      controller.stop();
      cube.dispose();
      vi.useRealTimers();
    }
  });

  it('applies near-seat assistance without giving a nonmagnetic cube magnetic torque', () => {
    const { cube, controller, moves, stroke } = handTurn();
    try {
      const response = factoryResponse({
        id: '222-gan251-v2', edition: 'plain', brand: 'GAN', mechanism: 'plain',
        controls: { travel: 2 }, travel: 2, tension: 1, magnet: 1, cap: 1, edge: 1,
      }, 90, 2);
      expect(response.rangeDegrees).toBe(0);
      expect(response.drag(.12, 0, true, 1)).toBe(.12);
      expect(response.cut(-Math.PI / 3, 1).allowed).toBe(true);
      expect(response.cut(Math.PI / 6 + .001, 1).allowed).toBe(false);
      for (const track of [response, undefined]) {
        cube.instancedRenderer.turnResponse = track;
        stroke(45);
        expect(cube.busy).toBe(true);
        stroke(37);
        expect(cube.busy).toBe(false);
        stroke(9);
        expect(cube.busy).toBe(false);
      }
      expect(moves).toHaveLength(2);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });

  it('resumes a held layer from its pose, can undo the offset, and keeps Shift for inspection', () => {
    const { cube, controller, group, moves, stroke } = handTurn();
    try {
      stroke(45);
      expect(Math.abs(group.angle)).toBeCloseTo(Math.PI / 4);
      expect(moves).toHaveLength(0);
      stroke(-40);
      expect(cube.busy).toBe(false);
      expect(moves).toHaveLength(0);
      stroke(45);
      stroke(40);
      expect(cube.busy).toBe(false);
      expect(moves).toHaveLength(1);
      stroke(88, 88, true);
      expect(Math.abs(group.angle)).toBeCloseTo(88 * Math.PI / 180);
      expect(moves).toHaveLength(1);
      controller.clearFrozen();
      stroke(85, 85, false, true);
      expect(cube.busy).toBe(false);
      expect(moves).toHaveLength(1);
    } finally {
      controller.stop();
      cube.dispose();
    }
  });
});
