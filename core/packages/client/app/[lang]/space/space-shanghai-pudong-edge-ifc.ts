import * as THREE from 'three';
import { block, front, length, localFace, onFace, panel, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { mountLetterFaces } from './space-shanghai-pudong-lettering-depth';
import { CityGeometry } from './space-shanghai-geometry';
import model from './space-shanghai-bos.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Bank of Shanghai Tower, glazed entrance beneath the bilingual lintel.
// https://www.smartshanghai.com/venue/18788/bank_of_shanghai_tower_dongyuan_lu
// https://www.justwork.com.cn/products/上海银行大厦/
// Three pairs of doors, hardware and head sections are estimates fitted
// to the six central lights in the existing ten-bay glazed screen.
export const ifcEdge: ShanghaiSite = {
  key: 'ifcEdge',
  ways: [],
  requires: [166602811, 166602829, 'relation/12980923'],
  build(lots, material) {
    const { g, finish, group } = block('Bank of Shanghai glazed entrance', [116.78, 1289.77], lots, material);
    const steel = finish('satin steel', 0xb3bfc5, .54, .32, .12);
    const reveal = finish('recessed channels', 0x283c4b, .39, .32, .079);
    const nickel = finish('polished pulls', 0xe1d5b9, .55, .21, .24);
    const light = finish('warm head slots', 0xffe4bc, .05, .39, .94);
    const joints = model.glass[0].map(([x, , z]): Point => [x, z]);
    const face = front(joints[8], joints[2]);
    const span = length(joints[2], joints[8]);
    const sill = 2.3, head = sill + 3.1;

    // The closed glass leaves already exist. Wrap the original posts and
    // span their heads, keeping the landing clear right up to the glass.
    panel(g, face, [span + .36, .41, .41], [0, head + .189, .193], reveal);
    panel(g, face, [span + .42, .064, .46], [0, head + .389, .226], steel);
    panel(g, face, [span + .392, .069, .174], [0, head + .006, .334], steel);
    for (let i = 2; i <= 8; i++) {
      const u = length(joints[2], joints[i]) - span / 2;
      const jamb = i % 2 === 0;
      const height = head - sill;
      panel(g, face, [jamb ? .207 : .167, height, .114], [u, sill + height / 2 + .009, .052], reveal);
      panel(g, face, [jamb ? .157 : .127, height - .02, .045], [u, sill + height / 2 + .016, .124], steel);
      if (!jamb) panel(g, face, [.021, height - .031, .012], [u, sill + height / 2 + .022, .151], reveal);
    }
    for (let i = 2; i < 8; i++) {
      const leaf = front(joints[i + 1], joints[i]);
      const pitch = length(joints[i], joints[i + 1]);
      const hand = i % 2 ? -1 : 1;
      panel(g, leaf, [pitch - .157, .258, .078], [0, sill + .144, .035], steel);
      panel(g, leaf, [pitch - .154, .095, .082], [0, head - .052, .034], nickel);
      panel(g, leaf, [pitch - .019, .26, .052], [0, head + .216, .417], steel);
      panel(g, leaf, [pitch - .107, .049, .037], [0, head + .062, .413], light);
      // Return each long pull to two through-glass bosses. Keep the
      // centre of each pair distinct from the thicker jamb covers.
      const x = hand * (pitch / 2 - .205);
      for (const h of [.66, 1.57]) {
        const y = sill + h;
        panel(g, leaf, [.097, .117, .062], [x, y, .027], steel);
        g.beam(leaf(x, y, .046), leaf(x, y, .145), .042, nickel, .042, true);
      }
      g.beam(leaf(x, sill + .496, .149), leaf(x, sill + 1.734, .149), .055, nickel, .055, true);
    }
    return group();
  },
};

// Bank of Shanghai. The Central Green photograph shows fourteen bright
// sill edges in each horn, and a short, deep comb on the bowed parapet.
// https://www.fujitec.com/uploads/fujitec-pdf/fujitec_pdf_448_Shanghai_Bank_Tower.pdf#page=1
// The existing-conditions inset on p.12 looks from the Grand Halls at
// the NW face and SW return. The three proposed colour schemes are omitted.
// https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_srhwgl/2025/93/339801/c20ae04156ce4ccaaec78ca106af090e.pdf#page=12
export const bosFacadeDetail: ShanghaiSite = {
  key: 'bosFacadeDetail',
  ways: [],
  requires: ifcEdge.requires,
  build(lots, material, font) {
    const { g, finish, group } = block('Bank of Shanghai twin crown', [116.78, 1289.77], lots, material);
    const dark = new Members(g, finish('bronze returns', 0x445462, .44, .4, .074));
    const edge = new Members(g, finish('silver sunscreen', 0xc6cecf, .48, .36, .145));
    const enamel = finish('indigo enamel', 0x164c93, .26, .33, .76);
    const white = finish('porcelain faces', 0xd9eeff, .29, .29, 1.19);
    const elevation = (i: number) => {
      const [a, b] = model.faces[i].edge as Plan;
      return front(b, a);
    };
    const bow = (u: number) => -3.041 + 3.14 * (u / 13.329) ** 2;
    const tangent = (at: Face, centre: number): Face => {
      const slope = 6.28 * centre / 13.329 ** 2, scale = 1 / Math.hypot(1, slope);
      return (u, y, d = 0) => at(centre + (u - slope * d) * scale, y, bow(centre) + (d + u * slope) * scale);
    };

    for (const i of [0, 1]) {
      const face = elevation(i);
      for (const side of [-1, 1]) {
        const u = side * 18.086;
        for (let j = 0; j < 14; j++) {
          const h = 195.55 + j * 1.45;
          // Both ends enter the limestone jambs. The shaded vent and
          // central upright from the original tower stay visible.
          for (const half of [-1, 1]) {
            const section = (x: number) => [
              face(x, h - .018, .589), face(x, h - .164, 1.073),
              face(x, h - .032, 1.073), face(x, h + .094, .589),
            ];
            const a = section(u + half * 1.654 - 1.035), b = section(u + half * 1.654 + 1.035);
            dark.quad(a[0], b[0], b[1], a[1]);
            edge.quad(a[1], b[1], b[2], a[2]);
            edge.quad(a[2], b[2], b[3], a[3]);
          }
        }
      }
      // The central 17 steel posts project above the existing roof strip.
      // Return the fins into the posts without crossing the strip itself.
      for (let j = -8; j <= 8; j++) {
        const at = tangent(face, j * 1.481);
        const profile = (h: number) => [
          at(-.076, h, .053), at(-.286, h, .578), at(.286, h, .578), at(.076, h, .053),
        ];
        const a = profile(211.32), b = profile(217.265);
        dark.quad(a[0], a[1], b[1], b[0]);
        edge.quad(a[1], a[2], b[2], b[1]);
        dark.quad(a[2], a[3], b[3], b[2]);
        dark.quad(a[3], a[2], a[1], a[0]);
        edge.quad(b[0], b[1], b[2], b[3]);
      }
    }

    // Proportions of the blue square, peak and river are estimates from
    // https://static.cninfo.com.cn/finalpage/2025-05-01/1223446036.PDF#page=1
    function seal(sign: CityGeometry, face: Face, y: number, depth: number) {
      const plate = new THREE.Shape();
      plate.moveTo(-.45, -.5).lineTo(.45, -.5).quadraticCurveTo(.5, -.5, .5, -.45);
      plate.lineTo(.5, .45).quadraticCurveTo(.5, .5, .45, .5);
      plate.lineTo(-.45, .5).quadraticCurveTo(-.5, .5, -.5, .45);
      plate.lineTo(-.5, -.45).quadraticCurveTo(-.5, -.5, -.45, -.5);
      const peak = new THREE.Shape();
      peak.moveTo(-.38, .008).quadraticCurveTo(0, .103, .364, .008).lineTo(0, .391).closePath();
      const river = new THREE.Shape();
      river.moveTo(.37, -.002).lineTo(0, -.377).lineTo(-.169, -.202);
      river.bezierCurveTo(.181, -.106, -.477, .011, .37, -.002);
      const piece = (shapes: THREE.Shape[], start: number, thickness: number, ink: THREE.Material) => {
        const geo = new THREE.ExtrudeGeometry(shapes, { depth: thickness, bevelEnabled: false, curveSegments: 6 });
        onFace(sign, face, geo.scale(5.46, 5.46, 1).translate(0, y, start), ink);
      };
      piece([plate], depth, .34, enamel);
      piece([peak, river], depth + .306, .177, white);
    }

    // Back the two rows on a curved metal tray. Its chords match the
    // existing mullions. Keep the Central Green elevation free of lettering.
    const back = elevation(1);
    const arc: Face = (u, y, d = 0) => back(u, y, bow(u) + d);
    const section = (u: number): Vec3[] => [
      arc(u, 214.64, .82), arc(u, 214.64, 1.103), arc(u, 219.80, 1.103), arc(u, 219.80, .82),
    ];
    for (let j = -3; j <= 7; j++) {
      const a = section(j * 1.481 - .36), b = section((j + 1) * 1.481 - .36);
      for (let k = 0; k < 4; k++) dark.quad(a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]);
      if (j === -3) dark.quad(a[0], a[1], a[2], a[3]);
      if (j === 7) dark.quad(b[3], b[2], b[1], b[0]);
    }
    for (let j = -7; j <= 7; j += 2) {
      const u = j * 1.481;
      for (const h of [215.17, 219.26]) dark.strut(arc(u, h, .067), arc(u, h, .952), .186);
    }
    dark.flush();
    edge.flush();
    const sign = new CityGeometry(), letters = { weight: 0, depth: .224, spacing: .048, curveSegments: 1 };
    wordmark(sign, arc, font, '上海银行', [3.34, 218.08, 1.056], 15.54, 2.91, white, letters);
    wordmark(sign, arc, font, 'Bank of Shanghai', [3.34, 215.63, 1.056], 15.35, 1.25, white, letters);
    seal(sign, tangent(back, -8.36), 217.22, .867);
    mountLetterFaces(g, sign, back, dark.material, enamel);

    // The square nearest the far end of the SW horn has no text beside it.
    const heading = -39.59 * Math.PI / 180;
    const [x, , z] = localFace(0, 0, heading)(-23.252, 0, 13.86);
    const side = localFace(x, z, heading + Math.PI / 2), square = new CityGeometry();
    seal(square, side, 225.61, 0);
    mountLetterFaces(g, square, side, dark.material, enamel);
    return group();
  },
};
