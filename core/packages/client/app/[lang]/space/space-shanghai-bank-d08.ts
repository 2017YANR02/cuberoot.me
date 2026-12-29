import * as THREE from 'three';
import { block, front, length, localFace, panel, type Face, type Plan, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 上海建发大厦。仅接管东侧主楼，保留共墙西侧的浦悦荟 1318770896。
// https://www.openstreetmap.org/way/1318770897
// 工程实例 11.0.1 记载主楼 18 层、高 80 m，裙房三层局部四层。OSM 未给出高度。
// https://zjjcmspublic.oss-cn-hangzhou-zwynet-d01-a.internet.cloud.zj.gov.cn/jcms_files/jcms1/web3162/site/attach/0/1ff7cae8f5314235a036594889f30bf6.pdf#page=17
// gad 的项目说明及黄金荣实景照片。错动体块、最大 9 m 悬挑、三座五层中庭、北面单索幕墙。
// https://www.archdaily.com/zh/892168/shang-hai-jian-fa-da-sha-gad
// https://www.gooood.cn/shanghai-cd-building-china-by-gad.htm
// 白柱入口、旋转门、挑高大堂及接待墙另参照 https://www.jianfaguoji.cn/
// gad 记载公交枢纽玻璃顶。参照东侧支路 1101727293 估算檐宽和柱位。
// 以裙房临江边为方向基准。错层偏移、各层进深、门位和屋顶设备按照片比例估计，
// 以工程口径计层。保留西邻商业楼及公交场站各自的地块与动线。
const way = 1318770897;
const podiumTop = 13.14, pitch = 4.18, tier = 5 * pitch;
const roof = podiumTop + tier * 3;
const signs = [-1, 1] as const;

function building(lots: Lot, material: MaterialFactory) {
  const { g, group, finish, outline } = block('Shanghai C&D Building', [1266.3, 21.5], lots, material);
  const survey = outline(way);
  if (survey.length !== 6 || Math.abs(length(survey[3], survey[4]) - 54.79) > .1) {
    throw Error('Recheck C&D Building south frontage and shared west wall');
  }
  const yaw = Math.atan2(survey[4][1] - survey[3][1], survey[4][0] - survey[3][0]);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const plan: Plan = survey.map(([x, z]) => [x * c + z * s, z * c - x * s]);
  // Leave the two coincident OSM segments to the retail party wall.
  for (const i of [1, 2, 3]) plan[i][0] += .062;

  const member = (m: THREE.Material) => new Members(g, m);
  const m = {
    glass: member(curtain(finish('Low reflection office glazing', 0x476577, .304, .261), 'laminate')),
    shop: member(curtain(finish('Podium glazing', 0x365362, .264, .235), 'entrance')),
    clear: member(architecturalGlass(finish('Cable wall and doors', 0x96c0d3, .187, .206))),
    ink: member(finish('Shadow joints', 0x273740, .31, .408, .031)),
    alloy: member(exteriorFinish(finish('Silver blade returns', 0xc2cacf, .467, .331, .066), 'aluminium')),
    stone: member(exteriorFinish(finish('Paving courses', 0x9a9b99, .038, .667, .063), 'square')),
    ivory: member(exteriorFinish(finish('Lobby piers', 0xe1ded5, .099, .33, .182), 'marble')),
    oak: member(exteriorFinish(finish('Reception lattice', 0x9c6e46, .1, .49, .31), 'timber')),
    light: member(finish('Warm diffuser', 0xffe2aa, .096, .39, 1.46)),
  };
  const south = localFace(0, 0, 0);
  const box = (mat: Members, x: number, y: number, z: number, w: number, h: number, d: number, f = south) =>
    panel(g, f, [w, h, d], [x, y, z], mat.material);
  // UV units are bays and storeys. Split seams line up with the interior
  // night windows when an atrium interrupts the grid of office panes.
  const sheet = (mat: Members, f: Face, l: number, r: number, low: number, high: number, d: number,
    cols = 1, rows = 1, column = 0, floor = 0) => {
    mat.quad(f(r, low, d), f(r, high, d), f(l, high, d), f(l, low, d), column + cols, floor, column, floor + rows);
  };
  function complete() {
    for (const part of Object.values(m)) part.flush();
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-yaw);
    return result;
  }
  return { g, m, box, sheet, plan, south, complete };
}
type Building = ReturnType<typeof building>;

