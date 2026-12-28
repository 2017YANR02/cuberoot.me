import {
  between, block, front, length, localFace, offsetPoint, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 1098 Dongdaming Road. Gensler's undulating bands wrap the short sides.
// Retain the 180 m crown, 4.3 m storeys, revolving drums and existing lights.
// https://www.gensler.com/projects/pujiang-international-financial-plaza
// https://www.600638.com/index/fdc/info/id/15
const tower = 442978951, podium = 1267704258;
const centre: Point = [630.17, 18.54];
type Metals = { back: Members; metal: Members; rim: Members; wash: Members };
type Skin = Metals & { glass: Members };
type Elevation = 'river' | 'street';

// The tower and retail podium have opposite winding. In XZ the tower
// exterior is a positive offsetPoint distance, the retail exterior negative.
function area(p: Plan) {
  return p.reduce((a, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length];
    return a + (x * v - z * u) * .5;
  }, 0);
}

function ribbons(p: Plan, { back, metal, rim, wash }: Metals, elevation: Elevation) {
  // bankN08 already spans the two broad river bays. Its eight corner
  // sections lie 506 mm inside the glass. Join at the first exposed
  // section in each bay and leave the existing wave between them intact.
  const section = (at: Point, axis: Point, bulge = 0, seam = false) => {
    const vertex = (d: number, h: number) => {
      const [x, z] = between(at, axis, d);
      return (y: number): Vec3 => [x, y + h, z];
    };
    const root = seam ? -.032 : .042, d = .506 + .381 * bulge;
    return [vertex(root, .028), vertex(d - .108, .066), vertex(d, .185),
      vertex(d - .041, .518 + .046 * bulge), vertex(root, .592)];
  };
  const span = (i: number, t: number, seam = false) => {
    const a = p[i], b = p[i + 1], q = between(a, b, t), w = length(a, b);
    return section(q, [q[0] - (b[1] - a[1]) / w, q[1] + (b[0] - a[0]) / w], 4 * t * (1 - t), seam);
  };
  const bend = (i: number) => {
    const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
    // Short tangent returns soften the three tightest corners. The other
    // bends share a mitre, including the two concave end elevations.
    if (i === 5 || i === 10 || i === 16) {
      return [section(b, offsetPoint([a, b], 1, 1)), section(b, offsetPoint([b, c], 0, 1))];
    }
    return [section(b, offsetPoint([a, b, c], 1, 1))];
  };
  // The mobile bankN08 camera can still see the eastern return at 8–9.
  // The two groups share their end sections at 9 and 19 without end caps.
  const paths: ReturnType<typeof section>[][] = [];
  if (elevation === 'river') {
    paths.push(
      [span(3, 8 / 9, true), ...bend(4), ...bend(5), ...bend(6), ...bend(7), ...bend(8), ...bend(9)],
      [...bend(19), ...bend(20), ...bend(0), ...bend(1), span(1, 1 / 8, true)],
      [span(1, 7 / 8, true), ...bend(2), ...bend(3), span(3, 1 / 9, true)],
    );
  } else {
    const street = [];
    for (let i = 9; i <= 19; i++) {
      street.push(...bend(i));
      // Back bows are estimates taken from the matching long river bays.
      if (i === 11 || i === 13) for (const t of [.25, .5, .75]) street.push(span(i, t));
    }
    paths.push(street);
  }
  for (let row = 0; row < 36; row++) {
    const y = 8.4 + row * 4.3;
    const sectionMaterials = [back, metal, [1, 10, 21, 32, 35].includes(row) ? wash : rim, back];
    for (const path of paths) {
      const nodes = path.map(station => station.map(v => v(y)));
      for (let i = 1; i < nodes.length; i++) {
        const a = nodes[i - 1], b = nodes[i];
        sectionMaterials.forEach((part, k) => part.quad(a[k], b[k], b[k + 1], a[k + 1]));
      }
    }
  }
}

function pane(f: Face, m: Members, l: number, r: number, b: number, t: number, d: number) {
  m.quad(f(l, b, d), f(r, b, d), f(r, t, d), f(l, t, d));
}

