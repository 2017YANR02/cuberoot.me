import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { engineHomeSid } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { dimFaceletColor, FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Color } from 'three';
import ConnectedLesson from '@/app/[lang]/tutorial/lbl/smart-practice/ConnectedLesson';
import { practiceStickerColors, supportsGrayUnrelatedStickers } from '@/app/[lang]/tutorial/lbl/smart-practice/PracticeWorkspace';
import { CUBE_FILL, type CubeFace } from '@/lib/cube-colors';
import { cubieToFacelet, validateFacelet } from '@cuberoot/shared/cube-facelet';
import { DAISY_PRACTICE_TARGET } from '@/app/[lang]/tutorial/lbl/daisy-practice';
import { daisyScramblePercent } from '@/app/[lang]/tutorial/lbl/smart-practice/daisy-scramble';
import { drawSmartPracticeCase, smartPracticeCases } from '@/app/[lang]/tutorial/lbl/smart-practice-cases';
import { lessonCase } from '@/app/[lang]/tutorial/lbl/smart-practice/lesson-case';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { applyScramble, cubeMove, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { quatAngleTo, quatInverse, quatMul, quatSlerp, SENSOR_BASES, type Quat } from '@cuberoot/shared/smart-cube/orientation';
import { notationQuaternion } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { createSmartCubeGuidanceController } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { orientedFaceColors } from '@cuberoot/shared/timer';
import { LBL_LESSON_RUNS, LBL_LESSON_STAGE_IDS } from '@/app/[lang]/tutorial/lbl/lesson-runs';
import { buildLessonGuide, lessonCanStart, lessonFormulaHint, lessonGoalReached, lessonMoveHint, lessonRotationPending, lessonStart, lessonTargetPiece, matchesLessonAction, observeLessonTurn, PRACTICE_GRIP, replanLessonAlignment, type LessonProgress } from '@/app/[lang]/tutorial/lbl/smart-practice/lesson-guide';
import { drawLessonSetupTarget, MAX_LESSON_SETUP_MOVES, solveLessonSetupPath } from '@/app/[lang]/tutorial/lbl/smart-practice/lesson-setup';
import { LessonRotationTracker, matchesLessonRotation } from '@/app/[lang]/tutorial/lbl/smart-practice/lesson-rotation';
import { EDGE_POSITION_LEFT, EDGE_POSITION_RIGHT, J_ALG } from '@/app/[lang]/tutorial/lbl/content';
import { YELLOW_CROSS_ACTIONS } from '@/app/[lang]/tutorial/lbl/yellow-cross-demo-state';
import { initSync, Min2Phase } from '@/wasm/m2p/m2p_wasm';

// Home identities of the four white edges in the device's center-color frame.
const WHITE_EDGE_STICKERS = ['U1', 'U3', 'U5', 'U7', 'R1', 'F1', 'L1', 'B1'];
const WHITE_LAYER_STICKERS = [...WHITE_EDGE_STICKERS, 'U0', 'U2', 'U6', 'U8',
  ...Array.from('RFLB').flatMap(face => [face + '0', face + '2'])];

it.each(['daisy', 'cross'] as const)('keeps every white edge colored in the %s gray overview', stage => {
  const overrides = practiceStickerColors(undefined, stage)!;
  for (const sticker of WHITE_EDGE_STICKERS) expect(overrides).not.toHaveProperty(sticker);
  expect(Object.keys(overrides)).toHaveLength(40);
});

it('keeps center stickers colored in gray overviews', () => {
  for (const stage of ['daisy', 'cross', 'corners', 'middle'] as const) {
    const overrides = practiceStickerColors(undefined, stage)!;
    for (const face of 'URFDLB') expect(overrides).not.toHaveProperty(face + '4');
  }
});

it('supports a gray overview with the whole white layer colored in bottom-corner practice', () => {
  expect(supportsGrayUnrelatedStickers('corners')).toBe(true);
  const overrides = practiceStickerColors(undefined, 'corners')!;
  for (const sticker of WHITE_LAYER_STICKERS) expect(overrides).not.toHaveProperty(sticker);
  expect(overrides['D1']).toBe(FM_FIXED_COLOR[FM_IGNORED]);
  expect(Object.keys(overrides)).toHaveLength(28);
});

it('dims all non-target stickers in focused middle practice, retaining the colors of solved edges', () => {
  const target = lessonTargetPiece('FR')!.stickers;
  const facelets = cubeMove(SOLVED_3X3, 'R');
  const overview = practiceStickerColors(undefined, 'middle')!;
  const focused = practiceStickerColors(target, 'middle', facelets)!;
  for (const sticker of [...WHITE_LAYER_STICKERS, ...target]) {
    expect(overview).not.toHaveProperty(sticker);
  }
  for (const sticker of target) expect(focused).not.toHaveProperty(sticker);
  for (const sticker of WHITE_LAYER_STICKERS) expect(focused[sticker]).toBe(dimFaceletColor(CUBE_FILL[sticker[0] as CubeFace]));
  expect(Object.keys(overview)).toHaveLength(20);
  const gray = FM_FIXED_COLOR[FM_IGNORED]!;
  expect(overview['D1']).toBe(gray);
  expect(focused['D1']).toBe(dimFaceletColor(gray));
  const otherMiddle = lessonTargetPiece('FL')!.stickers;
  const solvedMiddle = lessonTargetPiece('BL')!.stickers;
  const restored = practiceStickerColors(target, 'middle', cubeMove(facelets, "R'"))!;
  for (const sticker of solvedMiddle) expect(focused[sticker]).toBe(dimFaceletColor(CUBE_FILL[sticker[0] as CubeFace]));
  for (const sticker of otherMiddle) {
    expect(overview).not.toHaveProperty(sticker);
    expect(focused[sticker]).toBe(dimFaceletColor(gray));
    expect(restored[sticker]).toBe(dimFaceletColor(CUBE_FILL[sticker[0] as CubeFace]));
  }
});

it.each(LBL_LESSON_STAGE_IDS)('reaches the real cube goal for %s from each course setup', stage => {
  for (const [variant] of LBL_LESSON_RUNS.entries()) {
    const start = lessonStart(stage, variant);
    expect(lessonCanStart(stage, start.facelets)).toBe(true);
    expect(smartCubeTargetFacelets(start.scramble, PRACTICE_GRIP)).toBe(start.facelets);
    const guide = buildLessonGuide(stage, start.facelets, start.deviceAlg.split(' '));
    let facelets = start.facelets;
    let progress: LessonProgress = { index: 0, facelets, wrongTurns: [] };
    for (const action of guide.actions) {
      if (stage === 'daisy' || stage === 'cross' || stage === 'corners' || stage === 'middle') {
        const stickers = lessonTargetPiece(action.targetPiece ?? '')?.stickers;
        expect(stickers).toHaveLength(stage === 'corners' ? 3 : 2);
      }
      expect(action.before).toBe(facelets);
      expect(action.deviceAlg).not.toBe('');
      const centers = orientedFaceColors(action.pose);
      expect(centers.U).toBe(normalizeWcaScramble(`${action.pose} U`));
      expect(centers.F).toBe(normalizeWcaScramble(`${action.pose} F`));
      for (const token of action.deviceAlg.split(' ')) {
        const turns = token.endsWith('2') ? [token[0], token[0]] : [token];
        for (const turn of turns) {
          facelets = cubeMove(facelets, turn);
          if (progress.index < guide.actions.length) {
            progress = observeLessonTurn(guide, progress, facelets, turn);
            expect(progress.wrongTurns).toEqual([]);
          }
        }
      }
      expect(facelets).toBe(action.after);
    }
    expect(lessonGoalReached(stage, facelets)).toBe(true);
    expect(progress.index).toBe(guide.actions.length);
  }
});

it('starts an arbitrary cube at the first stage and reverses verified wrong turns', () => {
  const start = lessonStart('cross', 0);
  expect(lessonCanStart('daisy', cubeMove(SOLVED_3X3, 'R'))).toBe(true);
  expect(lessonCanStart('cross', SOLVED_3X3)).toBe(false);
  const guide = buildLessonGuide('cross', start.facelets, start.deviceAlg.split(' '));
  const index = guide.actions.findIndex(action => action.rotation.startsWith('y'));
  const action = guide.actions[index];
  expect(action?.rotation).toMatch(/^y[2']?$/);
  const wrong = ['R', 'U', 'F', 'D', 'L', 'B'].find(turn => {
    const state = cubeMove(action.before, turn);
    return !matchesLessonAction(action, state) && !lessonGoalReached('cross', state);
  })!;
  const offPath = cubeMove(action.before, wrong);
  const progress = observeLessonTurn(guide, { index, facelets: action.before, wrongTurns: [] }, offPath, wrong);
  expect(progress.index).toBe(index);
  const undo = lessonMoveHint(action, progress)!;
  const deviceUndo = normalizeWcaScramble(`${action.pose} ${undo}`)!;
  const restored = cubeMove(offPath, deviceUndo);
  expect(restored).toBe(action.before);
  expect(observeLessonTurn(guide, progress, restored, deviceUndo).wrongTurns).toEqual([]);
  expect(observeLessonTurn(guide, { index, facelets: action.before, wrongTurns: [] }, action.after).index).toBeGreaterThan(index);
});

it.each(['', 'U', 'U2', "U'"])('sets up a real edge-position case from a solved cube with AUF "%s"', auf => {
  const stage = 'edge-position';
  const opening = auf ? [normalizeWcaScramble(`${PRACTICE_GRIP} ${auf}`)!] : [];
  const source = applyScramble(opening.join(' '));
  expect(lessonCanStart(stage, source)).toBe(false);
  for (const { id } of smartPracticeCases(stage)) {
    expect(lessonCanStart(stage, source, undefined, id)).toBe(false);
  }

  const target = drawLessonSetupTarget(stage, source)!;
  expect(target.facelets).not.toBe(source);
  expect(lessonCanStart(stage, target.facelets)).toBe(true);
});

it('can adjust the remaining AUF during edge-position practice', () => {
  const top = orientedFaceColors(PRACTICE_GRIP).U;
  const facelets = cubeMove(SOLVED_3X3, top);
  expect(lessonGoalReached('edge-position', facelets)).toBe(false);
  const guide = buildLessonGuide('edge-position', facelets, [top]);
  const shifted = cubeMove(facelets, top);
  const aligned = replanLessonAlignment(guide, { index: 0, facelets, wrongTurns: [] }, shifted)!;
  expect(aligned.actions.map(action => action.move)).toEqual(['U2']);
  expect(aligned.actions.at(-1)!.after).toBe(SOLVED_3X3);
});

describe('alternate lesson alignments', () => {
  const top = orientedFaceColors(PRACTICE_GRIP).U;
  const opening = normalizeWcaScramble(`${PRACTICE_GRIP} ${invertAlg(YELLOW_CROSS_ACTIONS[0])}`)!.split(' ');
  const start = applyScramble(opening.join(' '));

  it.each([
    ['corner-position', 0, J_ALG],
    ['edge-position', 0, EDGE_POSITION_LEFT],
    ['edge-position', 1, EDGE_POSITION_RIGHT],
  ] as const)('aligns %s case %i using only the top layer', (stage, exercise, alg) => {
    for (const [offset, expected] of [['U', "U'"], ["U'", 'U'], ['U2', 'U2']]) {
      const opening = normalizeWcaScramble(`${PRACTICE_GRIP} ${invertAlg(alg)} ${offset}`)!.split(' ');
      const start = applyScramble(opening.join(' '));
      for (const selected of [undefined, exercise]) {
        const guide = buildLessonGuide(stage, start, opening, selected);
        const [alignment, firstAlgTurn] = guide.actions;
        expect(alignment).toMatchObject({ move: expected, rotation: '', pose: PRACTICE_GRIP });
        expect(firstAlgTurn).toMatchObject({ move: alg.split(' ')[0], rotation: '', pose: PRACTICE_GRIP });
        let progress: LessonProgress = { index: 0, facelets: start, wrongTurns: [] };
        for (const action of guide.actions) {
          expect(action.rotation).toBe('');
          const facelets = action.deviceAlg.split(' ').reduce(cubeMove, progress.facelets);
          expect(facelets).toBe(action.after);
          progress = observeLessonTurn(guide, progress, facelets);
        }
        expect(lessonGoalReached(stage, progress.facelets)).toBe(true);
        expect(progress.index).toBe(guide.actions.length);
      }
    }
  });

  it.each([undefined, 0])('accepts either horizontal line during stage or case practice (%s)', exercise => {
    const guide = buildLessonGuide('yellow-cross', start, opening, exercise);
    expect(guide.actions[0].move).toBe('F');
    const progress: LessonProgress = { index: 0, facelets: start, wrongTurns: [] };
    const vertical = cubeMove(start, top);
    const halfway = replanLessonAlignment(guide, progress, vertical)!;
    expect(halfway.actions[0].move).toMatch(/^U'?$/);
    const horizontal = cubeMove(vertical, top);
    const halfwayProgress = { ...progress, facelets: vertical };
    const second = observeLessonTurn(halfway, halfwayProgress, horizontal, top);
    const next = second.wrongTurns?.length
      ? replanLessonAlignment(halfway, halfwayProgress, horizontal)?.actions[0]
      : halfway.actions[second.index];
    expect(next).toMatchObject({ before: horizontal, move: 'F' });
    const otherStart = replanLessonAlignment(guide, progress, horizontal)!;
    expect(otherStart.actions[0].move).toBe('F');
    expect(otherStart.reached).toBe(guide.reached);
    expect(lessonGoalReached('yellow-cross', otherStart.actions.at(-1)!.after)).toBe(true);
  });

  it('keeps the same horizontal-line formula when the opposite center is in front', () => {
    const guide = buildLessonGuide('yellow-cross', start, opening, 0);
    const grip = `${PRACTICE_GRIP} y2`;
    const aligned = replanLessonAlignment(guide, { index: 0, facelets: start, wrongTurns: [] }, start, grip)!;
    expect(aligned.actions[0]).toMatchObject({ move: 'F', pose: grip, rotation: '', deviceAlg: orientedFaceColors(grip).F });
    expect(aligned.reached!(aligned.actions.at(-1)!.after)).toBe(true);
  });

  it.each([['yellow-cross', 1], ['yellow-face', 0]] as const)(
    'replans a top adjustment in %s case %i without changing the exercise goal', (stage, exercise) => {
      const start = lessonStart(stage, 0, undefined, exercise);
      const opening = start.deviceAlg.split(' ');
      const guide = buildLessonGuide(stage, start.facelets, opening, exercise);
      const progress = { index: 0, facelets: start.facelets, wrongTurns: [] };
      const next = cubeMove(start.facelets, top + '2');
      const aligned = replanLessonAlignment(guide, progress, next)!;
      expect(aligned.actions[0].before).toBe(next);
      expect(aligned.reached).toBe(guide.reached);
      expect(aligned.reached!(aligned.actions.at(-1)!.after)).toBe(true);
    },
  );

  it('accepts a top adjustment at a later teaching group after the dot formula', () => {
    const dot = lessonStart('yellow-cross', 0, 'dot');
    const opening = dot.deviceAlg.split(' ');
    const guide = buildLessonGuide('yellow-cross', dot.facelets, opening);
    const index = guide.actions.findIndex((action, index) => index > 0 && action.group.rotationIndex === 0);
    expect(index).toBeGreaterThan(0);
    const { before } = guide.actions[index];
    const move = top + '2';
    const rotated = cubeMove(before, move);
    const aligned = replanLessonAlignment(guide, { index, facelets: before, wrongTurns: [] }, rotated)!;
    expect(aligned.actions[0].before).toBe(rotated);
    expect(lessonGoalReached('yellow-cross', aligned.actions.at(-1)!.after)).toBe(true);
  });

  it('keeps correction for wrong layers and for deviations inside a formula', () => {
    const guide = buildLessonGuide('yellow-cross', start, opening, 0);
    const progress = { index: 0, facelets: start, wrongTurns: [] };
    const side = orientedFaceColors(PRACTICE_GRIP).R;
    const wrong = cubeMove(start, side);
    expect(replanLessonAlignment(guide, progress, wrong)).toBeUndefined();
    const [first, second] = guide.actions;
    const phaseState = cubeMove(second.before, top + '2');
    expect(replanLessonAlignment(guide, { ...progress, index: 1, facelets: first.after }, phaseState)).toBeUndefined();
  });
});

it('keeps the middle-layer y-prime in the formula, followed by the layer turn', () => {
  const actions = LBL_LESSON_RUNS.flatMap((_, variant) => {
    const start = lessonStart('middle', variant);
    return buildLessonGuide('middle', start.facelets, start.deviceAlg.split(' ')).actions;
  });
  const action = actions.find(step => step.rotation === "y'" && step.move === 'R' && step.group.rotationIndex > 0)!;
  expect(action).toBeDefined();
  const progress = { index: 0, facelets: action.before, wrongTurns: [] };
  const before = lessonFormulaHint(action, lessonRotationPending(action, progress, false));
  expect(before.current).toBe("y'");
  expect(before.pending[0]).toBe('R');
  const after = lessonFormulaHint(action, lessonRotationPending(action, progress, true));
  expect(after.done).toEqual([...before.done, "y'"]);
  expect(after.current).toBe('R');
  expect(after.pending).toEqual(before.pending.slice(1));
});

it.each([0, 1, 2, 3])('identifies the middle-layer edge through independent case %i', exercise => {
  const start = lessonStart('middle', 0, undefined, exercise);
  const guide = buildLessonGuide('middle', start.facelets, start.deviceAlg.split(' '), exercise);
  const target = guide.actions[0].targetPiece!;
  expect(new Set(guide.actions.map(action => action.targetPiece))).toEqual(new Set([target]));
  const edge = lessonTargetPiece(target)!;
  expect(edge.faces.every(face => 'RFLB'.includes(face))).toBe(true);
  expect(edge.stickers).toHaveLength(2);
});

it('tracks each target during alignment, insertion and regrips in the full middle stage', () => {
  const start = lessonStart('middle', 0);
  const guide = buildLessonGuide('middle', start.facelets, start.deviceAlg.split(' '));
  const groups = new Map<string[], string>();
  for (const action of guide.actions) {
    const target = action.targetPiece!;
    expect(lessonTargetPiece(target)?.faces.every(face => 'RFLB'.includes(face))).toBe(true);
    expect(groups.get(action.group.moves) ?? target).toBe(target);
    groups.set(action.group.moves, target);
  }
  expect(new Set(groups.values()).size).toBeGreaterThan(1);
});

it('undoes a multi-turn error one turn at a time and returns to the same lesson step', () => {
  const start = lessonStart('middle', 0);
  const guide = buildLessonGuide('middle', start.facelets, start.deviceAlg.split(' '));
  const [action] = guide.actions;
  let progress: LessonProgress = { index: 0, facelets: action.before, wrongTurns: [] };
  for (const move of ['D', 'R', 'D', 'R', 'D', 'R']) {
    progress = observeLessonTurn(guide, progress, cubeMove(progress.facelets, move), move);
  }
  expect(progress.wrongTurns).toHaveLength(6);
  for (let remaining = 5; remaining >= 0; remaining--) {
    const undo = lessonMoveHint(action, progress)!;
    expect(undo).toMatch(/^[URFDLB][2']?$/);
    const deviceMove = normalizeWcaScramble(`${action.pose} ${undo}`)!;
    progress = observeLessonTurn(guide, progress, cubeMove(progress.facelets, deviceMove), deviceMove);
    expect(progress.wrongTurns).toHaveLength(remaining);
  }
  expect(progress.facelets).toBe(action.before);
  expect(progress.index).toBe(0);
  expect(lessonMoveHint(action, progress)).toBe(action.move);
});

// With yellow up, the clockwise viewer yaw maps to +Z in the GAN sensor frame.
// Start with a non-identity heading to exercise calibration as well as the frame conversion.
const gyroHome = quatMul(SENSOR_BASES.rotX90, SENSOR_BASES.rotZ90);
const ganYaw = (degrees: number) => quatMul(gyroHome, {
  w: Math.cos(degrees * Math.PI / 360), x: 0, y: 0, z: Math.sin(degrees * Math.PI / 360),
});

it.each(['x', "z'", 'x y'])('recognizes the GAN target grip for %s even across lesson steps', rotation => {
  const tracker = new LessonRotationTracker();
  const step = { rotation, pose: PRACTICE_GRIP + ' ' + rotation };
  const mount = SENSOR_BASES.rotX90;
  const relative = quatMul(quatInverse(notationQuaternion(PRACTICE_GRIP)), notationQuaternion(step.pose));
  const raw = quatMul(gyroHome, quatMul(quatMul(mount, relative), quatInverse(mount)));
  const changes: (Quat | null)[] = [];
  const unsubscribe = tracker.subscribeGrip(() => changes.push(tracker.getGrip()));
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  tracker.observe(raw, 80, step, 'gan-v4');
  tracker.observe(raw, 100, step, 'gan-v4');
  expect(tracker.observe(raw, 120, step, 'gan-v4')).toBe(true);
  expect(tracker.observe(raw, 140, step, 'gan-v4')).toBe(false);
  expect(matchesLessonRotation(tracker.getGrip(), { ...step })).toBe(true);
  expect(changes).toHaveLength(2);
  tracker.calibrateGrip(140);
  expect(matchesLessonRotation(tracker.getGrip(), step)).toBe(false);
  unsubscribe();
  tracker.reset();
  expect(changes).toHaveLength(3);
});

it('keeps the display still while inspecting the cube and until a real regrip settles', () => {
  const tracker = new LessonRotationTracker();
  expect(tracker.liveOrientation.current).toBeNull();
  tracker.observe(ganYaw(0), 0, undefined, 'gan-v4');
  const initial = tracker.liveOrientation.current!;
  expect(quatAngleTo(initial, notationQuaternion(PRACTICE_GRIP))).toBeCloseTo(0);
  const tilt = { w: Math.cos(Math.PI / 36), x: Math.sin(Math.PI / 36), y: 0, z: 0 };
  for (const [index, sample] of [ganYaw(-6), quatMul(ganYaw(7), tilt), ganYaw(30), ganYaw(0)].entries()) {
    tracker.observe(sample, (index + 1) * 40, undefined, 'gan-v4');
    expect(tracker.liveOrientation.current).toBe(initial);
    expect(tracker.takeGripUpdate()).toBeUndefined();
  }
  feedGyroTurn(tracker, gyroHome, ganYaw(90), 260);
  tracker.observe(ganYaw(90), 320, undefined, 'gan-v4');
  expect(tracker.liveOrientation.current).toBe(initial);
  tracker.confirm(undefined, 399);
  expect(tracker.liveOrientation.current).toBe(initial);
  tracker.confirm(undefined, 400);
  expect(tracker.takeGripUpdate()).toBe('turn');
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(`${PRACTICE_GRIP} y`))).toBeCloseTo(0);
});

function feedGyroTurn(tracker: LessonRotationTracker, from: Quat, to: Quat, at: number, step?: { pose: string; rotation: string }) {
  for (const [index, fraction] of [.25, .5, .75, 1].entries()) {
    expect(tracker.observe(quatSlerp(from, to, fraction), at - (3 - index) * 20, step, 'gan-v4')).toBe(false);
  }
}

it('warns only after a continuous, settled change away from the calibrated grip', () => {
  const tracker = new LessonRotationTracker();
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  feedGyroTurn(tracker, gyroHome, ganYaw(90), 120);
  expect(tracker.gripCorrection(PRACTICE_GRIP, 120)).toBeUndefined();
  tracker.observe(ganYaw(90), 180, undefined, 'gan-v4');
  tracker.confirm(undefined, 260);
  expect(tracker.gripCorrection(PRACTICE_GRIP, 260)).toBeUndefined();
  expect(tracker.gripCorrection(PRACTICE_GRIP, 470)).toBe("y'");
  feedGyroTurn(tracker, ganYaw(90), gyroHome, 520);
  tracker.observe(gyroHome, 580, undefined, 'gan-v4');
  tracker.confirm(undefined, 660);
  expect(tracker.gripCorrection(PRACTICE_GRIP, 660)).toBeUndefined();
});

it.each(['x', "z'", 'y2', 'x y'])('guides the settled %s grip back to the current lesson pose', rotation => {
  const tracker = new LessonRotationTracker();
  const target = PRACTICE_GRIP + " y'";
  const displaced = target + ' ' + rotation;
  const relative = quatMul(quatInverse(notationQuaternion(PRACTICE_GRIP)), notationQuaternion(displaced));
  const mount = SENSOR_BASES.rotX90;
  const sample = quatMul(gyroHome, quatMul(quatMul(mount, relative), quatInverse(mount)));
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  tracker.calibrateGrip(0);
  feedGyroTurn(tracker, gyroHome, sample, 120);
  tracker.observe(sample, 180, undefined, 'gan-v4');
  tracker.confirm(undefined, 260);
  expect(tracker.gripCorrection(target, 260)).toBeUndefined();
  const correction = tracker.gripCorrection(target, 470);
  expect(correction).toBeTruthy();
  expect(quatAngleTo(notationQuaternion(displaced + ' ' + correction), notationQuaternion(target))).toBeCloseTo(0);
});

it('follows turns relative to a manual calibration until the connection resets', () => {
  const tracker = new LessonRotationTracker();
  expect(tracker.calibrateGrip(0)).toBe(false);
  tracker.observe(ganYaw(90), 10, undefined, 'gan-v4');
  expect(tracker.calibrateGrip(2000)).toBe(false);
  tracker.observe(ganYaw(90), 2100, undefined, 'gan-v4');
  expect(tracker.calibrateGrip(3100)).toBe(true);
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(PRACTICE_GRIP))).toBeCloseTo(0);

  tracker.observe(ganYaw(90), 3150, undefined, 'gan-v4');
  feedGyroTurn(tracker, ganYaw(90), ganYaw(180), 3250);
  tracker.observe(ganYaw(180), 3310, undefined, 'gan-v4');
  tracker.confirm(undefined, 3390);
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(PRACTICE_GRIP + ' y'))).toBeCloseTo(0);

  tracker.reset();
  expect(tracker.calibrateGrip(3400)).toBe(false);
  expect(tracker.liveOrientation.current).toBeNull();
});