function approach(k: Building) {
  const { g, m, box, sheet, plan, south } = k;
  const half = 11.4;
  g.extrude({ points: plan }, -.468, .468, m.stone.material);
  g.extrude({ points: plan }, 12.68, .466, m.alloy.material);
  // The open southern hall occupies two storeys. The east return follows
  // Tianzhang Road's service drive and the long north face follows Yangshupu.
  const shopfront = (f: Face, a: number, b: number, joint = 0) => {
    const n = Math.round((b - a) / 1.568), centre = (a + b) / 2;
    const step = (b - a) / n;
    sheet(m.shop, f, a, b, -.012, 12.715, .013, n, 3);
    for (let j = 0; j <= n; j++) {
      const x = a + j * step;
      box(m.ink, x, 6.34 + joint, .038, .078, 12.706, .125, f);
      if (j % 5 === 2) box(m.ivory, x, 2.068, .061, .548, 4.151, .293, f);
    }
    for (const h of [.124, 3.14, 4.19, 8.424, 12.547]) {
      box(m.ink, centre, h + joint, .106, b - a - .115, h === 3.14 ? .062 : .223, .275, f);
    }
    for (let j = 0; j < 12; j++) {
      box(m.alloy, centre, 4.41 + j * .684 + joint, .166, b - a - .098, .084, .382, f);
    }
  };
  for (const i of [4, 5]) {
    const a = plan[i], b = plan[(i + 1) % plan.length], w = length(a, b);
    shopfront(front(b, a), -w / 2, w / 2, (i - 3) * .002);
  }
  for (let i = 0; i < 3; i++) {
    const a = plan[i], b = plan[i + 1], w = length(a, b);
    box(m.ink, 0, 6.34 + .002 * i, -.106, w + .226, 12.74, .222, front(b, a));
  }
  shopfront(south, plan[3][0], -half);
  shopfront(south, half, plan[4][0]);

  // The two forecourts follow their own facade axes. The southern
  // transverse courses stop at the covered threshold.
  const north = front(plan[0], plan[5]), frontage = length(plan[0], plan[5]);
  box(m.stone, 0, -.303, 3.29, frontage - .039, .328, 6.681, north);
  box(m.alloy, 0, -.143, 6.48, frontage - .088, .024, .073, north);
  for (let i = -7; i <= 7; i++) {
    box(m.ink, i * 2.986, -.146, 3.361, .049, .021, 6.127, north);
  }
  box(m.stone, 0, -.308, 6.213, 52.48, .237, 12.563);
  box(m.stone, 0, -.135, 5.92, 51.46, .252, 11.887);
  for (let j = -8; j <= 8; j++) box(m.alloy, j * 2.93, -.01, 6.329, .064, .014, 10.862);
  for (const dir of signs) {
    box(m.ivory, dir * (half - .142), 4.608, -5.212, .328, 9.262, 10.878);
    for (const x of [6.67, 10.878]) {
      box(m.ivory, dir * x, 4.668, 3.317, .805, 9.389, .953);
      box(m.alloy, dir * x, .135, 3.317, .832, .318, .98);
      box(m.ink, dir * x, 9.052, 3.317, .826, .111, .972);
    }
    for (const z of [-3.902, -8.335]) box(m.ivory, dir * 6.669, 4.681, z, .755, 9.375, .893);
  }
  box(m.ivory, 0, 9.456, -3.017, 22.923, .49, 15.861);
  box(m.ink, 0, 9.6, 4.955, 22.95, .354, .158);
  box(m.alloy, 0, 9.761, 4.963, 22.961, .106, .213);
  sheet(m.shop, south, -half, half, 9.692, 12.72, .008, 15);
  for (let i = -7; i <= 7; i++) {
    box(m.light, i * 1.481, 9.204, -2.982, .052, .037, 14.978);
    box(m.ink, i * 1.52, 11.198, .025, .058, 3.094, .122);
  }
  box(m.ink, 0, 4.616, -10.545, 22.718, 9.305, .235);
  for (let i = -32; i <= 32; i++) {
    box(m.oak, i * .303, 4.581, -10.334, .132, 9.176, .216);
  }
  for (let j = 0; j < 11; j++) box(m.oak, 0, .437 + .812 * j, -10.234, 19.712, .054, .113);
  box(m.ink, 0, .431, -7.781, 6.889, .897, .868);
  box(m.ivory, 0, .64, -7.414, 6.946, .779, .258);
  box(m.light, 0, .219, -7.384, 6.927, .049, .193);
  box(m.ivory, 0, 1.043, -7.718, 7.108, .073, 1.096);
}

