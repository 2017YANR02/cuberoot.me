import { atSurvey, bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { outline } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { walk } from './space-shanghai-banks31-dongjiadu-paving';
import {
  blockPlan, board, courtTrees, fences, gate, kiosk, lamps, paths, podium, trees, yardKey,
} from './space-shanghai-banks31-dongjiadu-shenjiang-court-plan';
import { datum, residenceWays } from './space-shanghai-banks31-dongjiadu-shenjiang-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { localFace, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, loft, top } from './space-shanghai-raffles-one-kit';

// Brick parapet, thin black wrought-iron fence, and yellow globe lights
// on the square piers at the corner of Wailangjiaqiao Street.
// https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780743559_000/1400x1050.jpg
function railing(k: Landscape) {
  const tile = k.paint('Pale facing brick', 0xb69c8c, .06, .703, .066, 'cladding');
  const glow = k.paint('Pier globes', 0xffdc97, .054, .479, 1.067);
  const octagon: Plan = Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4;
    return [.142 * Math.sin(a), -.142 * Math.cos(a)];
  });
  for (const [i, { centre, angle, w, h }] of fences.entries()) {
    const f = localFace(...k.project(centre), angle);
    box(tile, 0, .207, 0, w + .038, .777, .332, f);
    box(k.granite, 0, .596, 0, w + .065, .067, .408, f);
    const count = Math.round(w / 4.563);
    for (let j = 0; j <= count; j++) {
      if (j === 0 && i !== 0 && i !== 2 && i !== 5) continue;
      const x = (j / count - .5) * w;
      box(tile, x, h / 2, 0, .461, h, .484, f);
      box(k.granite, x, h + .017, 0, .501, .088, .532, f);
      if (j % 2 === 0 || i < 3) {
        box(k.steel, x, h + .108, 0, .142, .122, .152, f);
        loft(glow, f, x, 0, octagon, [[h + .122, .488], [h + .239, 1], [h + .341, .744], [h + .379, .243]]);
      }
    }
    for (const y of [.673, h - .176])
      box(k.steel, 0, y, 0, w, .059, .113, f);
    const n = Math.ceil(w / .161);
    for (let j = 0; j < n; j++) {
      const x = ((j + .5) / n - .5) * w;
      if (Math.abs((j + .5) / n * count - Math.round((j + .5) / n * count)) * w / count < .213)
        continue;
      for (const s of [1, -1]) {
        const u = s * .019, v = s * .031;
        k.steel.quad(f(x - u, .619, v), f(x + u, .619, v), f(x + u, h - .081, v), f(x - u, h - .081, v));
      }
    }
  }
}

const greens: Plan[] = [
  [[-205.583, 3469.304], [-192.511, 3463.294], [-187.168, 3469.62], [-181.755, 3477.62], [-205.728, 3478.641]],
  [[-205.917, 3480.322], [-202.472, 3480.862], [-201.734, 3495.361], [-205.721, 3495.185]],
  [[-205.681, 3502.681], [-201.573, 3502.422], [-200.515, 3534.978], [-179.44, 3535.248],
    [-179.45, 3545.357], [-198.681, 3547.292], [-203.541, 3540.467]],
  [[-175.36, 3464.71], [-169.81, 3466.184], [-169.222, 3481.872], [-154.4, 3482.332],
    [-151.327, 3489.282], [-168.404, 3489.042], [-175.286, 3482.226]],
  [[-151.158, 3464.194], [-149.448, 3464.438], [-148.792, 3482.39], [-153.214, 3481.657]],
  [[-168.853, 3451.735], [-155.148, 3444.973], [-152.194, 3446.402], [-152.176, 3452.05]],
  [[-173.137, 3521.28], [-166.685, 3521.408], [-166.034, 3541.812], [-171.819, 3536.044]],
  [[-150.949, 3526.234], [-147.869, 3526.513], [-147.172, 3536.626], [-150.291, 3539.117]],
];
function beds(k: Landscape) {
  const reserve = [...residenceWays.map(k.plan), ...[...paths.map(outline),
    ...[...podium, kiosk, board, gate].map(b => bayRect(b))].map(q => q.map(k.project))];
  for (const plan of greens) {
    const p = plan.map(k.project);
    k.fill(k.lawn, p, -.053);
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const xl = Math.max(...xs), zl = Math.max(...zs);
    for (let x = Math.min(...xs) + .682; x < xl; x += 2.132) {
      for (let z = Math.min(...zs) + .666; z < zl; z += 2.023) {
        const q: Point = [x + Math.sin(z * 1.682) * .47, z + Math.cos(x * .874) * .431];
        const r = 1.166 + .418 * Math.sin(x * z * .281);
        if (!k.clear(q, r * 1.2) || clears(q, p, 0) || reserve.some(a => !clears(q, a, r * 1.21))) continue;
        k.crown(k.hedge, q[0], .301, q[1], r, .571 + .161 * Math.sin(x * z));
      }
    }
  }
  for (const [x, z, h] of trees) k.tree(k.project([x, z]), h, -.078);
  for (const [x, z] of lamps) k.lamp(k.project([x, z]), 3.72);
  for (let j = -3; j <= 3; j++) {
    const [x, z] = k.project(atSurvey(board, j * .892, .742));
    k.crown(k.hedge, x, .274, z, .621, .39 + .035 * Math.cos(j));
  }
}

// The two trees in the paved court have open grates. Keep them
// below the pedestrian step height and clear of the circulation loop.
function courtyard(k: Landscape) {
  const paint = k.paint('Car park markings', 0xe3dfc9, .03, .745, .174);
  for (const [x, z] of courtTrees) {
    const f = localFace(...k.project([x, z]), -.042);
    top(k.lawn, -1.186, 1.186, -1.186, 1.186, -.056, f);
    for (const side of [0, 1]) {
      const q = localFace(...k.project([x, z]), -.042 + side * Math.PI / 2);
      for (const s of [1, -1]) {
        box(k.granite, 0, -.044, 1.221 * s, 2.468, .149, .146, q);
        for (let j = 0; j < 6; j++) {
          const u = s * (.399 + j * .133), d = Math.abs(u) + .057;
          box(k.steel, 0, -.027, u, d * 2, .061, .078, q);
        }
      }
    }
  }
  const f = localFace(...k.project([-164.991, 3494.079]), -.04);
  for (let j = -3; j <= 3; j++) {
    const x = j * 2.683;
    top(paint, x - .053, x + .053, -2.05, 2.058, -.047, f);
    if (j === 3) continue;
    top(paint, x + .053, x + 2.633, -2.06, -1.969, -.042, f);
    for (const u of [.633, 2.048])
      top(k.steel, x + u - .171, x + u + .171, -1.761, -1.636, -.043, f);
  }
}

export const shenjiangYard: ShanghaiSite = {
  key: yardKey, ways: [], requires: residenceWays,
  build(lots, material, _font, roads) {
    const k = landscape('Shenjiang yard', datum, 0, lots, material, roads);
    k.pad(k.granite, blockPlan.map(k.project), -.086);
    for (const lane of paths) walk(k, lane);
    railing(k);
    beds(k);
    courtyard(k);
    return k.build();
  },
};
