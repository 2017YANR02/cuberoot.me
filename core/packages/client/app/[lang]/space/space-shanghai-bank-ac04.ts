import { BoxGeometry } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, onFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// https://www.openstreetmap.org/way/865188847
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214318/439038
// A long grey roof against the greenway. The neighbouring red roofs are
// separate lots. Trees obscure part of this roof. The low pitch, timber
// screens and lighting are estimates. No address or tenancy is assigned.
const way = 865188847;
const signs = [-1, 1];

export const bankAC04: ShanghaiSite = {
  key: 'bankAC04', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Houtan greenway west porch', [-3371, 8600], lots, material);
    const plan = outline(way);
    const f = front(plan[3], plan[0]);
    const porch: Face = (u, y, d = 0) => f(u, y, -2.2 + d);
    const back: Face = (u, y, d = 0) => f(-u, y, -9.4 - d);
    const stone = heritageFinish(finish('bush hammered base', 0xada799, .03, .81, .064), 'granite');
    const plaster = heritageFinish(finish('lime walls', 0xd7cfc0, .03, .82, .078), 'trim');
    const ash = heritageFinish(finish('ash screens', 0xb17c51, .03, .65, .064), 'wood');
    const dark = heritageFinish(finish('dark soffits', 0x684532, .04, .71, .045), 'wood');
    const roof = finish('weathered zinc', 0x596366, .37, .56, .024);
    const steel = finish('powder coated steel', 0x263337, .31, .51, .036);
    const cool = heritageFinish(finish('shaded glass', 0x48626a, .25, .21, .041), 'window');
    const warm = heritageFinish(finish('lit glass', 0xb49872, .12, .26, .71), 'window');
    const light = finish('porch lamps', 0xffd69b, .09, .41, 1.25);
    const seams = new Members(g, steel);

    // Block datum is -0.65. The surrounding bank is at -1.002 and the
    // adjacent path is at about -0.85. Keep the deck within the survey.
    g.extrude({ points: plan }, -.474, .328, stone);
    const ridge = -5.8, crown = 4.14, pitch = .128;
    const roofY = (d: number) => crown - pitch * Math.abs(d - ridge);
    const wallHead = roofY(ridge + 3.6) - .054;
    panel(g, f, [19.1, wallHead + .186, 7.2], [0, (wallHead - .186) / 2, -5.8], plaster);
    panel(g, f, [19.23, .36, 7.34], [0, .021, -5.8], stone);
    panel(g, f, [20.18, .088, 2.2], [0, -.112, -1.16], dark);
    for (let i = 0; i < 13; i++) {
      panel(g, f, [20.1, .06, .159], [0, -.045, -.161 - i * .165], ash);
    }

    // The longer roof plane opens over the river-facing walkway. The
    // folded seam runs stop underneath a single continuous ridge flashing.
    for (const eave of [-9.84, -.06]) {
      const delta = eave - ridge, rise = roofY(eave) - crown;
      const angle = -Math.atan(rise / delta);
      const sheet = new BoxGeometry(20.4, .172, Math.hypot(delta, rise) + .024)
        .rotateX(angle).translate(0, crown + rise / 2, ridge + delta / 2);
      onFace(g, f, sheet, roof);
      for (let i = -23; i <= 23; i++) {
        const u = i * .438;
        seams.strut(f(u, crown + .102, ridge), f(u, roofY(eave) + .102, eave), .037, 4, .052);
      }
      for (const s of signs) {
        const edge = new BoxGeometry(.113, .277, Math.hypot(delta, rise) + .045)
          .rotateX(angle).translate(10.156 * s, crown + rise / 2 - .036, ridge + delta / 2);
        onFace(g, f, edge, steel);
      }
      panel(g, f, [20.39, .195, .102], [0, roofY(eave) - .031, eave], steel);
      panel(g, f, [20.36, .048, .116], [0, roofY(eave) + .097, eave], roof);
    }
    panel(g, f, [20.416, .125, .24], [0, crown + .082, ridge], steel);

    // Recess each window behind projecting jambs and a deep head.
    function bay(face: Face, u: number, w: number, base: number, lit: boolean, door = false) {
      const head = 2.976, transom = 2.418;
      const h = head - base, mid = (head + base) / 2;
      panel(g, face, [w, h, .123], [u, mid, .056], steel);
      for (const s of signs) {
        panel(g, face, [w / 2 - .086, transom - base - .117, .056],
          [u + s * w / 4, (transom + base) / 2, .131], lit ? warm : cool);
        panel(g, face, [.074, h + .09, .242], [u + s * w / 2, mid, .115], ash);
        if (door) {
          for (const y of [.795, 1.48]) {
            panel(g, face, [.032, .032, .129], [u + s * .132, y, .21], steel);
          }
          panel(g, face, [.038, .754, .04], [u + s * .132, 1.139, .269], roof);
        }
      }
      panel(g, face, [w - .126, head - transom - .11, .06], [u, (head + transom) / 2, .128], cool);
      panel(g, face, [.058, h - .03, .094], [u, mid, .135], steel);
      panel(g, face, [w + .096, .074, .263], [u, head, .127], dark);
      panel(g, face, [w - .033, .06, .11], [u, transom, .139], steel);
      panel(g, face, [w + .103, .082, .282], [u, base, .134], door ? roof : stone);
    }

    // Deep gallery with a continuous beam and paired braces. The
    // slatted panels leave the two door bays unobstructed.
    panel(g, f, [20.28, .328, 2.44], [0, 3.251, -1.491], dark);
    panel(g, f, [20.32, .286, .173], [0, 3.102, -.423], steel);
    panel(g, f, [20.31, .076, .116], [0, 3.237, -.313], ash);
    for (let i = 0; i <= 8; i++) {
      const u = (i - 4) * 2.35;
      panel(g, f, [.295, .284, .309], [u, .094, -.445], stone);
      panel(g, f, [.142, 2.825, .158], [u, 1.62, -.445], steel);
      panel(g, f, [.081, 2.648, .053], [u, 1.579, -.35], ash);
      panel(g, f, [.174, .177, 2.105], [u, 3.044, -1.36], ash);
      if ([2, 3, 5, 6].includes(i)) {
        panel(g, f, [.126, .523, .103], [u, 2.137, -.285], steel);
        panel(g, f, [.081, .389, .049], [u, 2.137, -.218], light);
        for (const y of [1.986, 2.288]) panel(g, f, [.129, .026, .104], [u, y, -.239], steel);
      }
      for (const s of signs) {
        if (Math.abs(u + s * .645) < 10.06) {
          seams.strut(f(u, 2.461, -.44), f(u + s * .645, 3.023, -.44), .087, 4, .108);
        }
      }
      if (i === 8) break;
      const centre = u + 1.175, door = i === 2 || i === 5;
      bay(porch, centre, 2.055, door ? .023 : .309, [1, 2, 3, 5, 6].includes(i), door);
      panel(g, f, [1.94, .081, .134], [centre, 3.069, -1.252], steel);
      panel(g, f, [1.75, .045, .081], [centre, 3.018, -1.252], light);
      if (i === 0 || i === 3 || i === 4 || i === 7) {
        const shift = centre + (i < 4 ? -.51 : .51);
        for (const y of [.315, 2.945]) panel(g, porch, [1.08, .082, .177], [shift, y, .273], dark);
        for (let j = -4; j <= 4; j++) {
          panel(g, porch, [.062, 2.633, .1], [shift + j * .116, 1.63, .384], ash);
        }
      }
    }

    // Gable closures sit under the metal skin, with open timber baffles
    // in front of their upper vents. Keep the southeast corner glazed.
    const infill = new Members(g, dark);
    for (const s of signs) {
      const end: Face = (u, y, d = 0) => f(s * (9.55 + d), y, ridge - s * u);
      infill.triangle(end(-3.6, wallHead - .014, .012), end(3.6, wallHead - .014, .012),
        end(0, crown - .068, .012));
      panel(g, end, [7.226, .331, .151], [0, 3.308, .061], dark);
      panel(g, end, [6.914, .245, .115], [0, 3.271, .163], steel);
      for (let j = -21; j <= 21; j++) {
        panel(g, end, [.057, .288, .1], [j * .16, 3.286, .245], ash);
      }
      for (let j = -1; j <= 1; j++) {
        bay(end, j * 2.313, 1.975, s < 0 ? 1.301 : .368, s > 0 && j < 1);
      }
      panel(g, end, [7.163, .094, .228], [0, 3.103, .108], steel);
      panel(g, end, [7.153, .071, .114], [0, 3.057, .172], light);
    }
    for (let j = 0; j < 8; j++) {
      const u = (j - 3.5) * 2.35, door = j === 1;
      bay(back, u, door ? 1.86 : 1.684, door ? .032 : 1.364, j === 2 || j === 6, door);
      if (door) panel(g, back, [2.014, .159, .437], [u, -.071, .211], stone);
      else {
        for (const s of signs) panel(g, back, [.042, .518, .13], [u + s * .821, 2.697, .225], steel);
        for (let i = 0; i < 3; i++) {
          panel(g, back, [1.902, .057, .17], [u, 2.56 + .142 * i, .321], ash);
        }
      }
    }
    panel(g, back, [19.227, .265, .224], [0, 3.433, .104], dark);
    for (const s of signs) {
      const u = s * 9.228;
      seams.chain([back(u, 3.536, .437), back(u, 3.16, .133), back(u, .118, .133),
        back(u, -.16, .345)], .115, 8);
      for (const y of [.511, 2.834]) panel(g, back, [.171, .05, .214], [u, y, .103], steel);
    }
    seams.flush();
    infill.flush();
    return group();
  },
};