function transferCanopy(k: Building) {
  const { m, box, plan } = k;
  // Extend the covered walk towards the bus loop. The outer supports
  // stay west of the service lane at X 1310.5.
  const f = front(plan[5], plan[4]);
  box(m.stone, -4.57, -.303, 5.85, 27.94, .328, 11.739, f);
  box(m.alloy, -4.57, -.149, 11.496, 27.86, .046, .187, f);
  m.clear.quad(f(-17, 5.628, .153), f(-17, 5.628, 10.887),
    f(8, 5.628, 10.887), f(8, 5.628, .153));
  for (let j = 0; j <= 15; j++) {
    const u = -17 + j * 25 / 15;
    box(m.alloy, u, 5.49, 5.482, .119, .307, 10.987, f);
    if (j % 5) continue;
    box(m.ivory, u, 2.621, 8.075, .448, 5.61, .461, f);
    for (const dir of signs) {
      m.alloy.strut(f(u, 4.064, 8.075 + dir * .141), f(u, 5.428, 8.075 + dir * 2.232), .135);
    }
  }
  for (let j = 0; j <= 6; j++) box(m.ink, -4.5, 5.622, .18 + 1.786 * j, 25.143, .087, .076, f);
  box(m.alloy, -4.5, 5.463, 10.949, 25.15, .254, .133, f);
  box(m.light, -4.5, 5.335, 10.93, 24.991, .043, .057, f);
}

function revolvingDoor(k: Building) {
  const { m, box, sheet, g, south } = k;
  const h = 3.28, r = 1.786;
  for (const dir of signs) {
    sheet(m.clear, south, dir < 0 ? -11.32 : 3.53, dir < 0 ? -3.53 : 11.32, 0, h, -.041);
    for (let i = 0; i <= 5; i++) box(m.ink, dir * (3.53 + 1.54 * i), h / 2, -.044, .075, h + .043, .127);
    // Open side leaves are held on the two outer jambs.
    const f = localFace(dir * 3.491, 0, dir * Math.PI / 2);
    sheet(m.clear, f, dir < 0 ? -1.357 : 0, dir < 0 ? 0 : 1.357, .034, h, 0);
    for (const y of [.095, 1.019, h - .083]) box(m.alloy, dir * .679, y, 0, 1.362, .132, .076, f);
    box(m.alloy, dir * 1.348, h / 2, 0, .055, h, .064, f);
    for (const y of [.68, 1.3]) box(m.ink, dir * 1.191, y, .025, .036, .036, .214, f);
    box(m.ink, dir * 1.191, .99, .124, .045, .744, .044, f);
    box(m.alloy, dir * 1.888, h / 2, -.036, .118, h + .045, .161);
  }
  sheet(m.clear, south, -11.36, 11.36, h, 9.226, -.041);
  for (let i = -7; i <= 7; i++) box(m.alloy, i * 1.52, 6.247, -.057, .048, 5.968, .126);
  for (const y of [h, 5.264, 7.248]) box(m.ink, 0, y, -.008, 22.68, .087, .167);

  const drum = (mat: Members, radius: number, y: number, height: number) =>
    g.add(new THREE.CylinderGeometry(radius, radius, height, radius < .1 ? 12 : 32), mat.material, [0, y, 0]);
  drum(m.ink, r + .147, .009, .058);
  drum(m.alloy, r + .139, h - .012, .294);
  drum(m.ink, r + .087, h - .148, .076);
  drum(m.alloy, .093, 1.58, 3.15);
  for (let j = 0; j < 4; j++) {
    const f = localFace(0, 0, (j + .5) * Math.PI / 2);
    sheet(m.clear, f, .066, r - .094, .073, h - .192, .006);
    for (const y of [.112, 1.047, h - .25]) box(m.alloy, .879, y, 0, 1.661, .101, .065, f);
    box(m.ink, r - .117, 1.6, 0, .063, 3.029, .069, f);
  }
  for (const dir of signs) {
    for (let j = -4; j < 4; j++) {
      const p = (i: number, y: number) => south(dir * r * Math.cos(i * Math.PI / 16), y, r * Math.sin(i * Math.PI / 16));
      m.clear.quad(p(j, .026), p(j, 3.118), p(j + 1, 3.118), p(j + 1, .026));
      if (j % 2 === 0 || j === 3) m.alloy.strut(p(j === 3 ? 4 : j, .02), p(j === 3 ? 4 : j, 3.125), .043, 6);
    }
  }
}

