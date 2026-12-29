/**
 * /sim 手部指法 rig — 手势分类映射回归。
 * 锁死 (轴, 层类别, 转向) → (weld/flick, 左/右手, 手指) 的约定:改映射 = 有意为之,
 * 顺手更新这里的 baseline(参照 docs/contributing/development.md「主动改 baseline 当 review 信号」)。
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import { gripNames, moves } from '@/app/[lang]/sim/grips/catalog';
import { withFormulaLessons } from '@/app/[lang]/sim/grips/techniqueLessons';
import { oppositePushDirection, parseNxnItems, type NxnPlayItem } from '@/app/[lang]/sim/nxnPlayItems';
import { pushRules } from '@/lib/push-notation';
import { planHomeStroke, gestureForLayers, classifyHandGesture, classifyLayers, gripQuat, simulateGrips, type HandGripNames } from '@/app/[lang]/sim/engine/hands/handsRig';

const BOTH_HOME: HandGripNames = { R: 'home', L: 'home' };
const R_DOWN: HandGripNames = { R: 'down', L: 'home' };

it('keeps inspection rotations on the timeline without treating later rotations as inspection', () => {
  const steps = (text: string) => withFormulaLessons(3, parseNxnItems(text))
    .map(item => item.kind === 'move' && [item.action.value, item.inspectionAxis]);
  expect(steps("x // insp\nR U' x")).toEqual([['x', 'x'], ['R', undefined], ["U'", undefined], ['x', undefined]]);
  expect(steps("// note\ny2 z' // Inspection\nx // 观察")).toEqual([['y2', 'y'], ["z'", 'z'], ['x', 'x']]);
  expect(steps('x R // insp\ny // insp')).toEqual(steps('x R y'));
});

it('pairs only opposite-hand upper flicks with an explicitly marked lower push', () => {
  for (const [text, dir] of [["U D'p", 1], ["U' Dp", -1], ["U D'", undefined], ['U Dp', undefined],
    ["U' D'p", undefined], ["U2 D'p", 1], ["U2' Dp", -1], ["U2 Dp", undefined], ["U2' D'p", undefined], ["Up D'p", undefined], ["U[R2:@C] D'p", undefined],
    ["U ↑D'p", undefined]] as const) {
    const [first, next] = withFormulaLessons(3, parseNxnItems(text));
    expect(oppositePushDirection(first, next), text).toBe(dir);
  }
  const [first, next] = parseNxnItems("U D'p");
  if (first.kind === 'move') expect(oppositePushDirection({ ...first, annotation: { finger: 'middle' } }, next)).toBeUndefined();
});

describe('same-hand upper and front quarter turns', () => {
  const middleSteps = (items: NxnPlayItem[], order: 2 | 3 | 4 = 3) =>
    withFormulaLessons(order, items).flatMap((it, i) => it.kind === 'move' && it.annotation?.finger === 'middle' ? [i + 1] : []);

  it.each([
    ['U F', [1]], ["U' F'", [1]], ['F U', [2]], ["F' U'", [2]],
    ['U F U', [1, 3]], ["F' U' F'", [2]],
    ['R U F', []], ["L' F' U'", []], ["R R' U F", [3]],
    ['L U F', [2]], ["R' F' U'", [3]], ['U ↑F', []],
    ["U F'", []], ["F U'", []], ['F U2', []], ['U f', []], ['U F2', []], ['Up F', []],
  ] as const)('selects the middle finger only on eligible steps of %s', (alg, expected) => {
    expect(middleSteps(parseNxnItems(alg))).toEqual(expected);
  });

  it('preserves written marks, paths, other orders and the original formula items', () => {
    const items = parseNxnItems('U F');
    expect(middleSteps(items)).toEqual([1]);
    expect(items[0]).not.toHaveProperty('annotation');
    for (const order of [2, 4] as const) expect(middleSteps(items, order)).toEqual([]);
    for (const index of [0, 1]) {
      const marked = items.map((it, i) => i === index ? { ...it, annotation: { contact: 'nail' as const } } : it);
      expect(middleSteps(marked)).toEqual([]);
    }
    expect(middleSteps(parseNxnItems('U F[R2:@C]'))).toEqual([]);
  });
});

it('uses the left index in both U directions for the single-handed A perms', () => {
  for (const dir of [1, -1] as const) {
    const stroke = planHomeStroke(3, BOTH_HOME, 'y', [2], dir, 1, true);
    expect(stroke).toMatchObject({ grip: 'home', gesture: { hand: 'L', finger: 'index',
      style: dir > 0 ? 'upPush' : 'indexHook' } });
  }
  expect(planHomeStroke(3, { L: 'down', R: 'home' }, 'z', [0], -1, 2, true)?.gesture)
    .toMatchObject({ hand: 'L', finger: 'pinky', finger2: 'ring' });
  expect(gestureForLayers('y', [2], 1, BOTH_HOME, undefined, 3)).toMatchObject({ hand: 'R' });
});

it('plays the underlined U2 prime in OLL 22 with the ordinary left index and middle relay', () => {
  const turn = (dir: 1 | -1, grips: HandGripNames, nail = false) =>
    gestureForLayers('y', [2], dir, grips, { quarters: 2, nail }, 3);
  expect(turn(-1, R_DOWN, true)).toEqual({
    kind: 'flick', hand: 'L', finger: 'index', finger2: 'middle', style: 'downPush',
  });
  for (const R of gripNames) for (const L of gripNames)
    expect(turn(-1, { R, L }, true)).toEqual(turn(-1, { R, L }));
  expect(turn(1, { R: 'home', L: 'down' }, true)).toMatchObject({ hand: 'R', finger2: 'ring' });
});

it('preserves viable entry grips for both ordinary upper quarters across the 25 grip pairs', () => {
  for (const L of gripNames) for (const R of gripNames) for (const dir of [1, -1] as const) {
    const grips = { L, R }, hand = dir > 0 ? 'R' : 'L', other = dir > 0 ? 'L' : 'R';
    const stroke = planHomeStroke(3, grips, 'y', [2], dir, 1)!;
    expect(stroke.gesture.finger).toBe('index');
    if (grips[hand] === 'home') {
      expect(stroke).toMatchObject({ upperEntry: 'back-pad', gesture: { hand, style: 'indexHook' } });
    } else if (hand === 'R' && R === 'up') {
      expect(stroke).toMatchObject({ grip: 'up', gesture: { hand, style: 'topPush' } });
    } else if (grips[other] === 'home') {
      expect(stroke).toMatchObject({ grip: 'home', gesture: { hand: other, style: 'upPush' } });
    } else {
      expect(stroke).toMatchObject({ grip: 'home', gesture: { hand, style: 'indexHook' } });
    }
  }
});

it('uses the seated index stroke after either hand regrips for a four-layer inner upper turn', () => {
  for (const dir of [1, -1] as const) {
    const hand = dir === 1 ? 'R' : 'L';
    for (const entry of gripNames.filter(name => name !== 'home')) {
      const stroke = planHomeStroke(4, { ...BOTH_HOME, [hand]: entry }, 'y', [2], dir, 1);
      expect(stroke?.grip).toBe('home');
      expect(stroke?.gesture).toMatchObject({ kind: 'flick', hand, finger: 'index', style: 'indexHook' });
    }
  }
});

it('uses the ring then little finger for the outer back half turn from each even-order grip pair', () => {
  for (const order of [2, 4]) for (const L of gripNames) for (const R of gripNames) {
    for (const dir of [-1, 1] as const) {
      const stroke = planHomeStroke(order, { L, R }, 'z', [0], dir, 2);
      const corner = (order - 1) * 32;
      expect(stroke?.bearing?.center.toArray()).toEqual([dir * corner, order * 32, -corner]);
      expect(stroke).toMatchObject({ grip: 'down', gesture: {
        kind: 'flick', hand: dir > 0 ? 'R' : 'L', finger: 'ring', finger2: 'pinky', style: 'lowerHook',
      } });
    }
  }
});

it('selects the front half-turn relay independently of either entry wrist across the three-order atlas', () => {
  const cube = new Cube(3);
  try {
    expect(gripNames.length ** 2 * moves.length).toBe(1800);
    for (const move of moves) {
      const turns = cube.table.convert(new TwistAction(move));
      const [{ group, twist }] = turns;
      for (const L of gripNames) for (const R of gripNames) {
        const stroke = planHomeStroke(3, { L, R }, group.axis as 'x' | 'y' | 'z', turns.map(t => t.group.layer),
          twist > 0 ? 1 : -1, Math.abs(twist));
        if (/^Fw?2'?$/.test(move)) {
          expect(stroke?.bearing?.center.toArray()).toEqual([move.endsWith("'") ? -64 : 64, 96, 64]);
          expect(stroke).toMatchObject({ grip: 'down', gesture: {
            kind: 'flick', hand: move.endsWith("'") ? 'L' : 'R', finger: 'index', finger2: 'middle', style: 'downPush',
          } });
        } else if (/^U2'?$/.test(move)) {
          expect(stroke).toMatchObject({ grip: 'home', gesture: {
            kind: 'flick', hand: twist > 0 ? 'R' : 'L', finger: 'index', finger2: 'middle', style: 'downPush',
          } });
        } else if (/^B2'?$/.test(move)) {
          expect(stroke?.bearing?.center.toArray()).toEqual([move.endsWith("'") ? 64 : -64, 96, -64]);
          expect(stroke?.bearing?.normal.toArray()).toEqual([0, 1, 0]);
          expect(stroke).toMatchObject({ grip: 'down', gesture: {
            hand: move.endsWith("'") ? 'R' : 'L', finger: 'ring', finger2: 'pinky',
          } });
        } else if (move === 'D' && L === 'down' && R !== 'down') {
          expect(stroke?.bearing?.center.toArray()).toEqual([96, -64, 0]);
          expect(stroke?.bearing?.normal.toArray()).toEqual([1, 0, 0]);
          expect(stroke).toMatchObject({ grip: 'home', gesture: { hand: 'R', finger: 'ring', style: 'lowerRingNail' } });
        } else if (move === "D'" && R === 'down') {
          expect(stroke?.bearing?.center.toArray()).toEqual([-96, -64, 0]);
          expect(stroke?.bearing?.normal.toArray()).toEqual([-1, 0, 0]);
          expect(stroke).toMatchObject({ grip: 'home', gesture: { hand: 'L', finger: 'ring', style: 'lowerRingNail' } });
        } else if (/^D'?$/.test(move)) {
          const prime = move.endsWith("'");
          expect(stroke?.bearing?.center.toArray()).toEqual([prime ? 64 : -64, -64, -96]);
          expect(stroke?.bearing?.normal.toArray()).toEqual([0, 0, -1]);
          expect(stroke?.gesture).toEqual({ kind: 'flick', hand: prime ? 'R' : 'L', finger: 'ring', style: 'bottomCornerPad' });
        } else if (/^Dw?2'?$/.test(move)) {
          const wide = move.includes('w');
          expect(stroke?.gesture).toMatchObject({ hand: twist < 0 ? 'L' : 'R',
            finger: wide ? 'pinky' : 'ring', finger2: wide ? 'ring' : 'pinky' });
          expect(stroke?.bearing?.center.toArray()).toEqual([twist < 0 ? -64 : 64, -64, -96]);
          expect(stroke?.bearing?.normal.toArray()).toEqual([0, 0, -1]);
        } else if (/^Bw2'?$/.test(move)) {
          expect(stroke?.gesture).toMatchObject({ hand: move.endsWith("'") ? 'R' : 'L', finger: 'pinky', finger2: 'ring' });
        } else if (/^[RLxyz]/.test(move)) {
          expect(stroke).toBeUndefined();
        }
      }
    }
  } finally { cube.dispose(); }
});

describe('classifyLayers', () => {
  it('二阶单层按外层用指，两层同转用双手抱转', () => {
    expect(classifyLayers([1], 2)).toBe('high');
    expect(classifyLayers([0], 2)).toBe('low');
    const whole = classifyLayers([0, 1], 2);
    expect(classifyHandGesture('x', whole, 1, BOTH_HOME)).toEqual({ kind: 'weld', hands: ['L', 'R'] });
  });

  it('外层 / 中层 / 宽层 / 整体', () => {
    expect(classifyLayers([2], 3)).toBe('high');   // R/U/F
    expect(classifyLayers([0], 3)).toBe('low');    // L/D/B
    expect(classifyLayers([1], 3)).toBe('mid');    // M/E/S
    expect(classifyLayers([0, 1, 2], 3)).toBe('whole'); // x/y/z
    expect(classifyLayers([1, 2], 3)).toBe('high');     // Rw/Uw/Fw 宽层按外层
    expect(classifyLayers([0, 1], 3)).toBe('low');      // Lw/Dw/Bw
    expect(classifyLayers([0, 2], 3)).toBe('whole');    // 双外层(理论态)兜底整体
  });
});

describe('classifyHandGesture', () => {
  it('R/L 外层 = 同侧手腕转 weld', () => {
    expect(classifyHandGesture('x', 'high', 1)).toEqual({ kind: 'weld', hands: ['R'] });
    expect(classifyHandGesture('x', 'high', -1)).toEqual({ kind: 'weld', hands: ['R'] });
    expect(classifyHandGesture('x', 'low', 1)).toEqual({ kind: 'weld', hands: ['L'] });
    expect(classifyHandGesture('x', 'low', -1)).toEqual({ kind: 'weld', hands: ['L'] });
  });

  it('U 族 = 转向分手的食指弹', () => {
    expect(classifyHandGesture('y', 'high', 1)).toEqual({ kind: 'flick', hand: 'R', finger: 'index' });  // U
    expect(classifyHandGesture('y', 'high', -1)).toEqual({ kind: 'flick', hand: 'L', finger: 'index' }); // U'
  });

  it('D/E 族 = 无名指弹', () => {
    expect(classifyHandGesture('y', 'low', -1)).toEqual({ kind: 'flick', hand: 'L', finger: 'ring' });  // D
    expect(classifyHandGesture('y', 'low', 1)).toEqual({ kind: 'flick', hand: 'R', finger: 'ring' });   // D'
    expect(classifyHandGesture('y', 'mid', -1)).toEqual({ kind: 'flick', hand: 'L', finger: 'ring' });  // E
  });

  it('F 族 = 拇指弹,B/S 族 / M 族 = 中指弹', () => {
    // F 使左列上行 → 左拇指沿 F 面上扫;F' 右列上行 → 右拇指(2026-07-04 新握姿实测定向)
    expect(classifyHandGesture('z', 'high', 1)).toEqual({ kind: 'flick', hand: 'L', finger: 'thumb' });  // F
    expect(classifyHandGesture('z', 'high', -1)).toEqual({ kind: 'flick', hand: 'R', finger: 'thumb' }); // F'
    expect(classifyHandGesture('z', 'mid', 1)).toEqual({ kind: 'flick', hand: 'R', finger: 'middle' });  // S
    expect(classifyHandGesture('z', 'low', -1)).toEqual({ kind: 'flick', hand: 'L', finger: 'middle' }); // B
    expect(classifyHandGesture('x', 'mid', -1)).toEqual({ kind: 'flick', hand: 'L', finger: 'middle' }); // M
    expect(classifyHandGesture('x', 'mid', 1)).toEqual({ kind: 'flick', hand: 'R', finger: 'middle' });  // M'
  });

  it('三阶双中握 M 用左无名指甲，M′ 用指腹，M2 和 M2′ 均用左无名指和中指接力', () => {
    const ring = { kind: 'flick', hand: 'L', finger: 'ring' };
    expect(classifyHandGesture('x', 'mid', -1, BOTH_HOME)).toEqual({ ...ring, style: 'middleSliceNail' });
    expect(classifyHandGesture('x', 'mid', 1, BOTH_HOME)).toEqual({ ...ring, style: 'middleSlicePad' });
    for (const dir of [-1, 1] as const) {
      expect(classifyHandGesture('x', 'mid', dir, BOTH_HOME, { quarters: 2 }))
        .toEqual({ ...ring, style: 'middleSlicePad', finger2: 'middle' });
    }
    for (const g of [classifyHandGesture('x', 'mid', -1, R_DOWN),
      classifyHandGesture('x', 'mid', -1, BOTH_HOME, undefined, true, 5)]) {
      expect(g).toEqual({ kind: 'flick', hand: 'L', finger: 'middle' });
    }
  });

  it('双手 home 握时 F 族 = 食指越顶(F 右食指→UFR,F\' 左食指→UFL)', () => {
    expect(classifyHandGesture('z', 'high', 1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'topPush' });  // F
    expect(classifyHandGesture('z', 'high', -1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'L', finger: 'index', style: 'topPush' }); // F'
    expect(classifyHandGesture('x', 'high', 1, BOTH_HOME)).toEqual({ kind: 'weld', hands: ['R'] }); // R 不受影响
  });

  it.each(['home', 'up', 'down', 'half', null] as const)('三阶右中起手 F / F2 由右食指从 U8 越顶，左手为 %s', (left) => {
    const grips: HandGripNames = { R: 'home', L: left };
    for (const quarters of [1, 2]) {
      expect(classifyHandGesture('z', 'high', 1, grips, { quarters }))
        .toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'topPush' });
    }
  });

  it('左下右中时，斜体 F 用左拇指，下划线 F 用右食指甲', () => {
    const grips = { R: 'home', L: 'down' } as const;
    expect(classifyHandGesture('z', 'high', 1, grips, { thumb: true }))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'thumb', style: 'thumbLift' });
    expect(classifyHandGesture('z', 'high', 1, grips, { nail: true }))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'frontIndexNail' });
  });

  it.each(['home', 'up', 'down', 'half', null] as const)('右中手单步 S 从 U5 下按，不受左手 %s 握姿影响', left => {
    const grips: HandGripNames = { R: 'home', L: left };
    expect(classifyHandGesture('z', 'mid', 1, grips))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'topPush' });
    expect(classifyHandGesture('z', 'mid', 1, grips, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'middle' });
    expect(classifyHandGesture('z', 'mid', -1, grips))
      .toEqual(left === 'home' ? { kind: 'flick', hand: 'L', finger: 'index', style: 'topPush' }
        : left === 'down' || left === 'up' ? { kind: 'flick', hand: 'R', finger: 'index', style: 'sliceNail' }
        : { kind: 'flick', hand: 'L', finger: 'middle' });
    for (const right of ['up', 'down', 'half'] as const) {
      expect(classifyHandGesture('z', 'mid', 1, { R: right, L: left }))
        .toEqual(left === 'home' && right !== 'half' ? { kind: 'flick', hand: 'L', finger: 'index', style: 'sliceNail' }
          : { kind: 'flick', hand: 'R', finger: 'middle' });
    }
  });

  it.each(['home', 'up', 'down', 'half', null] as const)('左中手单步 S-prime 从 U3 下按，不受右手 %s 握姿影响', right => {
    expect(classifyHandGesture('z', 'mid', -1, { R: right, L: 'home' }))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'index', style: 'topPush' });
    expect(classifyHandGesture('z', 'mid', -1, { R: right, L: 'home' }, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'middle' });
  });

  it.each(['home', 'up', 'down', 'half', null] as const)('三阶左中起手 F′ / F2′ 由左食指从 U6 越顶，右手为 %s', (right) => {
    for (const quarters of [1, 2]) {
      expect(classifyHandGesture('z', 'high', -1, { R: right, L: 'home' }, { quarters }))
        .toEqual({ kind: 'flick', hand: 'L', finger: 'index', style: 'topPush' });
    }
  });

  it.each(['home', 'up', 'down', 'half', null] as const)('下起手 F / F\' 单拨和双拨只看主动手，对侧为 %s', (other) => {
    for (const [hand, dir] of [['R', 1], ['L', -1]] as const) {
      const grips: HandGripNames = hand === 'R' ? { R: 'down', L: other } : { R: other, L: 'down' };
      expect(classifyHandGesture('z', 'high', dir, grips, { quarters: 1 }))
        .toEqual({ kind: 'flick', hand, finger: 'index', style: 'downPush' });
      expect(classifyHandGesture('z', 'high', dir, grips, { quarters: 2 }))
        .toEqual({ kind: 'flick', hand, finger: 'index', finger2: 'middle', style: 'downPush' });
    }
  });

  it.each([1, -1] as const)('双中手可显式用反侧食指甲顶 S，宽层和半转保持原手法 %s', dir => {
    const hand = dir > 0 ? 'R' : 'L', other = dir > 0 ? 'L' : 'R';
    expect(classifyHandGesture('z', 'mid', dir, BOTH_HOME, { nail: true }))
      .toEqual({ kind: 'flick', hand: other, finger: 'index', style: 'sliceNail' });
    const grips = { ...BOTH_HOME, [other]: 'down' as const };
    expect(classifyHandGesture('z', 'high', dir, grips, {}, false))
      .toEqual({ kind: 'flick', hand, finger: 'index', style: 'topPush' });
  });

  it('keeps the pocket U2 relay when a preceding turn changes either grip', () => {
    const relay = { kind: 'flick', hand: 'R', finger: 'index', finger2: 'middle' };
    expect(classifyHandGesture('y', 'high', 1, { R: 'home', L: 'down' }, { quarters: 2 }, true, 2))
      .toEqual({ ...relay, style: 'hook' });
    const up = { R: 'up', L: 'home' } as const;
    expect(classifyHandGesture('y', 'high', 1, up, { quarters: 2 }, true, 2))
      .toEqual({ ...relay, style: 'topPush' });
    for (const [order, quarters] of [[3, 2], [2, 1]]) {
      expect(classifyHandGesture('y', 'high', 1, up, { quarters }, true, order)).not.toHaveProperty('finger2');
    }
  });

  it('relays a pocket U2-prime from left index to middle through mixed grips', () => {
    const halfTurn = { quarters: 2 };
    const relay = { kind: 'flick', hand: 'L', finger: 'index', finger2: 'middle' };
    const afterR = { R: 'up', L: 'home' } as const;
    expect(classifyHandGesture('y', 'high', -1, afterR, halfTurn, true, 2)).toEqual({ ...relay, style: 'hook' });
    expect(classifyHandGesture('y', 'high', -1, { R: 'home', L: 'down' }, halfTurn, true, 2)).toEqual(relay);
    expect(classifyHandGesture('y', 'high', -1, afterR, { quarters: 1 }, true, 2)).not.toHaveProperty('finger2');
    for (const order of [2, 3, 4]) {
      for (const right of ['up', 'down', 'half', 'halfDown', null] as const) {
        const threeLayerHomeStroke = order === 3 && (right === 'up' || right === 'down');
        expect(classifyHandGesture('y', 'high', -1, { R: right, L: 'home' }, halfTurn, true, order))
          .toEqual({ ...relay, style: threeLayerHomeStroke ? 'downPush' : 'hook' });
      }
    }
  });

  it('keeps the seated half wrist and drives the opposite pocket layer with the home hand', () => {
    for (const grip of ['half', 'halfDown'] as const) {
      const grips = { R: grip, L: 'home' } as const;
      expect(classifyHandGesture('y', 'high', 1, grips, { quarters: 1 }, true, 2))
        .toEqual({ kind: 'flick', hand: 'L', finger: 'index', style: 'reverseIndexHook' });
      expect(classifyHandGesture('y', 'low', 1, grips, { quarters: 1 }, true, 2))
        .toEqual({ kind: 'flick', hand: 'L', finger: 'ring', style: 'reverseRingHook' });
      expect(classifyHandGesture('y', 'low', 1, grips, { quarters: 1 }, true, 3)).toMatchObject({ hand: 'R' });
    }
    expect(classifyHandGesture('y', 'high', -1, { L: 'up', R: 'home' }, { quarters: 2 }, true, 2))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'index', finger2: 'middle', style: 'topPush' });
  });

  it('双中手 y 族 = 接触勾拨 hook;180° 提示连拨(FINGERTRICKS §4.2)', () => {
    expect(classifyHandGesture('y', 'high', 1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'indexHook' });  // U
    expect(classifyHandGesture('y', 'high', -1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'L', finger: 'index', style: 'indexHook' }); // U'
    expect(classifyHandGesture('y', 'low', 1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'R', finger: 'ring', style: 'bottomCornerPad' });    // D'
    // U2 连拨:先食指后中指;D2′ 连拨：右无名指接小指
    expect(classifyHandGesture('y', 'high', 1, BOTH_HOME, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'index', finger2: 'middle', style: 'downPush' }); // U2
    expect(classifyHandGesture('y', 'low', 1, BOTH_HOME, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'ring', finger2: 'pinky', style: 'lowerHook' });   // D2'
    // D2 从 B8 先用左无名指，左小指接拨。
    expect(classifyHandGesture('y', 'low', -1, BOTH_HOME, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'ring', finger2: 'pinky', style: 'lowerHook' });   // D2 连拨
    expect(classifyHandGesture('y', 'high', -1, BOTH_HOME, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'index', finger2: 'middle', style: 'downPush' }); // U2' 连拨
    // E 族 / 非标准握不受影响
    expect(classifyHandGesture('y', 'mid', -1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'L', finger: 'ring' }); // E
    expect(classifyHandGesture('y', 'high', 1)).toEqual({ kind: 'flick', hand: 'R', finger: 'index' });           // U(非标准握)
    expect(classifyHandGesture('y', 'high', 1, undefined, { quarters: 2 })).toEqual({ kind: 'flick', hand: 'R', finger: 'index' }); // U2 非标准握不连拨
  });

  it('双中手 B\'/B = 食指背钩;U\'p 推法(FINGERTRICKS §4.2/§4.5)', () => {
    expect(classifyHandGesture('z', 'low', 1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'backHook' });  // B'
    expect(classifyHandGesture('z', 'low', -1, BOTH_HOME)).toEqual({ kind: 'flick', hand: 'L', finger: 'index', style: 'backHook' }); // B(镜像)
    // B2'/B2 双向连拨:先食指后中指(2026-07-10 backHook_middle2 + BACK_EXIT 标定后解锁)
    expect(classifyHandGesture('z', 'low', 1, BOTH_HOME, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'index', finger2: 'middle', style: 'backHook' }); // B2'
    expect(classifyHandGesture('z', 'low', -1, BOTH_HOME, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'index', finger2: 'middle', style: 'backHook' }); // B2
    expect(classifyHandGesture('z', 'low', 1, undefined, { quarters: 2 })).toEqual({ kind: 'flick', hand: 'R', finger: 'middle' }); // B2' 非标准握不连拨
    expect(classifyHandGesture('y', 'high', -1, BOTH_HOME, { push: true }))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'upPush' }); // U'p
    expect(classifyHandGesture('y', 'high', 1, BOTH_HOME, { push: true }))
      .toEqual({ kind: 'flick', hand: 'L', finger: 'index', style: 'upPush' }); // Up
    expect(classifyHandGesture('z', 'low', 1)).toEqual({ kind: 'flick', hand: 'R', finger: 'middle' }); // B' 非标准握回落中指
  });

  it.each([[-1, 'R'], [1, 'L']] as const)('uses the %s lower turn with the %s ring nail', (dir, driver) => {
    const nail = { nail: true, quarters: 1 };
    const gesture = { kind: 'flick', hand: driver, finger: 'ring', style: 'lowerRingNail' };
    const support = driver === 'R' ? 'L' : 'R';
    for (const supportGrip of ['home', 'down'] as const) {
      const grips = { ...BOTH_HOME, [support]: supportGrip };
      expect(gestureForLayers('y', [0], dir, grips, nail, 3)).toEqual(gesture);
      const unmarked = gestureForLayers('y', [0], dir, grips, {}, 3);
      if (supportGrip === 'down') expect(unmarked).toEqual(gesture);
      else expect(unmarked).not.toEqual(gesture);
      expect(gestureForLayers('y', [0], dir, grips, { ...nail, quarters: 2 }, 3)).not.toEqual(gesture);
      expect(gestureForLayers('y', [0, 1], dir, grips, nail, 3)).not.toEqual(gesture);
    }
    expect(gestureForLayers('y', [0], dir, { ...BOTH_HOME, [driver]: 'down' }, nail, 3)).not.toEqual(gesture);
    expect(gestureForLayers('y', [0], dir, { ...BOTH_HOME, [support]: 'up' }, nail, 3)).not.toEqual(gesture);
  });

  it.each([2, 4])('maps only marked outer quarter turns from home to the four push gestures on %i layers', order => {
    const push = { push: true, quarters: 1 };
    for (const rule of pushRules) {
      const layer = rule.layer === 'low' ? 0 : order - 1;
      const gesture = gestureForLayers('y', [layer], rule.dir, BOTH_HOME, push, order);
      expect(gesture).toEqual({ kind: 'flick', hand: rule.hand, finger: rule.finger,
        style: rule.layer === 'low' ? 'lowerPush' : 'upPush' });
      expect(gestureForLayers('y', [layer], rule.dir, BOTH_HOME, { ...push, quarters: 2 }, order)).not.toEqual(gesture);
      expect(gestureForLayers('y', [layer], rule.dir, { R: 'up', L: 'home' }, push, order)).not.toEqual(gesture);
      expect(gestureForLayers('y', [0, 1], rule.dir, BOTH_HOME, push, order)).not.toEqual(gesture);
    }
  });

  it('左中右下:F = 右食指下拨,F2 连拨食指→中指(FINGERTRICKS §4.3)', () => {
    expect(classifyHandGesture('z', 'high', 1, R_DOWN)).toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'downPush' }); // F
    expect(classifyHandGesture('z', 'high', 1, R_DOWN, { quarters: 2 }))
      .toEqual({ kind: 'flick', hand: 'R', finger: 'index', finger2: 'middle', style: 'downPush' }); // F2
    expect(classifyHandGesture('z', 'high', -1, R_DOWN, { thumb: true })).toEqual({ kind: 'flick', hand: 'R', finger: 'thumb', style: 'thumbLift' });
    expect(classifyHandGesture('z', 'high', -1, R_DOWN, { nail: true })).toEqual({ kind: 'flick', hand: 'L', finger: 'thumb', style: 'frontThumbPad' });
    expect(classifyHandGesture('z', 'high', 1, { R: 'down', L: 'down' })).toEqual({ kind: 'flick', hand: 'R', finger: 'index', style: 'downPush' });
  });

  it('整体 x/y/z = 双手抱转 weld', () => {
    for (const axis of ['x', 'y', 'z'] as const) {
      for (const dir of [1, -1] as const) {
        expect(classifyHandGesture(axis, 'whole', dir)).toEqual({ kind: 'weld', hands: ['L', 'R'] });
      }
    }
  });
});

describe('simulateGrips(握姿持久化静态推演,quarters 符号 = 引擎 convert 的 twist)', () => {
  const near = (a: THREE.Quaternion, b: THREE.Quaternion) => a.angleTo(b) < 1e-9;

  it.each([2, 3, 4])('unwinds the carrying wrist through home on an outer half turn (%i layers)', order => {
    for (const side of ['L', 'R'] as const) {
      const layers = [side === 'L' ? 0 : order - 1];
      for (const quarter of [-1, 1]) {
        const entry = simulateGrips([
          { axis: 'x', layers, quarters: quarter },
          { axis: 'y', layers: [order - 1], quarters: 1 },
        ], order);
        for (const half of [-2, 2]) {
          const end = simulateGrips([{ axis: 'x', layers, quarters: half }], order, entry);
          expect(end.wristAngles[side]).toBeCloseTo(-quarter * Math.PI / 2);
          expect(end.wristAngles[side === 'L' ? 'R' : 'L']).toBe(0);
          const back = simulateGrips([{ axis: 'x', layers, quarters: -half }], order, end);
          expect(back.wristAngles[side]).toBeCloseTo(entry.wristAngles[side]);
        }
        const paired = simulateGrips([{ axis: 'x', layers, quarters: 2 * quarter, writtenArc: true }], order, entry);
        expect(paired.wristAngles[side]).toBeCloseTo(3 * quarter * Math.PI / 2);
      }
    }
  });

  it('half grip matches home after R2 and L2, with subsequent turns matching seek', () => {
    const turned = simulateGrips([
      { axis: 'x', layers: [2], quarters: 2 },
      { axis: 'x', layers: [0], quarters: -2 },
    ], 3);
    expect(near(turned.R, gripQuat('half'))).toBe(true);
    expect(near(turned.L, gripQuat('half'))).toBe(true);
    const marked = simulateGrips([{ grip: 'half', side: 'R' }], 3);
    expect(near(marked.R, turned.R)).toBe(true);
    expect(near(marked.L, gripQuat('home'))).toBe(true);
    const after = simulateGrips([{ grip: 'half', side: 'R' }, { axis: 'x', layers: [2], quarters: -1 }], 3);
    expect(near(after.R, gripQuat('up'))).toBe(true);
  });

  it("R 提交 → 右手上手、左手不动;R R' 抵消回 home", () => {
    const g1 = simulateGrips([{ axis: 'x', layers: [2], quarters: 1 }], 3);
    expect(near(g1.R, gripQuat('up'))).toBe(true);
    expect(near(g1.L, gripQuat('home'))).toBe(true);
    const g2 = simulateGrips([
      { axis: 'x', layers: [2], quarters: 1 },
      { axis: 'x', layers: [2], quarters: -1 },
    ], 3);
    expect(near(g2.R, gripQuat('home'))).toBe(true);
  });

  it("L'(x 轴 layer0 quarters+1)→ 左手上手(两手 up 同为绕 x +90°)", () => {
    const g = simulateGrips([{ axis: 'x', layers: [0], quarters: 1 }], 3);
    expect(near(g.L, gripQuat('up'))).toBe(true);
    expect(near(g.R, gripQuat('home'))).toBe(true);
  });

  it.each([2, 3, 4])('exchanges grips without accumulating wrist rotation on order %i', order => {
    const layers = Array.from({ length: order }, (_, i) => i);
    for (const axis of ['x', 'y', 'z'] as const) {
      const turn = { axis, layers, quarters: -1 };
      const landed = simulateGrips([turn], order);
      const target = gripQuat('home');
      const entry = simulateGrips([{ grip: 'up', side: 'R' }, { grip: 'down', side: 'L' }], order);
      const half = simulateGrips([{ ...turn, quarters: 2 }], order, entry);
      const restored = simulateGrips([{ ...turn, quarters: 1 }], order, landed);
      for (const hand of ['L', 'R'] as const) {
        expect(near(half[hand], entry[hand])).toBe(true);
        expect(near(landed[hand], target)).toBe(true);
        expect(near(restored[hand], gripQuat('home'))).toBe(true);
      }
    }
  });

  it('flick(U/M)不改握;换手记号覆盖两手', () => {
    const g = simulateGrips([
      { axis: 'y', layers: [2], quarters: 1 },  // U → flick
      { axis: 'x', layers: [1], quarters: -1 }, // M → flick
    ], 3);
    expect(near(g.R, gripQuat('home'))).toBe(true);
    expect(near(g.L, gripQuat('home'))).toBe(true);
    const g2 = simulateGrips([
      { axis: 'x', layers: [2], quarters: 1 }, // R → 右手 up
      { grip: 'down' },                        // ↓ 两手压到下手
    ], 3);
    expect(near(g2.R, gripQuat('down'))).toBe(true);
    expect(near(g2.L, gripQuat('down'))).toBe(true);
  });
});
