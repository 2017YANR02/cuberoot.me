import { CircleGeometry, LatheGeometry, Vector2, type Material } from 'three';
import { between, block, front, length, localFace, offsetPoint, onFace, panel, type Face, type Plan } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { masonry } from './space-shanghai-masonry';
import { eave } from './space-shanghai-super-cladding';
import { Members } from './space-shanghai-tower-members';

// JERDE's river elevation and the night view in https://m.winshang.com/news723606.html
// inform the warm outline. The channels are estimated to fit the two existing
// 194 mm and 151 mm fascia courses, not a survey of the lighting installation.
export const superbrandDetail: ShanghaiSite = {
  key: 'superBrandRiverEaves',
  ways: [],
  requires: [40779113, 520958000, 520958001, 165166873, 165166875, 165166872, 165166863],
  build(lots, material) {
    // Use the west drum centre and the 96-sided profile from superRiver.
    // Only the arc above the terrace windbreak faces the river.
    const { g, finish, group } = block('Super Brand river cornice', [-493.1484, 1660.8017], lots, material);
    const bronze = finish('bronze light channels', 0x78503c, .318, .369, .119);
    const opal = finish('warm diffusers', 0xffd19e, .057, .324, .758);
    const angles = Array.from({ length: 31 }, (_, i) => (30 + i) * 2 * Math.PI / 96);
    const arc = (radius: number): Plan => angles.map(a => [radius * Math.cos(a), radius * Math.sin(a)]);
    const strip = (inner: number, outer: number) => ({ points: [...arc(inner).reverse(), ...arc(outer)] });

    for (const [r, y, height] of [[32.88, eave - .083, .17], [32.821, 45.3575, .132]]) {
      // Bed the channel in the coping. Its lens projects past the bronze
      // but stays clear of the vertical joints and the raised Chinese sign.
      g.extrude(strip(r - .024, r + .068), y - height / 2, height, bronze);
      g.extrude(strip(r + .052, r + .096), y - .04, .08, opal);
      // At every second facade joint a narrow clip bridges the lens.
      for (let i = 3; i < angles.length - 1; i += 3) {
        const face = localFace(0, 0, angles[i] - Math.PI / 2);
        panel(g, face, [.062, height - .008, .065], [0, y, r + .08], bronze);
      }
    }
    return group();
  },
};

// Thin rolled sheets over the existing round piers. The backs die into the
// old metal. Leave the blue wing's vertical light guides clear of the folds.
function rolledCover(g: CityGeometry, face: Face, u: number, copper: Material,
  wing?: { bronze: Material; lens: Material }) {
  const r = wing ? 1.239 : 1.195;
  // In both river photographs the end caps sit about four metres above
  // the chevrons. The outer wings stand proud of the glass at 1.38 m.
  const joints = [.126, 4.885, 8.815, 12.38, 15.315, 18.44];
  const shell: Face = (x, y, d = 0) => face(u + x, y, wing ? .361 + d + .54 * Math.min(1, d / .35) : d);
  if (wing) {
    // Bring the old 4.728 m linear fixture through the deeper folded
    // casing. The recessed lens remains visible from the bridge.
    panel(g, face, [.284, 6.49, .631], [u, 12.028, 1.742], wing.bronze);
    panel(g, face, [.108, 4.716, .085], [u, 12.792, 2.078], wing.lens);
  }
  for (let j = 1; j < joints.length; j++) {
    const lo = joints[j - 1], hi = joints[j] - .074;
    const section = [new Vector2(r - .17, lo), new Vector2(r, lo + .026),
      new Vector2(r, hi - .026), new Vector2(r - .17, hi)];
    const split = wing && (j === 3 || j === 4);
    for (const a of split ? [-Math.PI / 2, .093] : [-Math.PI / 2]) {
      const sheet = new LatheGeometry(section, split ? 5 : 10, a, split ? Math.PI / 2 - .093 : Math.PI);
      onFace(g, shell, sheet, copper);
    }
    if (wing && j > 1) {
      const recess = [new Vector2(r - .14, lo - .084), new Vector2(r - .14, lo + .01)];
      onFace(g, shell, new LatheGeometry(recess, 10, -Math.PI / 2, Math.PI), wing.bronze);
    }
    if (j === joints.length - 1) {
      const cap = new CircleGeometry(r - .17, 10, Math.PI, Math.PI);
      onFace(g, shell, cap.rotateX(-Math.PI / 2).translate(0, hi, 0), copper);
    }
  }
}