// A laminated outer skin and a metal pressure cap over the existing
// lobby glazing. Stop either side of the central pier and the two curved
// door jambs. Only the upper panes continue across the drum hoods.
function foyer(p: Plan, { glass, metal, back }: Skin) {
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], f = front(b, a);
    const width = length(a, b), count = Math.max(1, Math.round(width / 4.85)), bay = width / count;
    for (let j = 0; j < count; j++) {
      const x = j * bay - width / 2, joint = x + bay * .54;
      const offset = j - (count - 1) / 2;
      const door = i === 3 && Math.abs(offset) <= 1;
      const start = door ? 4.805 : 1;
      for (const [l, r] of [[x + .421, joint - .036], [joint + .036, x + bay - .221]]) {
        pane(f, glass, l, r, start, 7.499, .112);
        if (door) {
          const drum = offset !== 0, axis = .159 + offset * bay;
          const side = l > joint ? 1 : -1;
          const cut = axis + side * (drum ? 1.16 : .534);
          const a = side > 0 ? cut : l, b = side > 0 ? r : cut;
          pane(f, glass, a, b, 1, 3.059, .112);
          pane(f, glass, drum ? l : a, drum ? r : b, 3.367, 4.215, .112);
        }
      }
      const edge = (s: number, y: number) => f(joint + s * .049, y, .065);
      const nose = (s: number, y: number) => f(joint + s * .026, y, .163);
      back.quad(edge(-1, start), nose(-1, start), nose(-1, 7.5), edge(-1, 7.5));
      back.quad(nose(1, start), edge(1, start), edge(1, 7.5), nose(1, 7.5));
      metal.quad(nose(-1, start), nose(1, start), nose(1, 7.5), nose(-1, 7.5));
    }
  }
}

// Sightline and door spacing from pujiangQuayLobby. The glass thickness,
// lock rail and hem under the drum hood are estimates from the approach.
// https://www.quanhuaoffice.com/images/hkq/pujiangguoji02.jpg
function drums(f: Face, bay: number, { glass, metal, wash, back }: Skin) {
  // Fold the shoulders of the existing steel pier to meet its inset trim.
  const pier = (s: number, y: number, inner: boolean) =>
    f(.159 + s * (inner ? .434 : .529), y, inner ? .775 : .707);
  for (const s of [-1, 1]) {
    const left = s > 0;
    metal.quad(pier(s, .078, left), pier(s, .078, !left), pier(s, 4.31, !left), pier(s, 4.31, left));
  }
  // Turn the upper canopy edge back above the existing black drip groove.
  const end = bay * 1.5 + .146;
  const trim = (s: number) => {
    const x = .159 + s * end;
    return [f(x, 4.468, 5.527), f(x, 4.505, 5.561), f(x, 4.65, 5.561), f(x, 4.715, 5.512)];
  };
  const a = trim(-1), b = trim(1);
  for (let i = 0; i < 3; i++) metal.quad(a[i], b[i], b[i + 1], a[i + 1]);
  for (const door of [-1, 1]) {
    const x = .159 + door * bay;
    const polar = (a: number, r: number, y: number) =>
      f(x + r * Math.sin(a), y, 1.516 + r * Math.cos(a));
    for (const sign of [-1, 1]) {
      const at = (i: number, r: number, y: number) => polar(sign * (.595 + (Math.PI - 1.19) * i / 10), r, y);
      for (let k = 0; k < 10; k++) {
        const l = sign > 0 ? k : k + 1, r = sign > 0 ? k + 1 : k;
        glass.quad(at(l, 1.599, .14), at(r, 1.599, .14), at(r, 1.599, 2.974), at(l, 1.599, 2.974));
        metal.quad(at(l, 1.606, 1.061), at(r, 1.606, 1.061), at(r, 1.606, 1.084), at(l, 1.606, 1.084));
      }
    }
    for (let k = 0; k < 4; k++) {
      const a = Math.PI * (.25 + k * .5), dx = Math.sin(a), dz = Math.cos(a);
      const leaf: Face = (u, y, d = 0) => f(x + u * dx - d * dz, y, 1.516 + u * dz + d * dx);
      // The old leaf, wheel seals and bottom rail stay in place.
      const side = Math.sign(dx);
      const [l, r] = side > 0 ? [.088, 1.453] : [1.453, .088];
      for (const [b, t] of [[.17, .98], [1.082, 2.88]]) pane(leaf, glass, l, r, b, t, side * .036);
      pane(leaf, metal, l, r, 1.016, 1.049, side * .042);
    }
    const hem = (i: number) => {
      const a = (Math.PI - .595) * i / 16;
      return [polar(a, 1.604, 2.985), polar(a, 1.643, 2.962),
        polar(a, 1.667, 3.016), polar(a, 1.642, 3.053)];
    };
    for (let i = -16; i < 16; i++) {
      const a = hem(i), b = hem(i + 1);
      wash.quad(a[0], b[0], b[1], a[1]);
      metal.quad(a[1], b[1], b[2], a[2]);
      back.quad(a[2], b[2], b[3], a[3]);
    }
  }
  // Recessed reflectors on the underside of the canopy beams.
  for (let i = 0; i <= 9; i++) {
    const x = .159 + (i - 4.5) * bay / 3;
    for (let j = 0; j < 3; j++) {
      const a = .398 + 1.72 * j, b = a + 1.41;
      const edge = (u: number, y: number) => [f(x + u, y, a), f(x + u, y, b)];
      const [l, h] = edge(-.066, 4.373), [m, n] = edge(-.04, 4.337);
      const [s, t] = edge(.04, 4.337), [r, v] = edge(.066, 4.373);
      metal.quad(l, m, n, h);
      wash.quad(m, s, t, n);
      metal.quad(s, r, v, t);
    }
  }
}