it('keeps both the screen and the formula on the calibrated front through partial turns', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + " y'", rotation: "y'" };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  const initial = tracker.liveOrientation.current;
  let at = 0;
  for (const degrees of [30, -45, 25, -55, -75]) {
    expect(tracker.observe(ganYaw(degrees), at += 60, step, 'gan-v4')).toBe(false);
    expect(tracker.observe(ganYaw(degrees), at += 60, step, 'gan-v4')).toBe(false);
    expect(tracker.confirm(step, at += 80)).toBe(false);
    expect(tracker.takeGripUpdate()).toBeUndefined();
    expect(tracker.liveOrientation.current).toBe(initial);
  }
  expect(tracker.observe(ganYaw(-90), at += 60, step, 'gan-v4')).toBe(false);
  expect(tracker.observe(ganYaw(-90), at += 60, step, 'gan-v4')).toBe(false);
  expect(tracker.confirm(step, at += 80)).toBe(true);
  expect(tracker.takeGripUpdate()).toBe('turn');
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(step.pose))).toBeCloseTo(0);
});

it.each([['y', 90], ["y'", -90], ['y2', 180]] as const)(
  'detects a fast %s even when Bluetooth only reports the endpoints', (rotation, degrees) => {
    const tracker = new LessonRotationTracker();
    tracker.observe(gyroHome, 0, undefined, 'gan-v4');
    const initial = tracker.liveOrientation.current;
    tracker.observe(ganYaw(degrees), 500, undefined, 'gan-v4');
    tracker.confirm(undefined, 640);
    expect(tracker.liveOrientation.current).toBe(initial);
    expect(tracker.takeGripUpdate()).toBeUndefined();

    tracker.observe(ganYaw(degrees), 690, undefined, 'gan-v4');
    expect(tracker.takeGripUpdate()).toBe('turn');
    expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(PRACTICE_GRIP + ' ' + rotation))).toBeCloseTo(0);
  },
);

