import { CylinderGeometry } from 'three';
import { block, front, length, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Shanghai General Hospital, Hongkou. The long inpatient block on the
// south side of Wujin Road is behind Building 1 and east of Building 3.
// https://www.openstreetmap.org/way/177597475
// https://docs.cn-healthcare.com/sharedoc/src_files/20210531/614c1464f3b047cda406b132d3a670da.pdf#page=50
// 1993 inpatient building and documented orthopaedic wards on 14 and 15:
// https://www.shanghai.gov.cn/cmsres/b3/b3e6a9619eb94821a25236d75ef6fa53/af9c0d0919329218a2933f0da41e9428.pdf#page=37
// https://mhos.51daifu.com/hos63/d46.shtml
// The 2017 expansion photographs also show the older building. Use the
// south aerial (720eadb8...) for the narrow dark ribbons, screened roof
// and higher east pier, and the overpass photo (1155cdad...) for the
// staggered warm grey tiles and slit windows on the west elevation.
// https://news.zhuyitai.com/17/1124/1185ad45de854aa39926b5b0f520fad9.html
// The 61.6 m in that article is for the new building across Wujin Road.
// Here the 15 visible stripes, pitch, screen and shaft heights, bay
// layout, rear windows, entrance and lighting are photographic estimates.
const way = 177597475;
const threshold = .048, lobby = 4.95, pitch = 3.51, stripes = 15;
const deck = lobby + pitch * stripes, screen = deck + 3.87, cap = screen + 3.294;

export const bankK09: ShanghaiSite = {
  key: 'bankK09',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Shanghai General Hospital inpatient 2', [-1302, -257], lots, material);
    const plan = outline(way);
    if (plan.length !== 16 || Math.abs(length(plan[1], plan[2]) - 78.19) > .12 ||
        Math.abs(length(plan[13], plan[14]) - 34.97) > .12) {
      throw Error('Review the Wujin Road ward wings and the adjoining low annex on way/177597475');
    }
    const white = new Members(g, finish('porcelain bands', 0xe1e0dc, .08, .67, .056));
    const grey = new Members(g, finish('grey soffits', 0xa3acb1, .17, .59, .039));
    const patch = new Members(g, finish('sandstone inlays', 0xc5baaa, .059, .74, .055));
    const steel = new Members(g, finish('aluminium', 0x636e72, .61, .398, .038));
    const shadow = new Members(g, finish('deep ventilation louvres', 0x253238, .39, .499, .017));
    const blue = new Members(g, curtain(finish('smoked glazing', 0x334a5b, .287, .213, .001), 'laminate'));
    const drawn = new Members(g, finish('closed blinds', 0x596e79, .257, .33, .096));
    const warm = new Members(g, finish('bedside light', 0x887560, .167, .321, 1.68));
    const cool = new Members(g, finish('nurse station light', 0x637c87, .22, .305, 1.13));
    const opal = new Members(g, finish('opal canopy glass', 0xffe1b3, .12, .345, 1.38));

    // Survey vertices run clockwise. Measure u from the left corner of
    // each elevation seen from outside. The long south wall starts at 1.
    function elevation(i: number) {
      const a = plan[i], b = plan[(i + 1) % plan.length], w = length(a, b);
      const raw = front(b, a);
      const f: Face = (u, y, d) => raw(u - w / 2, y, d);
      return { f, w };
    }
    function pane(m: Members, f: Face, l: number, r: number, lo: number, hi: number, d = 0,
      u = 0, v = 0, cells = 1) {
      m.quad(f(r, lo, d), f(r, hi, d), f(l, hi, d), f(l, lo, d), u + .056, v + .144, u + cells - .056, v + .947);
    }
    // Horizontal and vertical sections have no buried back face.
    function rail(m: Members, f: Face, l: number, r: number, lo: number, hi: number, out: number, back: number) {
      pane(m, f, l, r, lo, hi, out);
      m.quad(f(l, hi, back), f(l, hi, out), f(r, hi, out), f(r, hi, back));
      m.quad(f(l, lo, back), f(r, lo, back), f(r, lo, out), f(l, lo, out));
    }
    function pier(m: Members, f: Face, l: number, r: number, lo: number, hi: number, out: number, back: number) {
      pane(m, f, l, r, lo, hi, out);
      m.quad(f(l, lo, back), f(l, lo, out), f(l, hi, out), f(l, hi, back));
      m.quad(f(r, lo, back), f(r, hi, back), f(r, hi, out), f(r, lo, out));
    }
    // One room per bay. Vary the two halves of partially drawn curtains,
    // retaining a cool run along the circulation side on Wujin Road.
    function room(k: number, j: number, wing: number) {
      const n = (k * 67 + j * 41 + k * j * 13 + wing * 37 + j * j * 7) % 101;
      if (wing === 1 && (j === 6 || j === 12) && k % 4 !== 0) return cool;
      if (n < (wing === 1 ? 25 : 11)) return warm;
      if (n < (wing === 1 ? 38 : 36)) return cool;
      return n < 56 ? drawn : blue;
    }

    // A full window ribbon is one recess, with glazed rooms inside.
    // The sill stands proud of the porcelain fascia and casts a long
    // horizontal shadow even when individual mullions are sub-pixel.
    function ribbon(f: Face, l: number, r: number, k: number, count: number, wing: number) {
      const y = lobby + k * pitch, lo = y + 1.146, hi = y + 2.946;
      const south = wing === 1;
      const d = south ? -.389 : -.231, lip = south ? .223 : .107;
      const bay = (r - l) / count;
      pane(white, f, l, r, y, lo - .167);
      rail(white, f, l, r, lo - .167, lo, lip, d);
      rail(grey, f, l, r, hi, hi + .128, lip * .65, d);
      pane(white, f, l, r, hi + .128, y + pitch);
      for (let j = 0; j < count; j++) {
        const a = l + j * bay, b = a + bay;
        const glass = room(k, j, wing);
        const cell = 2 * (wing * 41 + j);
        const recessed = glass === warm || glass === cool;
        const inner = recessed ? d - (glass === warm ? .449 : .316) : d;
        // Terminate both reveals on their own side of the 120 mm post.
        // Adjacent lit rooms must not produce coincident party walls.
        const left = j === 0 ? a : a + .06, right = j + 1 === count ? b : b - .06;
        if (recessed) {
          // The lit back wall is inside the reveal, behind the frames.
          // The outer shade cuts off more light in the oblique river view.
          const dl = j ? d : south ? -.394 : -.242;
          const dr = j + 1 < count ? d : south ? -.506 : -.242;
          grey.quad(f(left, lo, dl), f(left, lo, inner), f(left, hi, inner), f(left, hi, dl));
          grey.quad(f(right, lo, dr), f(right, hi, dr), f(right, hi, inner), f(right, lo, inner));
          grey.quad(f(left, lo, d), f(right, lo, d), f(right, lo, inner), f(left, lo, inner));
          shadow.quad(f(left, hi, d), f(left, hi, inner), f(right, hi, inner), f(right, hi, d));
        }
        pane(glass, f, left, right, lo, hi, inner, cell, k, 2);
        if (j > 0) pier(south ? steel : grey, f, a - .06, a + .06, lo, hi, d + .171, d);
        const x = a + bay * .5;
        if (south) pier(shadow, f, x - .031, x + .031, lo, hi, d + .053, d - .014);
        else pane(shadow, f, x - .031, x + .031, lo, hi, d + .053);
        // One narrow opening light in the upper part of each ward bay.
        if (south) {
          pane(steel, f, a, b, hi - .405, hi - .353, d + .067);
          const hinge = j % 2 ? a + .256 * bay : b - .256 * bay;
          pane(steel, f, hinge - .023, hinge + .023, hi - .373, hi, d + .051);
          if (glass === warm && (k + j) % 3 === 1)
            pane(drawn, f, a + .071, x - .03, lo, hi - .405, d + .024);
        }
      }
    }

    function slot(f: Face, l: number, r: number, k: number, m: Members) {
      const y = lobby + k * pitch;
      const lo = y + 1.134, hi = y + 2.836;
      pane(white, f, l, r, y, lo);
      pane(white, f, l, r, hi, y + pitch);
      rail(grey, f, l, r, lo - .127, lo + .011, .085, -.32);
      rail(white, f, l, r, hi - .012, hi + .12, .044, -.32);
      pane(m, f, l, r, lo, hi, -.32, 31, k, 2);
      pane(steel, f, (l + r) / 2 - .049, (l + r) / 2 + .049, lo, hi, -.243);
    }

    // A vertical glazed slot replaces the small punched windows near
    // the top of the two stair shafts. The eastern shaft lifts clear
    // of the open screen that wraps the mechanical deck.
    function stair(f: Face, left: number, right: number, l: number, r: number, h: number) {
      const first = h === cap ? 14 : 13, knee = lobby + first * pitch;
      pier(white, f, left, l, lobby, h, 0, -.506);
      pier(white, f, r, right, lobby, h, 0, -.506);
      for (let k = 0; k < first; k++) slot(f, l, r, k, k % 4 === 0 ? cool : blue);
      rail(white, f, l, r, knee, knee + 1.11, .036, -.328);
      pane(blue, f, l, r, knee + 1.11, h - 1.609, -.302, 32, first, 2);
      rail(white, f, l, r, h - 1.609, h, .069, -.322);
      for (let y = knee + pitch; y < h - 1.609; y += pitch)
        rail(grey, f, l, r, y - .079, y + .087, -.1, -.322);
      pier(steel, f, (l + r) / 2 - .071, (l + r) / 2 + .071, knee + 1.1, h - 1.59, -.13, -.317);
    }

    const { f: south, w: width } = elevation(1);
    const shoulder = 65.43;
    g.extrude({ points: plan }, -.39, threshold + .39, grey.material);
    g.extrude({ points: plan }, deck - .047, .158, grey.material);
    // South elevation, between the narrow west return and the east
    // stair. Nothing cantilevers across the 1.3 m gap into way 177597470.
    pier(white, south, 0, .883, lobby, deck, 0, -.394);
    for (let k = 0; k < stripes; k++) ribbon(south, .883, shoulder, k, 18, 1);
    stair(south, shoulder, width, 69.65, 72.971, cap);
    // The west end wall has paired bands of buff mosaic. The patches
    // share actual edges instead of laying a decal over a white wall.
    const west = elevation(0);
    const westStart = 3.072, westEnd = 5.345, panelStart = 7.458;
    stair(west.f, 0, panelStart, westStart, westEnd, deck);
    for (let k = 0; k < stripes; k++) {
      const bottom = lobby + k * pitch;
      const stop = k % 2 ? 13.61 : 10.324;
      pane(patch, west.f, panelStart, stop, bottom, bottom + pitch);
      if (k % 2) {
        pier(white, west.f, stop, west.w - 1.637, bottom, bottom + pitch, 0, -.326);
        slot(west.f, west.w - 1.637, west.w - .393, k, blue);
        pier(white, west.f, west.w - .393, west.w, bottom, bottom + pitch, 0, -.326);
      } else pane(white, west.f, stop, west.w, bottom, bottom + pitch);
    }

    // The irregular Wujin Road side retains all four stepped returns.
    // Two vertical stacks interrupt the corridor glazing.
    for (let i = 2; i < plan.length; i++) {
      const { f, w } = elevation(i);
      if (i === 4 || i === 7 || i === 11) {
        const x = i === 4 ? w * .69 : w * .5, size = i === 4 ? 1.183 : 1.372;
        stair(f, 0, w, x - size, x + size, deck);
      } else if (i === 13 || i === 9 || i === 5 || i === 15) {
        const count = i === 13 ? 10 : i === 9 ? 5 : 2;
        pier(white, f, 0, .468, lobby, deck, 0, -.242);
        pier(white, f, w - .468, w, lobby, deck, 0, -.242);
        for (let k = 0; k < stripes; k++) ribbon(f, .468, w - .468, k, count, i);
      } else {
        pane(i === 10 || i === 8 ? grey : white, f, 0, w, lobby, deck);
      }
    }

    // Public entry under the west end of the long elevation, west of
    // the annex. The upper surface of the first step is 201 mm above
    // the local ground. The lobby floor continues under the door leaves.
    function lobbyRun(i: number) {
      const { f, w } = elevation(i);
      if (w < 3.2 || (i !== 1 && i !== 13 && i !== 9 && i !== 0 && i !== 4)) {
        pane(grey, f, 0, w, threshold, lobby);
        return;
      }
      const count = i === 1 ? 20 : Math.max(2, Math.round(w / 3.8));
      const step = w / count;
      const inset = -.49;
      rail(white, f, 0, w, 3.931, lobby, .106, inset);
      for (let j = 0; j < count; j++) {
        const a = j * step, b = a + step;
        const door = i === 1 && j === 2;
        if (!door) rail(grey, f, a, b, threshold, .663, 0, inset);
        const lo = door ? threshold : .663;
        pane(door ? cool : j % 3 === 1 ? drawn : blue, f, a, b, lo, 3.931, inset, 2 * j, 0, 2);
        const x = (a + b) / 2;
        pier(steel, f, x - .047, x + .047, lo, 3.931, inset + .133, inset);
        rail(steel, f, a, b, 3.024, 3.132, inset + .126, inset);
        if (door) {
          for (const sign of [-1, 1])
            panel(g, f, [.05, .725, .138], [x + sign * .184, 1.342, inset + .062], steel.material);
        }
      }
      for (let j = 0; j <= count; j++) {
        const x = j * step;
        pier(grey, f, Math.max(0, x - .181), Math.min(w, x + .181), threshold, 3.934, .045, inset);
      }
    }
    for (let i = 0; i < plan.length; i++) lobbyRun(i);
    const entry = width / 8;
    panel(g, south, [11.912, .386, 4.31], [entry, 3.964, 1.864], white.material);
    panel(g, south, [12.02, .095, 4.401], [entry, 4.159, 1.87], steel.material);
    panel(g, south, [9.661, .244, .588], [entry, -.273, .288], grey.material);
    panel(g, south, [9.245, .212, .316], [entry, -.058, .145], white.material);
    for (const sign of [-1, 1]) {
      const x = entry + sign * 5.244;
      panel(g, south, [.404, 4.238, .444], [x, 1.733, 3.364], grey.material);
      panel(g, south, [4.241, .08, .171], [entry + sign * 2.301, 3.765, 2.989], opal.material);
      panel(g, south, [4.241, .08, .171], [entry + sign * 2.301, 3.765, 1.1], opal.material);
    }

    roof();

    function roof() {
      // Open intervals below the long roof fascia differ from the
      // narrow, continuous ribbons of the occupied floors.
      for (let i = 0; i < plan.length; i++) {
        const { f, w } = elevation(i);
        const end = i === 1 ? shoulder : w;
        if (i === 1 || i === 9 || i === 13) {
          const count = i === 1 ? 6 : i === 9 ? 2 : 3;
          panel(g, f, [end, 1.324, .43], [end / 2, deck + .686, -.214], white.material);
          panel(g, f, [end, .825, .664], [end / 2, screen - .411, -.327], white.material);
          for (let j = 0; j <= count; j++) {
            const x = .487 + (end - .974) * j / count;
            panel(g, f, [.962, 1.856, .45], [x, deck + 2.145, -.219], grey.material);
          }
        } else {
          panel(g, f, [end, screen - deck, .354], [end / 2, (deck + screen) * .5, -.171], white.material);
        }
      }
      // The east overrun sits behind the upper stair slot. Carry the
      // higher cap back into the shaft at the east end of the parapet.
      const x = (width + shoulder) / 2;
      panel(g, south, [width - shoulder, cap - deck, 14.79], [x, (deck + cap) / 2, -7.873], white.material);
      panel(g, south, [width - shoulder + .321, .364, 15.55], [x, cap + .085, -7.667], grey.material);
      // Narrow western riser and a row of three plant housings.
      panel(g, south, [4.967, 5.198, 8.422], [3.264, deck + 2.633, -13.612], grey.material);
      panel(g, south, [5.497, .242, 8.827], [3.264, deck + 5.249, -13.612], white.material);
      for (const [i, u] of [12.421, 25.81, 43.711].entries()) {
        const z = i === 2 ? -9.194 : -10.814;
        const w = i === 2 ? 14.267 : 10.651;
        const h = i === 1 ? 4.201 : 3.663;
        panel(g, south, [w + .484, .401, 8.96], [u, deck + .273, z], grey.material);
        panel(g, south, [w, h, 8.346], [u, deck + h / 2 + .411, z], steel.material);
        panel(g, south, [w + .204, .239, 8.682], [u, deck + h + .485, z], white.material);
        for (const sign of [-1, 1]) {
          const mid = u + sign * w * .242;
          panel(g, south, [w * .431, h * .805, .155], [mid, deck + h / 2 + .423, z + 4.219], shadow.material);
          for (let j = 0; j < 7; j++)
            panel(g, south, [w * .446, .087, .267], [mid, deck + .929 + j * .393, z + 4.296], grey.material);
          const y = deck + h + .598;
          g.add(new CylinderGeometry(1.521, 1.689, .774, 16), grey.material, south(mid, y + .346, z));
          g.add(new CylinderGeometry(1.343, 1.389, .099, 16), shadow.material, south(mid, y + .738, z));
          for (let j = -3; j <= 3; j++) {
            const shift = j * .341;
            const radius = Math.sqrt(1.511 ** 2 - shift ** 2);
            steel.strut(south(mid - radius, y + .793, z + shift), south(mid + radius, y + .793, z + shift), .055);
          }
        }
      }
    }

    for (const batch of [white, grey, patch, steel, shadow, blue, drawn, warm, cool, opal]) batch.flush();
    return group();
  },
};