// East Daming Road 1118. bankC01 owns the surveyed shopping frontage,
// entrance canopies and atrium. Fit to its existing glazing and tie rods.
// https://www.shhk.gov.cn/xwzx/002008/002008040/20230430/368d3e52-32ee-4e1a-8b05-fb922712af65.html
function retail(mall: Plan, { glass, metal, back }: Skin) {
  for (let i = 0; i < mall.length; i++) {
    const a = mall[i], b = mall[(i + 1) % mall.length], f = front(a, b);
    const w = length(a, b), half = w / 2;
    if (i !== 5 && i !== 6) {
      pane(f, glass, -half, half, 5.353, 10.257, .046);
      if (i > 1) pane(f, glass, -half, half, 10.833, 15.757, .046);
    }
    if (![4, 10, 13, 22, 36].includes(i)) {
      pane(f, glass, -half, half, -.091, 4.774, .046);
      continue;
    }
    const pitch = w / (2 * Math.round(w / 3.76));
    for (const sign of [-1, 1]) {
      const x = sign * pitch;
      pane(f, glass, sign < 0 ? -half : pitch + .09, sign < 0 ? -pitch - .09 : half, -.091, 4.774, .046);
      pane(f, glass, sign < 0 ? -pitch + .09 : .062, sign < 0 ? -.062 : pitch - .09, -.068, 3.051, -.398);
      const rod = (d: number) => f(x, 4.56 - 1.04 * (d - .08) / 1.792, d);
      metal.strut(rod(.18), rod(.401), .098, 6);
      metal.strut(rod(1.717), rod(1.869), .082, 6);
      back.strut(rod(.331), rod(.365), .114, 6);
    }
    pane(f, glass, -pitch + .09, pitch - .09, 3.23, 4.661, -.398);
  }
  // The host roof is a shallow vault. Each outer pane follows the same
  // two triangles, below the transverse cap, 22 mm clear of its backing.
  const roof = localFace(582 - centre[0], -32 - centre[1], .21);
  const top = (i: number, j: number) => {
    const a = i / 9 - 1, b = j / 5 - 1;
    return roof(17 * a, 17.442 + 1.33 * (1 - b * b), 11.7 * b * Math.sqrt(1 - .69 * a ** 6));
  };
  for (let i = 0; i < 18; i++) for (let j = 0; j < 10; j++) {
    glass.quad(top(i, j), top(i, j + 1), top(i + 1, j + 1), top(i + 1, j));
  }
}

function build(elevation: Elevation): ShanghaiSite['build'] {
  return (lots, material) => {
    const { g, finish, outline, group } = block('Pujiang ' + elevation + ' eaves', centre, lots, material);
    const p = outline(tower);
    if (p.length !== 21 || Math.abs(area(p) + 1960.855) > .02 || Math.abs(length(p[3], p[4]) - 25.556) > .01 ||
        length(p[1], [607 - centre[0], 37 - centre[1]]) > .01) {
      throw Error('Review Pujiang tower bends against the baked shell');
    }
    const metals = {
      back: new Members(g, finish('Anodised soffit', 0x344451, .43, .39, .048)),
      metal: new Members(g, finish('Satin aluminium', 0x99a7ac, .49, .384, .139)),
      rim: new Members(g, finish('Champagne lip', 0xdfbe8c, .44, .351, .252)),
      wash: new Members(g, finish('Reflected light', 0xffd59a, .26, .394, .521)),
    };
    ribbons(p, metals, elevation);
    if (elevation === 'street') {
      const mall = outline(podium);
      if (mall.length !== 46 || Math.abs(area(mall) - 4108.995) > .02 ||
          length(mall[0], [538.1 - centre[0], -70.6 - centre[1]]) > .01) {
        throw Error('Review Pujiang retail frontage against the baked podium');
      }
      const glass = new Members(g, architecturalGlass(finish('Laminated glass', 0x7e9fb0, .31, .19, .001)));
      const skin = { ...metals, glass };
      foyer(p, skin);
      drums(front(p[4], p[3]), length(p[3], p[4]) / 5, skin);
      retail(mall, skin);
      glass.flush();
    }
    for (const member of Object.values(metals)) member.flush();
    return group();
  };
}

export const pujiang26: ShanghaiSite = {
  key: 'pujiangFoldedEaves26',
  ways: [],
  requires: [tower],
  build: build('river'),
};

export const pujiangNear26: ShanghaiSite = {
  key: 'pujiangNear26',
  ways: [],
  requires: [tower, podium],
  build: build('street'),
};
