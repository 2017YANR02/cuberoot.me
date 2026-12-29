import {
  between, block, front, length, offsetPoint, panel, scaled, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const retail = 1320354280, tower = 1279602004;
type Box = (f: Face, m: Members, size: Vec3, at: Vec3) => void;

// Gongping Road drum, municipal elevation 090440101B3S and street survey
// https://lhsr.sh.gov.cn/cmsres/2f/2f1d9f855a9b43518155ffdc31897e03/af369b88ab4312a551ab6924607e4cc0.pdf#page=58
// https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/b7cbff0d7a96b3a2308bb6705aa54a4a.jpg
function clerestory(p: Plan, frame: Members, glass: Members, box: Box) {
  // Reuse M01's two measured tangents, eight chords and mullion pitch.
  // The existing coping at 25.7275 is the sill of the clear upper lights.
  const arc = Array.from({ length: 9 }, (_, i): Point => {
    const t = i * Math.PI / 16;
    const a = between(p[7], p[8], 5.48 * (1 - Math.cos(t)) / length(p[7], p[8]));
    const b = between(p[7], p[6], 5.48 * (1 - Math.sin(t)) / length(p[7], p[6]));
    return [a[0] + b[0] - p[7][0], a[1] + b[1] - p[7][1]];
  });
  const run = [p[6], ...arc, p[8]];
  const path = [p[5], ...run, p[9]];
  const sill = 25.708, head = 26.736;
  const point = (i: number, d: number, y: number): Vec3 => {
    if (!i || i === run.length - 1) {
      const a = !i ? run[0] : run[i - 1], b = !i ? run[1] : run[i];
      return front(a, b)((!i ? 1 : -1) * (length(a, b) / 2 - .232), y, d);
    }
    const [x, z] = offsetPoint(path, i + 1, -d);
    return [x, y, z];
  };
  for (let i = 0; i < run.length - 1; i++) {
    const a = run[i], b = run[i + 1], f = front(a, b);
    const w = length(a, b), n = Math.max(1, Math.round(w / 1.62));
    for (let j = 0; j <= n; j++) {
      if (j === n && i) break;
      // Both re-entrant ends of the original coping stop short of
      // the facade plane. Set the end shoes inside the mitred corners.
      const inset = i === 0 && j === n ? -.293 : i === run.length - 2 && j === 0 ? .293 : 0;
      const x = w * (j / n - .5) + inset;
      box(f, frame, [.116, head - sill, .211], [x, (head + sill) / 2, .133]);
    }
    glass.quad(point(i, .09, sill), point(i, .09, head), point(i + 1, .09, head), point(i + 1, .09, sill));
    // Miter the hollow head over the posts, including the two end returns.
    const section = (j: number) => [
      point(j, .241, head - .023), point(j, .241, head + .115),
      point(j, -.018, head + .115), point(j, -.018, head - .023),
    ] as const;
    const l = section(i), r = section(i + 1);
    for (let k = 0; k < 4; k++) frame.quad(l[k], l[(k + 1) % 4], r[(k + 1) % 4], r[k]);
    if (!i) frame.quad(l[3], l[2], l[1], l[0]);
    if (i + 2 === run.length) frame.quad(...r);
  }
}

// Only the upper pair of windows in the west elevation has a recessed
// strip down the face of each stone pier. Estimate its breadth from the
// six piers in the corner photograph. Stop above the first cross rail.
function westCrown(a: Point, b: Point, stone: Members, metal: Members, box: Box) {
  const f = front(a, b), w = length(a, b);
  for (let i = 0; i <= 5; i++) {
    const x = (i / 5 - .5) * (w - 2 * 1.38);
    const half = i === 5 ? .086 : .115;
    box(f, stone, [half * 2, 6.25, .047], [x, 91.292, .433]);
    for (const side of [-1, 1]) {
      box(f, metal, [.028, 6.35, .078], [x + side * half, 91.292, .453]);
    }
  }
  // The thin roof guard sits behind the two ends of the lettering.
  const width = w - 1.28;
  box(f, stone, [width + .058, .061, .062], [0, 96.559, -.726]);
  for (let i = 0; i <= 12; i++) {
    box(f, stone, [.051, .58, .053], [(i / 12 - .5) * width, 96.256, -.726]);
  }
}

// The scalloped hem is confined to the fabric on East Daming Road.
// https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/98c6db5ee29bae2b8ae025bc99c90bff.jpg
function valance(p: Plan, cloth: Members) {
  const f = front(p[9], p[10]);
  const span = (length(p[9], p[10]) - .47) / 3;
  const n = Math.round((span - .12) / .338), pitch = (span - .12) / n;
  for (let j = -1; j <= 1; j++) {
    const x = (j - .5) * span + .06;
    for (let i = 0; i < n; i++) {
      const a = x + pitch * i;
      cloth.quad(f(a, 4.129, 1.441), f(a + pitch * .28, 4.093, 1.454),
        f(a + pitch * .72, 4.093, 1.454), f(a + pitch, 4.129, 1.441));
    }
  }
}

// East Daming Road 1050. The close view resolves eight amber cells in
// each lantern, a spun bronze surround and the three-colour stone inlay.
// https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/a06c71080bbb6746cf4144a4d2f37209.jpg
// https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/bb35ff36729cf584ac88c25ee340df8a.jpg
function vestibule(f: Face, bay: number, bronze: Members, frame: Members, enamel: Members, box: Box) {
  for (const i of [-1.5, -.5, .5, 1.5]) {
    const x = i * bay;
    box(f, frame, [.078, 1.723, .133], [x, 4.48, .725]);
    for (let j = -3; j <= 3; j++) {
      box(f, frame, [.282, .032, .099], [x, 4.48 + j * .15, .695]);
    }
  }
  // Preserve the baked numerals. Their caps project to .500 and the
  // old substrate ends at .4755, leaving a narrow seat for the enamel.
  box(f, enamel, [.379, .218, .018], [-bay / 2, 3.392, .478]);
  // Use the same sixteen chords as the two half cylinders in bankM04.
  // Fold only the rim of the door over the two existing cap edges.
  const point = (i: number, r: number, y: number) => {
    const a = Math.PI * (i / 16 - .5);
    return f(r * Math.sin(a), y, .243 + r * Math.cos(a));
  };
  for (let i = 0; i < 16; i++) {
    frame.triangle(f(0, 1.169, .243), point(i, 1.322, 1.169), point(i + 1, 1.322, 1.169));
    for (const [y, h] of [[1.038, .074], [3.91, .261]]) {
      const profile = (j: number) => [
        point(j, 1.47, y - .014), point(j, 1.503, y),
        point(j, 1.503, y + h), point(j, 1.47, y + h + .014),
      ];
      const a = profile(i), b = profile(i + 1);
      for (let k = 0; k < 3; k++) bronze.quad(a[k], b[k], b[k + 1], a[k + 1]);
    }
  }
}

function inlay(f: Face, white: Members, grey: Members, slate: Members) {
  // The surveyed motif alternates the dark triangle from one side to
  // the other. Stop the outer edge on the landing, short of the stairs.
  const tile = .667;
  for (let i = -5; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      const x = i * tile, d = .251 + j * tile;
      const corner = (u: number, v: number) => f(x + u * tile, 1.037, d + v * tile);
      const a = corner(0, 0), b = corner(0, 1), c = corner(1, 1), e = corner(1, 0);
      const points = [a, b, c, e];
      const turn = (i + 5) % 2 + (j % 2) * 2;
      for (let k = 0; k < 4; k++) {
        const m = (k + turn) % 4;
        const stone = m === 0 ? slate : m === 2 ? grey : white;
        const left = points[k], right = points[(k + 1) % 4];
        stone.triangle(left, right, corner(.5, .5));
        if ((k === 0 && i === -5) || (k === 1 && j === 2) || (k === 2 && i === 4) || (k === 3 && !j)) {
          stone.quad(left, [left[0], 1.024, left[2]], [right[0], 1.024, right[2]], right);
        }
      }
    }
  }
}