it('keeps the current front when a single gyro packet looks like a quarter turn', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + ' y', rotation: 'y' };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  const initial = tracker.liveOrientation.current;
  expect(tracker.observe(ganYaw(90), 80, step, 'gan-v4')).toBe(false);
  expect(tracker.confirm(step, 230)).toBe(false);
  expect(tracker.observe(gyroHome, 240, step, 'gan-v4')).toBe(false);
  expect(tracker.observe(gyroHome, 310, step, 'gan-v4')).toBe(false);
  expect(tracker.liveOrientation.current).toBe(initial);
  expect(tracker.takeGripUpdate()).toBeUndefined();
});

it('keeps a valid guided turn through an isolated invalid gyro packet and a short burst', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + " y'", rotation: "y'" };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  expect(tracker.observe(ganYaw(-90), 100, step, 'gan-v4')).toBe(false);
  expect(tracker.observe({ w: 0, x: 0, y: 0, z: 0 }, 110, step, 'gan-v4')).toBe(false);
  expect(tracker.observe(ganYaw(-90), 120, step, 'gan-v4')).toBe(false);
  expect(tracker.confirm(step, 240)).toBe(true);
  expect(tracker.takeGripUpdate()).toBe('turn');
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(step.pose))).toBeCloseTo(0);
});

