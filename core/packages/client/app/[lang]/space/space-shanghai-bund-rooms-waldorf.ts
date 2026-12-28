import { CylinderGeometry, ExtrudeGeometry, LatheGeometry, OctahedronGeometry, Path, Shape, Vector2, type Material } from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { hallFloor } from './space-bund-shanghai-club-kit';
import { between, block, localFace, onFace, panel, type Face } from './space-shanghai-block';
import { barFront, bays } from './space-shanghai-bund-club-bar-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Hilton, 11 February 2025, "The Famous Shanghai Buck" with the open
// wooden menu box. Scale estimated from the stemware. Use the unoccupied
// centre of the marble counter, between the two existing shaker trays.
// https://stories.hilton.com/releases/waldorf-astoria-shanghai-on-the-bunds-long-bar-unveils-a-revitalized-experience
const club = 178410325;

export const waldorfRooms: ShanghaiSite = {
  key: 'waldorfRooms', ways: [], requires: [club],
  build(lots, material, font) {
    const [,,,, a, b] = lots.get('way/' + club)!.points;
    const { g, group, finish } = block('Shanghai Club Shanghai Buck service', between(a, b, .5), lots, material);
    const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const clubFace = localFace(0, 0, heading);
    const base = 5.1;
    g.group.position.y += hallFloor - base;
    const at: Face = (x, y, d = 0) => clubFace(barFront + d - 15, base + 1.135 + y, -bays[1] - x);
    const wood = finish('oiled walnut', 0x824b30, .036, .42, .39);
    const velvet = finish('plum lining', 0x432138, .015, .81, .24);
    const gilt = finish('brass and gilt', 0xe7ba72, .62, .26, .58);
    const pearl = finish('ivory and crystal', 0xe4e9e4, .19, .21, .49);
    const ruby = finish('pomegranate', 0xd42b23, .19, .19, .46);
    const mint = finish('mint', 0x58903c, .035, .59, .34);

    // The box has separate walls, recessed cards and a brass clasp.
    panel(g, at, [.232, .013, .142], [0, .005, 0], wood);
    for (const s of both) {
      panel(g, at, [.232, .103, .012], [0, .058, s * .065], wood);
      panel(g, at, [.012, .104, .12], [s * .11, .057, 0], wood);
      panel(g, at, [.007, .019, .009], [s * .005, .096, .078], gilt);
      panel(g, at, [.033, .013, .015], [s * .075, .109, -.065], gilt);
    }
    panel(g, at, [.037, .024, .006], [0, .097, .073], velvet);
    for (let i = 0; i < 7; i++) {
      const y = .104 - .003 * i, z = -.047 + .015 * i;
      panel(g, at, [.187, y, .013], [0, .008 + y / 2, z], i === 6 ? velvet : pearl);
      panel(g, at, [.043, .009, .009], [(i % 3 - 1) * .059, y + .011, z],
        [gilt, ruby, velvet][i % 3]);
    }
    const tilt = (x: number, y: number, z: number, angle: number): Face => {
      const c = Math.cos(angle), s = Math.sin(angle);
      return (u, h, d = 0) => at(x + u, y + c * h + s * d, z - s * h + c * d);
    };
    const lid = tilt(0, .109, -.065, .31);
    panel(g, lid, [.232, .142, .014], [0, .07, 0], wood);
    panel(g, lid, [.216, .126, .005], [0, .07, .009], velvet);
    panel(g, lid, [.114, .057, .004], [0, .07, .013], gilt);
    panel(g, lid, [.106, .05, .003], [0, .07, .016], pearl);

    // A leaning card with its own small relief drawing of the drink.
    const card = tilt(-.106, -.001, .089, .16);
    panel(g, card, [.134, .178, .003], [0, .089, 0], pearl);
    for (const f of [card, lid]) {
      const y = f === card ? .09 : .071;
      const w = f === card ? .061 : .049, h = f === card ? .081 : .021;
      const d = f === card ? .0018 : .0179;
      for (const s of both) {
        panel(g, f, [.0015, h * 2, .0015], [w * s, y, d], gilt);
        panel(g, f, [w * 2 - .001, .0015, .0019], [0, y + h * s, d], gilt);
      }
    }
    const stamp = (f: Face, label: string, y: number, d: number, width: number) => {
      // At card scale, nearly straight runs collapse to hairline caps.
      // Remove the intermediate samples before triangulating the lettering.
      const simplify = (points: Vector2[]) => {
        if (points[0].equals(points[points.length - 1])) points.pop();
        return points.filter((p, i) => {
          const a = points[(i + points.length - 1) % points.length];
          const b = points[(i + 1) % points.length];
          return Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) > .00019;
        });
      };
      const shapes = font.generateShapes(label, 1).map(glyph => {
        const { shape, holes } = glyph.extractPoints(1);
        const outline = new Shape(simplify(shape));
        outline.holes = holes.map(hole => new Path(simplify(hole)));
        return outline;
      });
      const type = new ExtrudeGeometry(shapes, { depth: .0013, bevelEnabled: false });
      type.center().computeBoundingBox();
      const scale = width / (type.boundingBox!.max.x - type.boundingBox!.min.x);
      type.scale(scale, scale, 1).translate(0, y, d);
      onFace(g, f, type, velvet);
    };
    stamp(lid, 'LONG BAR', .072, .0178, .073);
    stamp(card, 'LONG BAR', .153, .0018, .063);
    stamp(card, 'SHANGHAI BUCK', .021, .0018, .077);
    panel(g, card, [.006, .024, .002], [0, .046, .002], gilt);
    panel(g, card, [.034, .003, .002], [0, .034, .002], gilt);
    onFace(g, card, new CylinderGeometry(.015, .02, .061, 12).toNonIndexed()
      .scale(1, 1, .125).translate(0, .089, .001), ruby);
    for (const s of both) {
      onFace(g, card, new OctahedronGeometry(.011).scale(.52, 1, .17)
        .rotateZ(s * .71).translate(-s * .006, .126, .0019), mint);
    }

    // Short stem, tulip bowl and gilded flutes. The foil follows each
    // tapered side and penetrates the surface by a fraction of a millimetre.
    const glass: Face = (x, y, z = 0) => at(.169 + x, y, .073 + z);
    const turn = (mat: Material, path: number[][]) =>
      onFace(g, glass, new LatheGeometry(path.map(([r, h]) => new Vector2(r, h)), 32), mat);
    turn(pearl, [[.003, -.001], [.039, -.001], [.04, .002], [.035, .004], [.012, .007],
      [.006, .011], [.004, .022], [.004, .045], [.009, .052], [.019, .057]]);
    onFace(g, glass, new CylinderGeometry(.023, .006, .009, 24).translate(0, .053, 0), pearl);
    turn(ruby, [[.009, .051], [.027, .058], [.038, .066], [.043, .079],
      [.043, .101], [.035, .174], [.034, .182], [.031, .184]]);
    onFace(g, glass, new CylinderGeometry(.032, .033, .006, 32).translate(0, .1815, 0), ruby);
    turn(gilt, [[.036, .163], [.0368, .1635], [.0363, .168], [.035, .1685]]);
    turn(pearl, [[.033, .181], [.0348, .181], [.0347, .186], [.032, .186], [.032, .183]]);
    const fluting = (a: number, y: number) => {
      const r = .0434 - .008 * Math.max(0, y - .101) / .073;
      return glass(r * Math.sin(a), y, r * Math.cos(a));
    };
    for (let i = 0; i < 12; i++) {
      const a = i * pi / 6;
      g.beam(fluting(a, .08), fluting(a, .101), .0016, gilt);
      g.beam(fluting(a, .1), fluting(a, .143), .0016, gilt);
      for (let j = 0; j < 6; j++) {
        const arc = (t: number) => fluting(a + t * pi / 6, .127 + .016 * Math.sin(t * pi));
        g.beam(arc(j / 6), arc((j + 1) / 6), .0016, gilt);
      }
    }
    g.beam(glass(.009, .17, -.012), glass(.018, .245, -.012), .005, pearl, .005, true);
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4;
      const leaf = new OctahedronGeometry(1).scale(.012, .027, .004)
        .rotateX(.7 + .11 * (i % 4)).rotateY(angle);
      onFace(g, glass, leaf.translate(.015 * Math.sin(angle), .193, .015 * Math.cos(angle)), mint);
    }
    for (const s of both) {
      g.beam(glass(0, .178, 0), glass(.009 * s, .207, .011), .003, mint);
      onFace(g, glass, new OctahedronGeometry(.008, 1).scale(.84, 1.23, .89)
        .translate(.009 * s, .207, .011), ruby);
    }
    return group();
  },
};