// North-facing single-cable curtain. A second, opaque window line and
// five shallow galleries sit behind the glass, leaving the full height
// between the cable anchors clear, including the edges of the floor slabs.
function atrium(k: Building, f: Face, at: number, bottom: number, level: number) {
  const { m, box, sheet } = k;
  const l = at - 6, r = at + 6, mid = bottom + tier / 2;
  sheet(m.clear, f, l, r, bottom, bottom + tier, -.027);
  sheet(m.glass, f, l, r, bottom, bottom + tier, -5.777, 8, 5, 91, 3 + level * 5);
  for (const side of signs) {
    box(m.ivory, at + side * 5.954, mid, -2.914, .121, tier - .133, 5.816, f);
    box(m.alloy, at + side * 5.997, mid, .008, .142, tier - .097, .262, f);
  }
  for (let i = 1; i < 8; i++) {
    const u = l + 1.5 * i;
    box(m.ink, u, mid, -.094, .034, tier - .2, .037, f);
    for (const side of signs) {
      box(m.alloy, u, mid + side * (tier / 2 - .306), -.091, .088, .361, .099, f);
    }
  }
  for (let j = 0; j < 5; j++) {
    const y = bottom + pitch * j;
    if (j) {
      box(m.ivory, at, y, -4.844, 11.882, .352, 2.27, f);
      box(m.light, at, y - .115, -3.706, 11.849, .079, .05, f);
      sheet(m.clear, f, l + .045, r - .045, y + .159, y + 1.216, -3.849);
      box(m.alloy, at, y + 1.216, -3.849, 11.942, .073, .097, f);
    }
    for (const h of [1.389, 2.798, 4.153]) box(m.ink, at, y + h, -.044, 12.017, .028, .111, f);
    for (let i = 1; i < 8; i++) {
      // Four facets on a cable clamp. The cable and horizontal gasket
      // meet inside its flared rear edge.
      const u = l + 1.5 * i, h = y + 1.389;
      const p = (s: number, t: number) => f(u + s * .062, h + t * .061, -.084);
      const rim = [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)];
      const tip = f(u, h, .051);
      for (let edge = 0; edge < 4; edge++) m.alloy.triangle(rim[edge], rim[(edge + 1) % 4], tip);
    }
  }
}