it('identifies a new front during a free y turn with changing hand tilt', () => {
  const tracker = new LessonRotationTracker();
  const tilted = (degrees: number) => {
    const half = degrees * Math.PI / 360;
    return quatMul(ganYaw(90), { w: Math.cos(half), x: Math.sin(half), y: 0, z: 0 });
  };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  feedGyroTurn(tracker, gyroHome, tilted(28), 120);
  tracker.observe(tilted(40), 190, undefined, 'gan-v4');
  tracker.confirm(undefined, 260);
  expect(tracker.takeGripUpdate()).toBe('turn');
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(PRACTICE_GRIP + ' y'))).toBeCloseTo(0);
});

it.each([['y', 90], ["y'", -90], ['y2', 180], ['y2', -180]] as const)(
  'confirms %s only after the correct white-bottom gyro turn (%s°) settles', (rotation, yaw) => {
    const tracker = new LessonRotationTracker();
    const step = { pose: PRACTICE_GRIP + ' ' + rotation, rotation };
    tracker.observe(gyroHome, 0, undefined, 'gan-v4');
    const wrong = ganYaw(yaw === 90 ? -90 : 90);
    feedGyroTurn(tracker, gyroHome, wrong, 120, step);
    expect(tracker.observe(wrong, 180, step, 'gan-v4')).toBe(false);
    expect(tracker.confirm(step, 260)).toBe(false);
    const correct = ganYaw(yaw);
    feedGyroTurn(tracker, wrong, correct, 320, step);
    expect(tracker.observe(correct, 380, step, 'gan-v4')).toBe(false);
    expect(tracker.confirm(step, 459)).toBe(false);
    expect(tracker.confirm(step, 460)).toBe(true);
    expect(tracker.confirm(step, 461)).toBe(false);
    expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(step.pose))).toBeCloseTo(0);
  },
);

