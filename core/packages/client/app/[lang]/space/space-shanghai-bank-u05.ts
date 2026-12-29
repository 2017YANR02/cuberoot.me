import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, onFace, panel, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// West of the southern lane off Yangshupu Road. The footprint has no
// height or house name. The lane survey identifies two occupied floors.
// https://www.openstreetmap.org/way/1371845614
// https://blog.sina.com.cn/s/blog_5d1bdf480102w2n8.html
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// https://finance.sina.com.cn/jjxw/2024-10-29/doc-incuehuh2232674.shtml
// Two runs of red tile separated at mid-span on Esri World Imagery,
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214187/439103
// 121.50821 E, 31.25318 N. Timber window galleries, arch shapes, lights
// and bay count are estimates following the surviving Huimin Road range.
// The gateway and the shop murals there are not repeated on this frontage.
type Mat = THREE.Material;
type Opening = {
  x: number; bottom: number; top: number; width: number;
  lights: number; warm: boolean; arch?: number; door?: boolean;
};
const pair = [-1, 1] as const;
const vector = ([x, y]: [number, number]) => new THREE.Vector2(x, y);

export const bankU05: ShanghaiSite = {
  key: 'bankU05',
  ways: [1371845614],
  build(lots, material) {
    const { g, finish, outline, group } = block('Jinyang Li south lane west range', [867, 24], lots, material);
    g.group.position.y = -1.002;
    const [a, b, c, d] = outline(1371845614);
    // The 4 m lane on way/450306851 cuts into the NE corner. Keep both
    // the plinth and all projecting sills inside the remaining footprint.
    const width = length(b, c) - .88, half = width / 2, pitch = width / 6;
    const depth = Math.min(length(a, b), length(c, d)) - 1.564, run = depth / 2;
    const base = front(c, b);
    const street: Face = (u, y, out = 0) => base(u - .16, y, out - .72);
    const gallery: Face = (u, y, out = 0) => street(u, y, out + .435);
    const back: Face = (u, y, out = 0) => street(-u, y, -depth - out);
    const end = (sign: number, x: number): Face => (u, y, out = 0) =>
      street(x + sign * out, y, -run - sign * u);

    const brick = exteriorFinish(finish('pale blue brick', 0xa7b4ad, .039, .836, .12), 'brick');
    const red = heritageFinish(finish('pressed red brick', 0xac6049, .014, .793, .106), 'brick');
    const stone = heritageFinish(finish('stone trim', 0xd4c8b4, .045, .77, .156), 'granite');
    const roof = exteriorFinish(finish('weathered red tile', 0x854639, .039, .748, .073), 'tile');
    const wood = heritageFinish(finish('oxblood timber', 0x673b38, .02, .68, .086), 'wood');
    const sash = heritageFinish(finish('painted joinery', 0x3a514b, .08, .65, .094), 'wood');
    const iron = finish('iron fittings', 0x333433, .36, .48, .071);
    const glass = heritageFinish(finish('cool reflections', 0x4e626e, .21, .195, .064), 'window');
    const lit = heritageFinish(finish('lamplit curtains', 0xb79a75, .13, .265, .736), 'window');

    const box = (f: Face, m: Mat, x: number, y: number, z: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, z], m);
    function profile(f: Face, m: Mat, points: Plan, z: number, t: number, cuts: Plan[] = []) {
      const shape = new THREE.Shape(points.map(vector));
      for (const cut of cuts) shape.holes.push(new THREE.Path(cut.map(vector)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
      removeCollinearCaps(geo);
      onFace(g, f, geo.translate(0, 0, z), m);
    }

    // The voussoirs follow the same segmented curve as the actual reveal.
    // The end joints fan outward a little and the stone key stands proud.
    function opening(f: Face, o: Opening): Plan {
      const { x, bottom, top, width: w, lights, warm, arch = 0, door } = o;
      const y = (bottom + top) / 2, h = top - bottom, radius = w / 2;
      const cut: Plan = [[x - radius, bottom], [x + radius, bottom]];
      const archPoint = (i: number, lift: number): [number, number] => {
        const t = 1 - 2 * i / 11;
        return [x + t * (radius + lift * .56), top + arch * (1 - t * t) + lift];
      };
      if (arch) {
        for (let i = 0; i <= 11; i++) {
          cut.push(archPoint(i, 0));
          if (i === 11) continue;
          const key = i === 5;
          const lo = i + .024, hi = i + .976, rise = key ? .242 : .187;
          profile(f, key ? stone : red, [archPoint(lo, 0), archPoint(hi, 0),
            archPoint(hi, rise), archPoint(lo, rise)], -.024, key ? .118 : .087);
        }
      } else {
        cut.push([x + radius, top], [x - radius, top]);
        if (f !== gallery) box(f, red, x, top + .078, .01, w + .364, .163, .089);
      }

      // A deep glaze plane sits behind the lining. For an arched opening
      // only the portion above the transom continues into the curved head.
      const low = door ? top - .386 : bottom;
      box(f, warm ? lit : glass, x, (low + top + arch) / 2, -.19, w + .028, top + arch - low + .026, .044);
      const frame = f === gallery ? stone : sash;
      for (const sign of pair) {
        box(f, sash, x + sign * radius, y, -.105, .09, h + .082, .149);
        if (f === gallery) {
          box(f, sash, x + sign * (radius + .043), y, .016, .105, h + .21, .086);
          box(f, wood, x + sign * (radius + .115), y, .044, .095, h + .289, .124);
        }
        if (door) {
          const u = x + sign * radius / 2, high = low - bottom;
          box(f, wood, u, bottom + high / 2, -.154, radius - .014, high, .107);
          box(f, stone, x + sign * (radius + .09), y, .019, .196, h + .032, .22);
          box(f, stone, x + sign * (radius + .094), bottom + .16, .054, .251, .396, .212);
          box(f, stone, x + sign * (radius + .08), top - .047, .039, .302, .136, .257);
          for (const j of [.136, .52, .91])
            box(f, sash, u, bottom + high * j, -.091, radius - .054, .082, .052);
          for (const j of [-.41, .41])
            box(f, wood, u + j * radius, bottom + high / 2, -.082, .067, high, .053);
          box(f, iron, x + sign * .118, 1.18, -.05, .055, .234, .109);
        }
      }
      for (let i = 1; i < lights; i++) {
        const t = 2 * i / lights - 1, height = top - low + arch * (1 - t * t);
        box(f, frame, x + t * radius, low + height / 2, -.105, i % 2 ? .044 : .068, height + .035, .145);
      }
      for (const t of door ? [0, 1] : [0, .38, .768, 1])
        box(f, frame, x, low + (top - low) * t, -.092, w + .022, t === 0 || t === 1 ? .078 : .041, .134);
      if (door) {
        box(f, wood, x, (bottom + low) / 2, -.14, .064, low - bottom, .093);
        box(f, stone, x, bottom - .076, -.045, w + .43, .167, .522);
      } else {
        box(f, f === gallery ? wood : stone, x, bottom - .042, -.019, w + .274, .124, .331);
        if (f === gallery) {
          box(f, sash, x, bottom - .046, .12, w + .303, .085, .095);
          box(f, wood, x, top + .087, .042, w + .326, .157, .182);
        }
        if (arch) for (const s of pair)
          box(f, red, x + s * (radius + .07), top - .079, .017, .25, .155, .111);
      }
      return cut;
    }

    function wall(f: Face, m: Mat, x: number, low: number, high: number, cuts: Opening[]) {
      profile(f, m, [[-x, low], [x, low], [x, high], [-x, high]], -.225, .225, cuts.map(o => opening(f, o)));
    }
    // A continuous buried plinth, shallow street recess and projecting
    // timber gallery. The underside of the projection is closed by joists.
    box(street, stone, 0, .037, -run, width + .086, .211, depth + .124);
    box(street, wood, 0, 3.528, -run + .218, width - .042, .21, depth + .467);
    const lower: Opening[] = [], upper: Opening[] = [], rear: Opening[] = [];
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * pitch, door = i === 1 || i === 4;
      lower.push({ x, bottom: door ? .173 : .849, top: 2.64, width: door ? 1.46 : 2.33,
        arch: door ? .332 : .243, lights: 4, warm: i === 1 || i === 3 || i === 5, door });
      upper.push({ x, bottom: 4.373, top: 6.398, width: 2.786, lights: 4, warm: i === 0 || i === 2 || i === 3 });
      const passage = i === 0 || i === 3;
      rear.push({ x, bottom: passage ? .173 : 1.012, top: 2.824, width: passage ? 1.26 : 1.695,
        lights: 3, warm: i === 2 || i === 4, door: passage });
      rear.push({ x, bottom: 4.424, top: 6.284, width: 2.092, lights: 4, warm: i === 0 || i === 4 || i === 5 });
      for (const sign of pair) {
        const u = x + sign * (pitch / 2 - .371);
        box(gallery, wood, u, 5.246, .022, .111, 3.462, .099);
        box(street, wood, u, 3.387, .179, .157, .148, .619);
        g.beam(street(u, 2.94, -.027), street(u, 3.384, .408), .113, wood);
      }
    }
    wall(street, brick, half - .127, .103, 3.473, lower);
    wall(gallery, wood, half - .152, 3.581, 7.153, upper);
    wall(back, brick, half - .146, .113, 7.319, rear);
    box(gallery, wood, 0, 4.044, .026, width - .3, .108, .123);
    box(gallery, wood, 0, 6.615, .028, width - .29, .13, .141);
    box(back, stone, 0, 3.614, .018, width - .251, .146, .145);
    // The downpipes return under the timber projection, as on the
    // neighbouring north row. The shoe ends against the stone base.
    for (const x of [-pitch * 2, 0, pitch * 2]) {
      g.beam(street(x, .102, .057), street(x, 3.096, .057), .108, iron, .108, true);
      g.beam(street(x, 3.067, .057), street(x, 3.591, .56), .109, iron, .109, true);
      g.beam(street(x, 3.55, .56), street(x, 7.013, .56), .111, iron, .111, true);
      for (const y of [.48, 2.855, 3.966, 6.578])
        box(street, iron, x, y, y < 3 ? .04 : .512, .167, .065, .233);
    }

    const span = run + .614, crown = 9.482, eave = 7.095;
    const heightAt = (u: number) => crown - (crown - eave) * Math.abs(u) / span;
    for (const sign of pair) {
      const f = end(sign, sign * half);
      const cuts: Opening[] = [];
      for (const side of pair) {
        cuts.push({ x: 2.626 * side, bottom: 1.109, top: 2.689, width: 1.379, lights: 2, warm: sign === side });
        cuts.push({ x: 2.626 * side, bottom: 4.568, top: 6.118, width: 1.57, lights: 3, warm: side === -1 });
      }
      const edge = (p: number, y: number): [number, number] => [sign * p, y];
      profile(f, brick, [edge(run, .094), edge(-run, .094), edge(-run, 3.485), edge(-run - .435, 3.485),
        edge(-run - .435, heightAt(run + .435)), [0, crown], edge(run, heightAt(run))],
        -.212, .212, cuts.map(o => opening(f, o)));
      box(f, stone, 0, 3.58, .016, depth + .046, .147, .129);
      box(f, red, 0, 7.082, .011, depth + .031, .134, .116);
      box(f, stone, 0, 7.978, .034, 1.182, .728, .147);
      box(f, iron, 0, 7.981, .107, .974, .565, .06);
      for (let i = -2; i <= 2; i++) box(f, sash, 0, 7.98 + i * .103, .147, .96, .051, .082);
    }
    // The two tile fields meet at a party wall. Carry its ridge and the
    // two gable copings along the roof slope, with a short return at each foot.
    const section = end(1, 0);
    profile(section, roof, [[-span, eave - .135], [0, crown - .135], [span, eave - .135],
      [span, eave], [0, crown], [-span, eave]], -half + .113, width - .226);
    for (const s of pair) {
      box(section, wood, s * (span - .095), eave - .113, 0, .186, .153, width + .064);
      box(section, iron, s * (span - .016), eave - .113, 0, .153, .093, width + .115);
      for (let j = 1; j < 84; j++) {
        if (j === 42) continue;
        const x = width * j / 84 - half;
        g.beam(section(0, crown + .002, x), section(s * span, eave + .002, x), .046, roof);
      }
    }
    box(section, red, 0, crown + .029, 0, .296, .197, width - .235);
    for (const p of [-half + .108, 0, half - .108]) {
      const h = p === 0 ? .295 : .164;
      profile(section, brick, [[-span, eave - .216], [0, crown - .216], [span, eave - .216],
        [span, eave + h], [0, crown + h], [-span, eave + h]], p - .1, .2);
      profile(section, stone, [[-span, eave + h - .025], [0, crown + h - .025], [span, eave + h - .025],
        [span, eave + h + .076], [0, crown + h + .076], [-span, eave + h + .076]], p - .144, .288);
      for (const s of pair)
        box(section, stone, s * (span - .037), eave + h - .09, p, .185, .302, .318);
    }
    return group();
  },
};