// The chevron band and the staggered light tracks are clearest in the
// 8,256 px night view in https://m.winshang.com/news723606.html . The glass
// shader lights the pane behind each opaque steel blade. Add the opal nose
// only on the two lit stretches of the blade, keeping the dark gap between.
function westScreen(g: CityGeometry, ring: Plan, copper: Material, bronze: Material, lens: Material) {
  const f = front(ring[22], ring[21]), w = length(ring[21], ring[22]);
  const reveal = new Members(g, bronze), diffuser = new Members(g, lens);
  for (let i = 0; i < 3; i++) rolledCover(g, f, w * (i / 5 - .5), copper, { bronze, lens });
  // The screen starts at 14.948. Fold the lower reveal underneath the
  // glass so the chevrons never sit behind the opaque spandrel.
  panel(g, f, [w, 1.326, .37], [0, 14.31, .939], copper);
  for (let i = 0; i < 25; i++) {
    const u = w * (i / 25 - .5), v = u + w / 25;
    const drop = i % 2 ? .297 : -.297;
    reveal.strut(f(u, 13.67, 1.172), f(u, 14.953, 1.172), .064, 4, .126);
    for (const y of [14.116, 14.503]) {
      reveal.strut(f(u, y + drop, 1.166), f(v, y - drop, 1.166), .076, 4, .14);
    }
  }
  for (let j = 1; j <= 20; j++) {
    const y = 15.379 + j * 1.275;
    const inset = j % 2 === 0 ? 3.14 : .26;
    // At the highest station the original steel eave projects past the
    // normal blade. Seat that diffuser on the eave's own outer surface.
    const support = j === 20 ? .714 + 1.879 / 2 : 1.423 + .123 / 2;
    // Taper both ends towards the steel. Follow the soft left and right
    // lobes in the photograph without hard-edged rectangles on the glass.
    const t = j / 20;
    const spans = [[.2 * t ** 7, .37 + .22 * Math.exp(-((j - 6) ** 4) / 160)],
      [.705 + .04 * Math.cos(t * 9), 1 - .11 * t ** 7]];
    for (const [a, b] of spans) {
      const start = Math.max(inset, w * a) - w / 2, end = Math.min(w - inset, w * b) - w / 2;
      // The second sash starts 73 mm above each middle blade. Let the
      // lens fall below the rail and leave a gap below that upper sash.
      const edge = (x: number, upper: number, lower: number, out: number) => [
        f(x, y + .025, support - .026), f(x, y + upper, support + out),
        f(x, y - lower, support + out), f(x, y - .025, support - .026),
      ];
      let previous = edge(start, .014, .014, -.007);
      for (const section of [edge(start + (end - start) * .19, .056, .128, .153),
        edge(end - (end - start) * .19, .056, .128, .153), edge(end, .014, .014, -.007)]) {
        for (let k = 0; k < 3; k++) {
          (k === 1 ? diffuser : reveal).quad(previous[k], previous[k + 1], section[k + 1], section[k]);
        }
        previous = section;
      }
    }
  }
  reveal.flush();
  diffuser.flush();
}