it('keeps the formula waiting when the cube moves while the sensor is disconnected', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + " y'", rotation: "y'" };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  tracker.interrupt();
  const afterGap = ganYaw(-90);
  for (const at of [500, 580, 660]) expect(tracker.observe(afterGap, at, step, 'gan-v4')).toBe(false);
  expect(tracker.takeGripUpdate()).toBe('resumed');
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(PRACTICE_GRIP))).toBeCloseTo(0);
  expect(tracker.observe(gyroHome, 720, step, 'gan-v4')).toBe(false);
  feedGyroTurn(tracker, gyroHome, afterGap, 840, step);
  expect(tracker.observe(afterGap, 900, step, 'gan-v4')).toBe(false);
  expect(tracker.confirm(step, 980)).toBe(true);
  expect(tracker.takeGripUpdate()).toBe('turn');
});

it('recognizes a requested y-prime with a modest sensor heading offset', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + " y'", rotation: "y'" };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  for (let at = 80; at <= 1600; at += 80) tracker.observe(ganYaw(9 * at / 1600), at, undefined, 'gan-v4');
  feedGyroTurn(tracker, ganYaw(9), ganYaw(-81), 1720, step);
  expect(tracker.observe(ganYaw(-81), 1780, step, 'gan-v4')).toBe(false);
  expect(tracker.confirm(step, 1860)).toBe(true);
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(step.pose))).toBeCloseTo(0);
});