export const greenland26: ShanghaiSite = {
  key: 'greenlandCornerAndLanterns26',
  ways: [],
  requires: [retail, tower],
  build(lots, material) {
    const { g, outline, group, finish } = block('Greenland North Bund street details', [348, 15], lots, material);
    g.group.position.y = -1.002;
    const p = outline(retail), q = outline(tower);
    if (p.length !== 13 || q.length !== 7 || length(p[11], q[0]) > .01 ||
      length(p[12], q[6]) > .01 || length(p[0], q[5]) > .01) throw Error('Review Greenland party walls');
    const frame = new Members(g, finish('Patinated mullions', 0x393433, .52, .381, .084));
    const glass = new Members(g, regentGlass(finish('Clear curved head', 0x9bb4bc, .142, .17, .001)));
    const bronze = new Members(g, finish('Brushed door bronze', 0xaf8269, .69, .287, .239));
    const cloth = new Members(g, finish('Shop valance', 0x74423f, .059, .811, .091));
    const white = new Members(g, finish('Pearl paving', 0xddd8d0, .059, .62, .186));
    const grey = new Members(g, finish('Blue grey stone', 0xb8b7bc, .072, .637, .138));
    const slate = new Members(g, finish('Graphite trim', 0x767981, .068, .658, .116));
    const enamel = new Members(g, finish('Address enamel', 0x077060, .183, .362, .213));
    const box: Box = (f, m, size, at) => panel(g, f, size, at, m.material);
    clerestory(p, frame, glass, box);
    valance(p, cloth);
    // M04 scales around [401,-3]. Express that pivot in M01's coordinates.
    const skin = scaled(q, .996, [53, -18]);
    const [a, b] = skin;
    westCrown(skin[6], a, grey, slate, box);
    const street = front(a, b), w = length(a, b);
    const cut = -w / 2 + 15.96, bay = (w / 2 - 1.39 - cut) / 8;
    const entry: Face = (x, y, d) => street(cut + 4.5 * bay + x, y, d);
    vestibule(entry, bay, bronze, frame, enamel, box);
    inlay(entry, white, grey, slate);
    for (const m of [frame, glass, bronze, cloth, white, grey, slate, enamel]) m.flush();
    return group();
  },
};