// JERDE's river photograph and the 2013 and 2025 river views give the
// bracket stations as fractions of the width between the red and blue wings.
// https://www.jerde.com/projects/8354/super-brand-mall
// https://commons.wikimedia.org/wiki/File:Super_Brand_Mall_Shanghai_20130617_IMG_1187_by_Emha.jpg
// https://www.wenxuecity.com/blog/202506/64941/8909.html
// All section sizes, mounting depths and lighting levels are estimates.
export const superBrandFacadeDetail: ShanghaiSite = {
  key: 'superBrandFacadeDetail', ways: [], requires: superbrandDetail.requires,
  build(lots, material) {
    const { g, outline, finish, group } = block('Super Brand west frontage', [-493.1484, 1660.8017], lots, material);
    const ring = outline(40779113);
    const buff = masonry(finish('buff stone inlay', 0xd5af84, .12, .58, .15));
    const champagne = finish('folded champagne covers', 0xd1ae79, .41, .37, .2);
    const copper = finish('rose anodised sheets', 0xb88f7b, .3, .46, .129);
    const bronze = finish('recessed bronze reveals', 0x715342, .42, .4, .08);
    const lens = finish('opal downlights', 0xffd89f, .09, .34, 1.73);
    const floor = (i: number) => 10.299 + i * 5.136;

    // The wide buff course stops at the outer corner. The thinner one above
    // it wraps around the return. Mitre each run to the red stone facets.
    const course = (run: Plan, inner: number, outer: number) => {
      const offset = (out: number) => run.map((_, i) => offsetPoint(run, i, out));
      return { points: [...offset(inner).reverse(), ...offset(outer)] };
    };
    const red = ring.slice(10, 18), wide = red.slice(0, -1);
    g.extrude(course(wide, .397, .57), floor(2) - .485, 1.635, buff);
    g.extrude(course(red, .397, .557), floor(4) + .667, .492, buff);
    const transom = course(red, -.027, .142);
    for (const level of [1, 2, 3, 4, 5]) g.extrude(transom, floor(level) - 2.81, .114, bronze);
    const jamb = front(ring[17], ring[16]);
    panel(g, jamb, [.155, 25.92, .263], [length(ring[16], ring[17]) / 2 - .043, 23.184, .072], bronze);

    // A pair of wide-spaced hoods above the splayed braces and a narrower
    // pair below. Keep all hardware off the glazed strips and bridge doors.
    const centre = front(ring[19], ring[18]);
    const upperTie = [between(ring[17], ring[18], .582), ring[18], ring[19], between(ring[19], ring[20], .544)];
    g.extrude(course(upperTie, .364, 1.115), floor(5) - 1.035, .341, champagne);
    panel(g, centre, [3.121, .34, .54], [-.47, floor(3) - .76, .685], champagne);
    for (const [bay, across, side] of [[17, .582, 1], [19, .544, -1]]) {
      const f = front(ring[bay + 1], ring[bay]);
      const u = (across - .5) * length(ring[bay], ring[bay + 1]);
      const hood = (x: number, y: number) => {
        panel(g, f, [1.22, 1.01, .29], [x, y, .54], bronze);
        panel(g, (s, h, d = 0) => f(x + s * (1 + .18 * h), y + h, .94 + d + .24 * h),
          [1.12, .93, .76], [0, 0, 0], champagne);
        panel(g, f, [1.28, .119, 1.11], [x, y + .47, .968], bronze);
        panel(g, f, [.78, .078, .36], [x, y - .48, .932], lens);
      };
      hood(u, floor(5) - .895);
      hood(u, floor(4) - .336);
      // The right tie crosses p19. Its foot is square to the next facet.
      const foot = side > 0 ? f : centre;
      const end = side > 0 ? u + 3.65 : length(ring[18], ring[19]) / 2 - 1.45;
      panel(g, foot, [.4, .328, .23], [end, floor(4) - 1, .527], bronze);
      g.beam(f(u + side * .42, floor(4) - .426, 1.02), foot(end, floor(4) - 1, .585), .187, bronze);
      const x = -.47 - side * 1.558;
      panel(g, centre, [1.08, .89, .74], [x, floor(3) - .53, .743], champagne);
      panel(g, centre, [.88, .113, .41], [x, floor(3) - .98, .836], bronze);
    }

    // Recess the small fixtures in the projecting soffit.
    for (let i = 17; i < 20; i++) {
      const f = front(ring[i + 1], ring[i]), span = length(ring[i], ring[i + 1]);
      rolledCover(g, f, span * ([.029, .434, .761][i - 17] - .5), copper);
      const bays = Math.round(span / 1.49);
      for (let j = 0; j < bays; j++) {
        const u = span * ((j + .5) / bays - .5);
        for (const level of [2, 4]) {
          panel(g, f, [.41, .085, .304], [u, floor(level) - 1.294, .268], bronze);
          panel(g, f, [.266, .058, .197], [u, floor(level) - 1.347, .282], lens);
        }
      }
    }
    westScreen(g, ring, copper, bronze, lens);

    // Pick out every other existing clerestory post on the 96-sided drum.
    // Neither the bronze letters nor either cornice light is duplicated.
    for (let i = 30; i <= 60; i += 2) {
      const f = localFace(0, 0, i * Math.PI / 48 - Math.PI / 2);
      panel(g, f, [.29, 3.233, .235], [0, 43.694, 32.08], champagne);
      panel(g, f, [.392, .19, .372], [0, 42.17, 32.132], bronze);
    }
    // The upper rail is on the clerestory ledge above the restaurant.
    const rail = Array.from({ length: 31 }, (_, i): [number, number] => {
      const a = (30 + i) * Math.PI / 48;
      return [32.175 * Math.cos(a), 32.175 * Math.sin(a)];
    });
    g.extrude(course(rail, -.046, .073), 42.963, .089, bronze);
    // Short downlights on the exposed arc to the left of SUPER BRAND MALL.
    for (let i = 49; i <= 58; i++) {
      const f = localFace(0, 0, (i + .5) * Math.PI / 48 - Math.PI / 2);
      panel(g, f, [.342, .171, .24], [0, 41.874, 32.429], bronze);
      panel(g, f, [.24, .122, .177], [0, 41.754, 32.47], lens);
    }
    return group();
  },
};