it('recognizes a correct yaw while the cube is naturally tilted', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + " y'", rotation: "y'" };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  const tilt = { w: Math.cos(Math.PI / 12), x: Math.sin(Math.PI / 12), y: 0, z: 0 };
  const correct = quatMul(ganYaw(-90), tilt);
  feedGyroTurn(tracker, gyroHome, correct, 120, step);
  expect(tracker.observe(correct, 200, step, 'gan-v4')).toBe(false);
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(PRACTICE_GRIP))).toBeCloseTo(0);
  expect(tracker.observe(correct, 270, step, 'gan-v4')).toBe(true);
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(step.pose))).toBeCloseTo(0);
});

it('recognizes the target front center while pitch and roll change', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + " y'", rotation: "y'" };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  const tilted = (pitchDegrees: number, rollDegrees: number) => {
    const pitch = pitchDegrees * Math.PI / 360;
    const roll = rollDegrees * Math.PI / 360;
    // Work in viewer axes; the GAN sensor's Z axis is yaw, not roll.
    const viewerTilt = quatMul(
      { w: Math.cos(pitch), x: Math.sin(pitch), y: 0, z: 0 },
      { w: Math.cos(roll), x: 0, y: 0, z: Math.sin(roll) },
    );
    const home = notationQuaternion(PRACTICE_GRIP);
    const pose = quatMul(quatMul(notationQuaternion("y'"), viewerTilt), home);
    const relative = quatMul(quatInverse(home), pose);
    const mount = SENSOR_BASES.rotX90;
    return quatMul(gyroHome, quatMul(quatMul(mount, relative), quatInverse(mount)));
  };
  feedGyroTurn(tracker, gyroHome, tilted(43, 44), 120, step);
  expect(tracker.observe(tilted(35, 39), 190, step, 'gan-v4')).toBe(false);
  expect(tracker.observe(tilted(45, 40), 260, step, 'gan-v4')).toBe(true);
  expect(quatAngleTo(tracker.liveOrientation.current!, notationQuaternion(step.pose))).toBeCloseTo(0);
});

it('cancels a pending confirmation when the cube leaves the target before the hold', () => {
  const tracker = new LessonRotationTracker();
  const step = { pose: PRACTICE_GRIP + " y'", rotation: "y'" };
  tracker.observe(gyroHome, 0, undefined, 'gan-v4');
  feedGyroTurn(tracker, gyroHome, ganYaw(-90), 100, step);
  expect(tracker.observe(ganYaw(-90), 160, step, 'gan-v4')).toBe(false);
  expect(tracker.confirmationAt()).toBe(240);
  expect(tracker.confirm(step, 239)).toBe(false);
  expect(tracker.observe(ganYaw(-130), 239, step, 'gan-v4')).toBe(false);
  expect(tracker.confirm(step, 240)).toBe(false);
});

it('guides a setup in the white-bottom, red-front grip and completes it from reported facelets', () => {
  expect(orientedFaceColors(PRACTICE_GRIP)).toMatchObject({ U: 'D', D: 'U', F: 'R' });
  expect(normalizeWcaScramble(`${PRACTICE_GRIP} F`)).toBe('R');
  const preset = lessonStart('cross', 0);
  const controller = createSmartCubeGuidanceController({ solve: async () => null });
  controller.setConnected(true);
  controller.setContext({ id: 'cross', scramble: preset.scramble, orientation: PRACTICE_GRIP, targetFacelets: preset.facelets });
  let state = SOLVED_3X3;
  controller.syncFacelets(state);
  for (const move of preset.deviceAlg.split(' ')) {
    expect(controller.snapshot().hint?.current).toBe(normalizeWcaScramble(`${PRACTICE_GRIP} ${move}`));
    state = cubeMove(state, move);
    controller.observe(state, move);
  }
  expect(state).toBe(preset.facelets);
  expect(controller.snapshot().match).toBe(true);
  controller.dispose();
});

it('keeps the daisy as free scrambling without a generated target', () => {
  expect(drawLessonSetupTarget('daisy', SOLVED_3X3)).toBeUndefined();
});

it('offers direct practice when the previous goal is met and the current one is unfinished', () => {
  const render = (facelets: string) => renderToStaticMarkup(createElement(ConnectedLesson, {
    stage: 'corners', facelets, moves: { current: null }, gyro: { current: null },
    rotationTracker: new LessonRotationTracker(), calibrationRevision: 0, onNext: () => {},
  }));
  const ready = render(lessonStart('corners', 0, undefined, 0).facelets);
  expect(ready).toMatch(/开始练习|Start practice/);
  expect(ready).not.toMatch(/开始摆题|Start setup/);
  for (const facelets of [lessonStart('daisy', 0).facelets, SOLVED_3X3]) {
    expect(render(facelets)).toMatch(/开始摆题|Start setup/);
  }
});

it('samples varied white-cross states for the whole corner chapter', () => {
  let seed = 17;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const starts = Array.from({ length: 12 }, () => drawLessonSetupTarget('corners', SOLVED_3X3, undefined, undefined, rng)!.facelets);
  expect(new Set(starts).size).toBe(starts.length);
  for (const start of starts) {
    expect(validateFacelet(start)).toBeNull();
    expect(lessonGoalReached('cross', start)).toBe(true);
    expect(lessonGoalReached('corners', start)).toBe(false);
  }
});

it('solves exact randomized targets from a scrambled cube in all seven guided chapters', async () => {
  initSync({ module: new Uint8Array(readFileSync(new URL('../wasm/m2p/m2p_wasm_bg.wasm', import.meta.url))) });
  const solver = new Min2Phase();
  const start = lessonStart('daisy', 0);
  let seed = 7;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  try {
    for (const stage of LBL_LESSON_STAGE_IDS.filter(stage => stage !== 'daisy')) {
      const target = drawLessonSetupTarget(stage, start.facelets, undefined, undefined, rng)!.facelets;
      expect(lessonCanStart(stage, target)).toBe(true);
      const alg = await solveLessonSetupPath({ source: start.facelets, target }, async relative =>
        solver.solveEx(cubieToFacelet(relative), MAX_LESSON_SETUP_MOVES, 300_000, 0, 2));
      expect(alg, stage).toBeTruthy();
      expect(alg!.split(' ').length).toBeLessThanOrEqual(MAX_LESSON_SETUP_MOVES);
      expect(applyScramble(alg!, start.facelets)).toBe(target);
      const guide = buildLessonGuide(stage, target, [...start.deviceAlg.split(' '), ...alg!.split(' ')]);
      expect(lessonGoalReached(stage, guide.actions.at(-1)!.after)).toBe(true);
    }
  } finally {
    solver.free();
  }
});