// Each group spans five office levels. The long faces and the returns
// alternate deep vertical combs with continuous horizontal brise-soleils.
function offices(k: Building, level: number, x: number, z: number, opening: number) {
  const { m, box, sheet } = k;
  const y = podiumTop + tier * level, rise = y + tier;
  const width = 49.5, depth = 31.5;
  const frontFace = localFace(x, z, 0), back = localFace(x, z - depth, Math.PI);
  const low = y + .236, high = rise - .183;
  const middle = (low + high) / 2;
  // Independent soffits expose the full underside of the cantilevers.
  box(m.alloy, x, y + .049, z - depth / 2, width + .287, .447, depth + .287);
  box(m.ink, x, rise - .131, z - depth / 2, width + .194, .243, depth + .194);
  function screen(f: Face, a: number, b: number, vertical: boolean, slot: number) {
    const n = Math.round((b - a) / 1.5), span = b - a, u = (a + b) / 2;
    sheet(m.glass, f, a, b, low, high, 0, n, 5, slot, 3 + level * 5);
    // Keep continuous room coordinates across the cable wall interruption.
    for (let j = 0; j < n; j++) {
      const d = vertical ? .382 : .083;
      box(vertical ? m.alloy : m.ink, a + span * j / n, middle, d / 2 - .019,
        vertical ? .094 : .044, high - low + .038, d + .042, f);
    }
    for (let i = 0; i < 5; i++) {
      const h = y + pitch * i;
      box(m.ink, u, h + .404, .036, span - .101, .413, .141, f);
      if (!vertical) {
        box(m.alloy, u, h + .549, .164, span - .144, .141, .458, f);
        box(m.alloy, u, h + .934, .132, span - .092, .077, .313, f);
      }
    }
    box(m.alloy, u, rise - .213, .068, span - .132, .185, .243, f);
    box(m.light, u, y + .042, .137, span - .167, .052, .036, f);
  }
  const vertical = level === 1;
  screen(frontFace, -width / 2, width / 2, vertical, 0);
  for (const dir of signs) {
    const f = localFace(x + dir * width / 2, z - depth / 2, -dir * Math.PI / 2);
    screen(f, -depth / 2, depth / 2, !vertical, dir < 0 ? 33 : 54);
  }
  screen(back, -width / 2, opening - 6, vertical, 75);
  screen(back, opening + 6, width / 2, vertical, 75 + Math.round((opening + 6 + width / 2) / 1.5));
  atrium(k, back, opening, y, level);
}

function roofPlant(k: Building) {
  const { g, m, box } = k;
  // Recessed lift overrun and screened service court. The crest stays
  // at the published total height even at the top of the cap flashing.
  const x = -1.65, z = 1.2 - 15.75;
  for (const dir of signs) {
    box(m.alloy, x + dir * 24.626, roof + .307, z, .166, .673, 31.444);
    box(m.alloy, x, roof + .305, z + dir * 15.624, 49.393, .671, .168);
  }
  box(m.ink, x, (roof + 79.923) / 2, z, 20.97, 79.98 - roof, 9.547);
  box(m.alloy, x, 79.942, z, 21.256, .116, 9.837);
  for (const dir of signs) {
    for (let j = 0; j < 10; j++) {
      box(m.alloy, x, roof + .234 + j * .385, z + dir * 4.811, 21.038, .137, .162);
    }
    const u = x + dir * 14.832;
    box(m.ink, u, roof + .675, z, 6.149, 1.411, 9.213);
    for (const offset of [-2.22, 2.22]) {
      const v = z + offset;
      g.add(new THREE.CylinderGeometry(1.933, 1.946, .34, 16), m.alloy.material, [u, roof + 1.483, v]);
      g.add(new THREE.CylinderGeometry(1.761, 1.78, .09, 16), m.ink.material, [u, roof + 1.638, v]);
      for (let j = 0; j < 6; j++) {
        const f = localFace(u, v, j * Math.PI / 3);
        box(m.alloy, .912, roof + 1.684, 0, 1.416, .073, .211, f);
      }
    }
  }
}

export const bankD08: ShanghaiSite = {
  key: 'bankD08', ways: [way],
  build(lots, material) {
    const k = building(lots, material);
    approach(k);
    transferCanopy(k);
    revolvingDoor(k);
    offices(k, 0, -3.9, 2.5, -2.25);
    offices(k, 1, 5.1, 5.3, 6.75);
    offices(k, 2, -1.65, 1.2, 0);
    roofPlant(k);
    return k.complete();
  },
};
