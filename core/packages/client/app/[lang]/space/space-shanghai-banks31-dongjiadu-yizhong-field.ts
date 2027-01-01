import { atSurvey, bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { outline } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { walk } from './space-shanghai-banks31-dongjiadu-paving';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import {
  circuit, gate, lanes, laneWidth, oval, planeTrees, podium, radius, rails, schoolBlock, schoolPaths,
} from './space-shanghai-banks31-dongjiadu-yizhong-field-plan';
import { centre, groundsKey, northWay, southPlan, southWay } from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { localFace, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, top } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Finished track with a green, unmarked playing surface. The plan
// for two basketball courts differs from the built photographs.
// https://xxschool.oss-cn-shanghai.aliyuncs.com/k5llie7s2m0fmxhq7vlblyl5byiz
function field(k: Landscape) {
  const line = k.paint('Track paint', 0xe8e5dc, .016, .873, .22);
  const green = k.paint('Rubber court', 0x52887a, .023, .894, .079, 'tarmac');
  const f = localFace(...k.project(oval.centre), oval.angle);
  const y = oval.h, inner = radius - lanes * laneWidth;
  const blade = ([x, z]: Point): Vec3 => [x, y + .007, z];
  k.pad(k.track, circuit(radius).map(k.project), y - .015);
  k.fill(k.lawn, circuit(inner).map(k.project), y - .007);
  top(green, -oval.w / 2, oval.w / 2, -inner + .071, inner - .071, y, f);
  for (let j = 0; j <= lanes; j++) {
    const r = radius - .047 - j * laneWidth;
    const a = circuit(r + .031).map(k.project), b = circuit(r - .031).map(k.project);
    for (let i = 0; i < a.length; i++) {
      const n = (i + 1) % a.length;
      line.quad(blade(a[i]), blade(b[i]), blade(b[n]), blade(a[n]));
    }
  }
  // Stagger the start marks on the near straight. A single finish
  // line crosses all four lanes on the school side.
  top(line, -11.292, -11.173, -radius + .013, -inner + .06, y + .014, f);
  top(line, -11.653, -11.59, -radius + .013, -inner + .06, y + .014, f);
  for (let j = 0; j < lanes; j++) {
    const edge = radius - j * laneWidth;
    const x = 12.051 - j * 2.69;
    top(line, x - .058, x + .058, edge - laneWidth, edge, y + .014, f);
    for (const u of [-11.974, 10.336])
      top(line, u, u + .277, -edge + .378, -edge + .467, y + .016, f);
  }
}

function railing(k: Landscape, paint: Members) {
  const { steel, granite } = k;
  for (const r of rails) {
    const f = localFace(...k.project(r.centre), r.angle);
    const { w, h } = r, sections = Math.ceil(w / 4.222);
    box(granite, 0, -.111, 0, w + .018, .564, .313, f);
    for (const y of [.282, h - .114]) box(steel, 0, y, 0, w, .083, .133, f);
    for (let i = 0; i < sections; i++) {
      const x = (i / sections - .5) * w;
      box(paint, x, h / 2, 0, .152, h, .252, f);
      box(steel, x, h, 0, .179, .083, .281, f);
    }
    const n = Math.round(w / .166);
    for (let j = 0; j < n; j++) {
      const x = w * ((j + .5) / n - .5);
      for (const s of both) {
        const a = x - .027 * s, b = x + .027 * s;
        steel.quad(f(a, .269, .036 * s), f(b, .269, .036 * s),
          f(b, h - .079, .036 * s), f(a, h - .079, .036 * s));
      }
    }
  }
}

const lawns: Plan[] = [
  [[-137.485, 3438.092], [-123.451, 3432.68], [-121.887, 3436.775], [-136.623, 3439.888]],
  [[-116.123, 3429.349], [-108.861, 3426.961], [-101.264, 3431.369], [-99.08, 3438.333],
    [-105.98, 3438.117], [-115.342, 3436.605]],
  [[-99.475, 3438.693], [-95.324, 3435.769], [-87.142, 3458.314], [-91.316, 3463.211],
    [-94.711, 3462.997], [-99.416, 3444.914]],
  [[-88.936, 3482.527], [-82.531, 3482.121], [-77.193, 3512.871],
    [-81.642, 3516.887], [-86.773, 3509.941], [-82.723, 3504.871]],
  [[-82.961, 3530.119], [-79.084, 3518.171], [-74.217, 3509.432], [-70.741, 3530.544],
    [-82.271, 3532.558]],
  [[-129.642, 3506.572], [-113.821, 3505.977], [-113.991, 3509.492],
    [-120.691, 3510.422], [-126.364, 3510.712], [-129.044, 3509.572]],
  [[-104.794, 3505.627], [-95.482, 3505.24], [-95.163, 3508.458], [-104.673, 3508.997]],
  [[-139.651, 3444.087], [-137.743, 3443.096], [-135.949, 3460.241], [-137.951, 3478.514]],
];

function planting(k: Landscape) {
  const reserve = [northWay, southWay].map(k.plan);
  // The covered path continues past both ends of the brick facade.
  const { frame } = southPlan(reserve[1]);
  reserve.push(bayRect(frame, 0, -3.441, frame.w + 8.626, 2.405));
  reserve.push(...[...schoolPaths.map(outline), bayRect(gate, 0, .363, 26.57, 8.753), bayRect(podium),
    circuit(radius)].map(p => p.map(k.project)));
  for (const plan of lawns) {
    const p = plan.map(k.project);
    k.fill(k.lawn, p, -.053);
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const xl = Math.max(...xs), zl = Math.max(...zs);
    for (let x = Math.min(...xs) + .752; x < xl; x += 2.012) {
      for (let z = Math.min(...zs) + .491; z < zl; z += 1.874) {
        const q: Point = [x + Math.sin(.71 * z) * .47, z + Math.cos(x * .84) * .46];
        const r = 1.16 + .424 * Math.cos(x * z * .465);
        if (!k.clear(q, r * 1.18) || clears(q, p, 0) || reserve.some(a => !clears(q, a, r * 1.204))) continue;
        k.crown(k.hedge, q[0], .296, q[1], r, .604 + .17 * Math.sin(x * z));
      }
    }
  }
  for (const [x, z, h] of planeTrees) k.tree(k.project([x, z]), h, -.06);
  for (const s of both) {
    const [x, z] = k.project(atSurvey(gate, s * 8.512, 1.135));
    k.box(k.granite, x, .158, z, 1.41, .572, 1.428);
    k.crown(k.hedge, x, .729, z, .714, .586);
  }
}

export const primaryGrounds: ShanghaiSite = {
  key: groundsKey, ways: [], requires: [northWay, southWay],
  build(lots, material, _font, roads) {
    const k = landscape('Huangpu field', centre, 0, lots, material, roads);
    const rust = k.paint('Painted posts', 0x935844, .119, .611, .062);
    k.pad(k.granite, schoolBlock.map(k.project), -.084);
    for (const lane of schoolPaths) walk(k, lane);
    field(k);
    railing(k, rust);
    planting(k);
    return k.build();
  },
};