it('rejects a path that reaches another eligible setup instead of the drawn target', async () => {
  const line = lessonStart('yellow-cross', 0, 'line');
  const dot = lessonStart('yellow-cross', 0, 'dot');
  expect(lessonCanStart('yellow-cross', line.facelets)).toBe(true);
  expect(await solveLessonSetupPath({ source: SOLVED_3X3, target: dot.facelets }, async () => line.deviceAlg)).toBeNull();
});

it('feeds a relative setup path to the live guidance in the white-bottom grip', async () => {
  const source = SOLVED_3X3;
  const alg = "R U2";
  const target = applyScramble(alg);
  const controller = createSmartCubeGuidanceController({
    solve: (from, to) => solveLessonSetupPath({ source: from, target: to }, async () => alg),
  });
  try {
    controller.setConnected(true);
    controller.setContext({ id: 'setup', scramble: '', orientation: PRACTICE_GRIP, targetFacelets: target });
    controller.syncFacelets(source);
    await vi.waitFor(() => expect(controller.snapshot().hint?.current).toBe('F'));
    const interim = cubeMove(source, 'R');
    controller.observe(interim, 'R');
    expect(controller.snapshot().match).toBe(false);
    controller.observe(target, 'U2');
    expect(controller.snapshot().match).toBe(true);
  } finally {
    controller.dispose();
  }
});

describe('individual smart practice cases', () => {
  const cases = LBL_LESSON_STAGE_IDS.flatMap(stage => smartPracticeCases(stage).map(item => ({ stage, ...item })));

  it('lists the independent cases in teaching order and keeps the daisy as a single stage', () => {
    expect(cases).toHaveLength(21);
    expect(smartPracticeCases('daisy')).toEqual([]);
    expect(smartPracticeCases('corners').map(item => item.id)).toEqual([0, 2, 3, 1]);
    expect(smartPracticeCases('cross').map(item => item.value)).toEqual(['white-edge']);
  });

  it.each(cases)('plans and completes $stage/$id', ({ stage, id }) => {
    const presets = lessonCase(stage, id).presets;
    expect(presets.length).toBeGreaterThan(1);
    for (let index = 0; index < presets.length; index++) {
      const start = lessonStart(stage, index, undefined, id);
      expect(lessonCanStart(stage, start.facelets, undefined, id)).toBe(true);
      const guide = buildLessonGuide(stage, start.facelets, start.deviceAlg.split(' '), id);
      expect(guide.reached!(start.facelets)).toBe(false);
      let progress: LessonProgress = { index: 0, facelets: start.facelets, wrongTurns: [] };
      for (const [index, action] of guide.actions.entries()) {
        if (stage === 'cross' || stage === 'corners' || stage === 'middle') {
          expect(action.targetPiece).toBe(guide.actions[0].targetPiece);
          expect(lessonTargetPiece(action.targetPiece ?? '')?.stickers).toHaveLength(stage === 'corners' ? 3 : 2);
        }
        if (['yellow-cross', 'yellow-face', 'corner-position', 'edge-position'].includes(stage)) expect(action.rotation).toBe('');
        progress = observeLessonTurn(guide, progress, action.after);
        expect(progress.index).toBe(index + 1);
      }
      expect(guide.reached!(progress.facelets)).toBe(true);
      if ((stage === 'yellow-cross' || stage === 'edge-position') && id === 2
        || stage === 'corner-position' && id === 1 || stage === 'yellow-face' && Number(id) >= 2) {
        expect(lessonGoalReached(stage, progress.facelets)).toBe(false);
      }
    }
  });

  it('draws from the selected independent exercise', () => {
    const target = drawLessonSetupTarget('cross', SOLVED_3X3, 'white-edge')!;
    expect(lessonCanStart('cross', target.facelets, undefined, 'white-edge')).toBe(true);
    expect(lessonCanStart('cross', target.facelets)).toBe(false);
  });

  it('distinguishes the three top-cross cases', () => {
    const elbow = lessonStart('yellow-cross', 0, undefined, 1);
    expect(lessonCanStart('yellow-cross', elbow.facelets, undefined, 0)).toBe(false);
    expect(lessonCanStart('yellow-cross', elbow.facelets, undefined, 2)).toBe(false);
  });
});

describe('full-stage setup draws', () => {
  const stages = LBL_LESSON_STAGE_IDS.filter(stage => smartPracticeCases(stage).length > 1);

  it('assigns equal draw intervals to the available case types and leaves single-case chapters on their full-stage setup', () => {
    for (const stage of stages) {
      const cases = smartPracticeCases(stage);
      const draws = cases.flatMap((_, index) => [0.1, 0.9].map(offset =>
        drawSmartPracticeCase(stage, () => (index + offset) / cases.length)?.id));
      expect(draws).toEqual(cases.flatMap(({ id }) => [id, id]));
    }
    expect(drawSmartPracticeCase('daisy')).toBeUndefined();
    expect(drawSmartPracticeCase('cross')).toBeUndefined();
  });

  it.each(stages.filter(stage => stage !== 'corners' && stage !== 'middle'))('draws each %s case for whole-stage practice', stage => {
    const cases = smartPracticeCases(stage);
    for (const [index, entry] of cases.entries()) {
      const rng = () => (index + 0.5) / cases.length;
      const target = drawLessonSetupTarget(stage, SOLVED_3X3, undefined, undefined, rng)!;
      expect(target.title).toEqual(entry.example.title);
      expect(lessonCanStart(stage, target.facelets, undefined, entry.id)).toBe(true);
      expect(lessonCanStart(stage, target.facelets)).toBe(true);
    }
  });
});

