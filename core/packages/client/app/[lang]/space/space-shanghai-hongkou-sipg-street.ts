import { localFace } from './space-shanghai-block';
import { doorZ, hall, pairs, portSite, seq, type Port } from './space-shanghai-bund-port-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// 东大名路 358 号国际港务大厦。正门照片可对照白象两侧的旋转门和门上玻璃幕墙。
// https://gkzx.portshanghai.com.cn/xsgs/841.jhtml
// https://guojigangwudasha.51cbd.com/static/picture/33.jpg
// 门楣、夹具和密封件断面按 bundPort 原有门扇、转轴和驳接爪尺寸估算。
function revolvingTrim({ m, box, drum }: Port, x: number) {
  const top = hall + 2.842, radius = 1.734;
  const at = (angle: number, y: number, r: number): Vec3 =>
    [x + r * Math.cos(angle), y, doorZ + r * Math.sin(angle)];

  // Return the lip into the 28-sided head drum. A narrow seal separates
  // the polished lower bevel from the existing brushed fascia.
  const section = (i: number) => {
    const a = i * Math.PI / 14;
    return [
      at(a, top - .031, radius + .068),
      at(a, top - .027, radius + .085),
      at(a, top - .009, radius + .096),
      at(a, top + .014, radius + .096),
      at(a, top + .027, radius + .069),
    ];
  };
  for (const i of seq(28)) {
    const a = section(i), b = section(i + 1);
    for (let j = 0; j < a.length - 1; j++)
      (j === 2 ? m.dark : m.silver).quad(a[j], a[j + 1], b[j + 1], b[j]);
  }
  // The upper shoes grip only the two fixed seven-pane arcs. Leave the
  // street and lobby approaches open all the way to the stone landing.
  for (const start of [0, Math.PI]) {
    for (const i of seq(7)) {
      const edge = (j: number) => at(start - .866 + j * 1.732 / 7, top - .105, radius);
      m.silver.strut(edge(i), edge(i + 1), .079, 4, .087);
    }
  }
  // Recess the brushes below the existing bottom rails and tie each
  // upper rail to its pivot collar without extending the swept radius.
  for (const i of seq(4)) {
    const leaf = localFace(x, doorZ, .72 + i * Math.PI / 2);
    box(m.dark, [.864, hall + .024, 0], [1.556, .024, .038], leaf);
    box(m.silver, [.87, top - .116, 0], [1.581, .072, .054], leaf);
    box(m.edge, [.172, top - .17, 0], [.174, .061, .06], leaf);
    box(m.edge, [.172, hall + .111, 0], [.174, .054, .06], leaf);
  }
  for (const y of [hall + .09, top - .137])
    drum(m.silver, [x, y, doorZ], .113, .103, .104, 12);
}

function pointFixings({ m }: Port) {
  // Fill the four ends of each existing X behind the glass. The dark
  // isolator straddles the pane, with the bevel exposed to the street.
  function button(x: number, y: number) {
    const at = (i: number, r: number, out: number): Vec3 => [
      x + r * Math.cos(i * Math.PI / 3), y + r * Math.sin(i * Math.PI / 3), doorZ - out,
    ];
    for (const i of seq(6)) {
      const a = at(i, .047, .012), b = at(i + 1, .047, .012);
      const c = at(i, .034, .032), d = at(i + 1, .034, .032);
      m.dark.quad(at(i, .035, -.031), a, b, at(i + 1, .035, -.031));
      m.silver.quad(a, c, d, b);
      m.edge.triangle(c, [x, y, doorZ - .033], d);
    }
  }
  for (const i of seq(11)) {
    for (const rise of [2.29, 4.58]) {
      for (const u of pairs) for (const v of pairs)
        button((i - 5) * 1.975 + u * .132, hall + 2.987 + rise + v * .121);
    }
  }
}

export const sipgStreet: ShanghaiSite = {
  key: 'bundPortEntranceFittings', ways: [], requires: [177714724, 177714739],
  build(lots, material, font) {
    const port = portSite(lots, material, font);
    const { m, box } = port;
    m.silver.material.name = 'SIPG entrance polished trim';
    m.edge.material.name = 'SIPG entrance brushed fittings';
    m.dark.material.name = 'SIPG entrance gaskets and brushes';
    pointFixings(port);
    for (const side of pairs) {
      revolvingTrim(port, side * 6.54);
      // The pull and its glass leaf are 93 mm apart on the sliding door.
      const x = side * 1.46;
      for (const y of [hall + .902, hall + 1.518]) {
        box(m.dark, [x, y, doorZ - .09], [.064, .084, .019]);
        box(m.silver, [x, y, doorZ - .132], [.039, .044, .081]);
      }
    }
    const group = port.build();
    group.name = 'SIPG Tower | north entrance fittings';
    return group;
  },
};
