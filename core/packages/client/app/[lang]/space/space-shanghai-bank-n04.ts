import { block, front, length, localFace, panel, planPoint, roundedPlan, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// East Marina, the taller rounded block behind the low river wing.
// Site plan and courtyard views: https://mydesignplus.cn/Work_detail.asp?Comid=650&ID=519
// https://mydesignplus.cn/UploadFile/20209/20200907160720524.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439102
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439103
// No separate way in the local lot table. Follow huishanInletCourt's 36
// facets, 12 storeys and set-back plant screen. The night panorama taken
// from 1777 Binjiang Avenue shows pale edges sweeping round the corners,
// warm and cool clusters and a dark interruption on the right. Glazing
// depths, blinds, room and canopy lights and screen louvres are estimates.

// From the top floor down, left to right as seen across the river. Each
// letter spans the two panes either side of an existing bronze mullion.
// W warm suite, C neutral office, S lowered shade, dot original glass.
const rooms = [
  '.SWWC..SSC..WWC...S.',
  '..WWWS...CS.SSC.....',
  '.SC...CCW...WWS..C..',
  '...SSC.WWW...SC..C..',
  '...C..SWWSC..CCCSS..',
  '.SWWS....C..SS..SC..',
  'S.CC..SSWW..WC...CC.',
  '..CSWW.S..S.WWW.....',
  '..S..CCCS...SSWW..C.',
  '...WW..SC...CWWW..C.',
  '..SC..WS....SCCS...S',
  '.SWW..SCWWC.W.CCS...',
];

type Section = [y: number, projection: number, surface: Members];

// Each cassette returns through the host glass along both jambs. Slope
// the external sill and the reflected ceiling away from the vision panel.
function cassette(f: Face, l: number, r: number, cheek: Members, section: Section[]) {
  for (let k = 1; k < section.length; k++) {
    const [y, d] = section[k - 1], [top, out, face] = section[k];
    const a = f(l, y, d), b = f(r, y, d), c = f(r, top, out), e = f(l, top, out);
    face.quad(a, b, c, e);
    if (top === y) continue;
    cheek.quad(f(l, y, -.024), a, e, f(l, top, -.024));
    cheek.quad(b, f(r, y, -.024), f(r, top, -.024), c);
  }
}

export const bankN04: ShanghaiSite = {
  key: 'bankN04',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Huishan inlet office glazing', [820, 115], lots, material);
    const reveal = new Members(g, finish('Blackened bronze jambs', 0x3b4045, .44, .36, .024));
    const sill = new Members(g, finish('Smoked blue upstand', 0x405761, .33, .29, .072));
    const silver = new Members(g, finish('Anodised returns', 0xb0bcbf, .49, .32, .16));
    const blind = new Members(g, finish('Shaded lights', 0x71878c, .31, .3, .32));
    const warm = new Members(g, finish('Warm vision glass', 0xad9e86, .27, .26, 1.04));
    const cool = new Members(g, finish('White office glass', 0x93a7b1, .31, .23, .83));
    const lamp = new Members(g, finish('Ceiling reflections', 0xffe6bd, .17, .36, 1.62));
    const frost = new Members(g, finish('Frosted liner', 0xd6dbd6, .22, .38, 1.16));
    const bounce = new Members(g, finish('Reflected champagne', 0xc7b69c, .29, .37, .59));
    const cove = new Members(g, finish('Opal underlights', 0xffe7c1, .13, .41, 1.24));
    const axis = localFace(21, -29.2, .265);
    const ring = (d: number) => roundedPlan(axis, 27.3 + d, 16.48 + d, 4.48, 36);
    const body = ring(0), lobby = ring(-1.24);
    const first = 6.72, pitch = 4.32, roof = first + rooms.length * pitch;

    // Keep each projecting light inside its half bay. Where blinds drop
    // on one side the adjoining window still shows the full lit ceiling.
    rooms.forEach((row, line) => {
      const floor = roof - (line + 1) * pitch;
      for (let col = 0; col < row.length; col++) {
        const state = row[col];
        if (state === '.') continue;
        const i = (16 - col + body.length) % body.length;
        const a = body[i], b = body[(i + 1) % 36];
        const f = front(a, b), edge = length(a, b) / 2 - .126;
        for (const side of [-1, 1]) {
          const l = side < 0 ? -edge : .098, r = side < 0 ? -.098 : edge;
          const closed = state === 'S' || (line * 3 + col * 2 + side) % 7 === 0;
          const tint = state === 'C' ? cool : warm;
          const head = state === 'C' ? frost : lamp;
          const diffused = state === 'C' ? cool : bounce;
          const shade = closed ? 1.64 + (col + line) % 3 * .34 : 2.54 + (col + side + 1) % 3 * .11;
          cassette(f, l, r, reveal, [
            [floor + .36, -.024, reveal],
            [floor + .36, .296, reveal],
            [floor + .455, .296, silver],
            [floor + .58, .184, sill],
            [floor + .845, .184, sill],
            [floor + shade, .184, state === 'S' ? sill : tint],
            [floor + 2.861, .208, closed ? blind : tint],
            [floor + 3.297, .279, closed ? diffused : head],
            [floor + 3.356, .279, reveal],
            [floor + 3.356, -.024, reveal],
          ]);
        }
      }
    });

    // Glancing light falls on folded soffits under the existing silver
    // slabs. Use corresponding arc-length points on each ring so the
    // adjacent reflector sections meet around both bows without seams.
    const profiles = [ring(-.025), ring(.159), ring(.368), ring(.537), ring(.548), ring(-.025)];
    const levels = [-.919, -.902, -.681, -.373, -.312, -.312];
    for (let floor = 0; floor <= rooms.length; floor++) {
      const y = first + floor * pitch;
      function point(i: number, step: number): Vec3 {
        const [x, z] = profiles[step][i % 36];
        return [x, y + levels[step], z];
      }
      for (let bay = -3; bay < 18; bay++) {
        // Leave the existing suspended entry canopy and stays untouched.
        if (floor === 0 && bay >= 7 && bay <= 10) continue;
        const i = bay + 36;
        const bow = bay < 5 || bay > 11;
        const dim = bay === 5 || bay < 0 || bay > 15;
        const edge = dim ? silver : floor === rooms.length || bow ? cove : bounce;
        const lining = dim ? sill : bounce;
        const surfaces = [reveal, lining, edge, silver];
        for (let j = 0; j < surfaces.length; j++) {
          surfaces[j].quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j));
        }
        // The lobby glazing recedes from this edge by 1.24 m. Close
        // the back of the lowest reflector where it faces the colonnade.
        if (floor === 0)
          reveal.quad(point(i, 5), point(i, 0), point(i + 1, 0), point(i + 1, 5));
        if (bay === -3 || (floor === 0 && bay === 11)) {
          for (let j = 1; j < levels.length - 1; j++)
            reveal.triangle(point(i, 0), point(i, j + 1), point(i, j));
        }
        if (bay === 17 || (floor === 0 && bay === 6)) {
          for (let j = 1; j < levels.length - 1; j++)
            reveal.triangle(point(i + 1, 0), point(i + 1, j), point(i + 1, j + 1));
        }
      }
    }

    // High lobby transoms sit on the recessed wall behind the colonnade.
    // Keep four bays entirely open around the original door and canopy.
    for (let i = 0; i < 18; i++) {
      if (i >= 7 && i <= 10) continue;
      const a = lobby[i], b = lobby[i + 1], w = length(a, b) / 2;
      const f = front(a, b);
      for (const side of [-1, 1]) {
        cassette(f, side < 0 ? -w + .142 : .048, side < 0 ? -.048 : w - .142, reveal, [
          [3.89, -.024, reveal], [3.89, .25, reveal], [4.03, .25, silver],
          [4.16, .172, sill], [5.44, .172, i % 4 < 2 ? warm : blind],
          [5.91, .233, i % 4 < 2 ? lamp : bounce], [6.19, .233, sill],
          [6.19, -.024, reveal],
        ]);
      }
    }

    // Flush downlights occupy the six gaps between the canopy ribs.
    const [x, z] = planPoint(axis, 0, 15.23);
    const entrance = localFace(x, z, .265);
    for (let j = -3; j < 3; j++) {
      const u = (j + .5) * 1.47;
      panel(g, entrance, [.326, .085, 3.39], [u, 4.225, 2.316], reveal.material);
      panel(g, entrance, [.214, .049, 3.28], [u, 4.18, 2.316], cove.material);
    }

    // Light leaks through the end louvres of the set-back service screen.
    // Match its 24 facets and fit below the original projecting roof cap.
    const plant = roundedPlan(axis, 17.9, 7.65, 5.34, 24);
    for (let i = 0; i < 12; i++) {
      const a = plant[i], b = plant[i + 1], w = length(a, b) / 2 - .14;
      const f = front(a, b);
      const end = i === 2 || i === 3 || i === 10;
      for (let j = 0; j < 4; j++) {
        const y = roof + 1.185 + j * .492;
        cassette(f, -w, w, reveal, [
          [y, -.024, reveal], [y, .159, reveal], [y + .231, .167, end ? cove : sill],
          [y + .278, .378, end ? bounce : reveal], [y + .334, .378, silver],
          [y + .427, .162, sill], [y + .427, -.024, reveal],
        ]);
      }
    }
    for (const m of [reveal, sill, silver, blind, warm, cool, lamp, frost, bounce, cove]) m.flush();
    return group();
  },
};