describe('daisy free scramble', () => {
  const percent = (alg: string) => daisyScramblePercent(applyScramble(alg));

  it('updates from the current state instead of accumulating turns', () => {
    expect(percent('')).toBe(0);
    expect(percent('R')).toBeGreaterThan(0);
    expect(percent('R')).toBeLessThan(100);
    expect(percent("R R'")).toBe(0);
    expect(percent('R2')).toBeLessThan(100);
  });

  it('requires white edges to be at least three turns away from either target', () => {
    expect(percent('U D')).toBe(67);
    expect(percent(DAISY_PRACTICE_TARGET + ' U')).toBe(percent(DAISY_PRACTICE_TARGET));
    expect(percent(DAISY_PRACTICE_TARGET + ' F R')).toBeLessThan(100);
  });

  it('shows the live scramble score and enables start only at 100 percent', () => {
    const render = (facelets: string) => renderToStaticMarkup(createElement(ConnectedLesson, {
      stage: 'daisy', facelets, moves: { current: null }, gyro: { current: null },
      rotationTracker: new LessonRotationTracker(), calibrationRevision: 0, onNext: () => {},
    }));
    const solved = render(SOLVED_3X3);
    expect(solved).toContain('aria-valuenow="0"');
    expect(solved).toMatch(/<button[^>]+disabled=""/);
    const mixed = render(lessonStart('daisy', 0).facelets);
    expect(mixed).toContain('aria-valuenow="100"');
    expect(mixed).not.toMatch(/<button[^>]+disabled=""/);
    expect(mixed).toContain('data-phase="prepare"');
  });

  it('passes a mixed scramble that can start the live lesson', () => {
    const start = lessonStart('daisy', 0);
    expect(percent(start.scramble)).toBe(100);
    const guide = buildLessonGuide('daisy', start.facelets, start.deviceAlg.split(' '));
    expect(lessonGoalReached('daisy', guide.actions.at(-1)!.after)).toBe(true);
  });
});

describe('live daisy guidance', () => {
  function guideFrom(setup: string) {
    const alg = normalizeWcaScramble(`${PRACTICE_GRIP} ${setup}`)!;
    return buildLessonGuide('daisy', applyScramble(alg), alg.split(' '));
  }

  it.each([["R'", 'R'], ['L', "L'"], ['R2', 'R2'], ['L2', 'L2']])('keeps the current grip when %s can be restored by %s', (setupTurn, answer) => {
    const guide = guideFrom(`${DAISY_PRACTICE_TARGET} ${setupTurn}`);
    expect(guide.actions.map(({ move, rotation }) => ({ move, rotation }))).toEqual([{ move: answer, rotation: '' }]);
  });

  it.each(['B', "B'", 'B2'])('rotates to a taught lift when the target is reached by %s in the starting grip', setupTurn => {
    const guide = guideFrom(`${DAISY_PRACTICE_TARGET} ${setupTurn}`);
    expect(guide.actions).toHaveLength(1);
    const [action] = guide.actions;
    expect(action.rotation).toMatch(/^y[2']?$/);
    expect(setupTurn === 'B2' ? ['L2', 'R2'] : ["L'", 'R']).toContain(action.move);
    expect(action.targetPiece).toBe('DB');
  });

  it('uses only taught turns and identifies each of the four edges in a complete practice', () => {
    const guide = guideFrom(lessonStart('daisy', 0).scramble);
    expect(new Set(guide.actions.map(action => action.targetPiece))).toEqual(new Set(['DF', 'DR', 'DB', 'DL']));
    for (const action of guide.actions) {
      expect(action.move).toMatch(/^(?:U[2']?|F|R2?|L[2'])$/);
      if (action.move === 'F') expect([3, 4]).toContain(action.content?.caseIndex);
    }
  });

  it.each([false, true])('keeps the target stickers bright through a regrip and lift with gray mode %s', grayMode => {
    const setup = `${DAISY_PRACTICE_TARGET} F2`;
    const opening = normalizeWcaScramble(`${PRACTICE_GRIP} ${setup}`)!;
    const [action] = guideFrom(setup).actions;
    expect(action.rotation).toMatch(/^y[2']?$/);
    const target = lessonTargetPiece(action.targetPiece!)!;
    expect(target).toEqual({ faces: ['U', 'R'], stickers: ['U5', 'R1'] });

    const cube = new Cube(3);
    try {
      const renderer = cube.instancedRenderer;
      renderer.setFaceColorOverride(CUBE_FILL);
      const stickers = new Set<string>(target.stickers);
      const color = new Color();
      const stickerIds = renderer.stickerSlots.map(slot => engineHomeSid(slot.cubeletInitial, slot.face, 3));
      const readColors = (mesh = renderer.staticSticker) => stickerIds.map((_, index) => {
        mesh.getColorAt(index, color);
        return color.getHex();
      });
      const originalColors = readColors();
      const focusedColors = stickerIds.map((id, index) => {
        if (stickers.has(id)) return originalColors[index];
        const gray = grayMode && !id.endsWith('4') && !WHITE_EDGE_STICKERS.includes(id);
        return new Color(dimFaceletColor(gray ? FM_FIXED_COLOR[FM_IGNORED]! : CUBE_FILL[id[0] as CubeFace])).getHex();
      });
      const overrides = practiceStickerColors(target.stickers, grayMode ? 'daisy' : undefined)!;
      expect(Object.keys(overrides)).toHaveLength(52);
      renderer.setStickerColorOverrides(overrides);
      const targetSlots = renderer.stickerSlots.filter((_, index) => stickers.has(stickerIds[index]));
      expect(targetSlots).toHaveLength(2);
      expect(targetSlots[0].cubeletInitial).toBe(targetSlots[1].cubeletInitial);
      const placements = [
        `${opening} ${PRACTICE_GRIP}`,
        `${opening} ${action.pose}`,
        `${opening} ${action.deviceAlg} ${action.pose}`,
      ];
      const positions = placements.map(alg => {
        cube.twister.setup(alg);
        expect(readColors()).toEqual(focusedColors);
        expect(readColors(renderer.movingSticker)).toEqual(focusedColors);
        const flags = renderer.staticSticker.geometry.getAttribute('aOutline');
        expect(renderer.stickerSlots.every((_, index) => flags.getX(index) === 0)).toBe(true);
        return [...cube.cubelets.values()].find(piece => piece.initial === targetSlots[0].cubeletInitial)!.index;
      });
      expect(new Set(positions).size).toBe(3);
      expect(renderer.movingSticker.geometry).toBe(renderer.staticSticker.geometry);
      renderer.setStickerColorOverrides(null);
      expect(readColors()).toEqual(originalColors);
    } finally {
      cube.dispose();
    }
  });

  it('clears the occupied slot before lifting and keeps the other petals', () => {
    const guide = guideFrom(`${DAISY_PRACTICE_TARGET} R' U'`);
    expect(guide.actions.map(({ move, rotation }) => ({ move, rotation }))).toEqual([
      { move: 'U', rotation: '' },
      { move: 'R', rotation: '' },
    ]);
  });
});
