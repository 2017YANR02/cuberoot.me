import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-marina-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Huishan East Marina, OSM 656626149. Keep the illustrative berth plan
// of huishanEast. The aerial shows the basin and lock, not the slip count.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439104
// https://whlyj.sh.gov.cn/gqfc/20260616/4bdfd61033674502a239ef876f2b681c.html
// The moulded floats and their pitch are estimated from marine hardware,
// not a claim that a particular product is installed at this site.
// https://marinaquip.com/shop/pontoon-floats/
// https://jldinternational.com/en/drijvende-steigers/aluminium-mooring-fingers/
const origin: Point = [906, 205];

function floats(m: Members, at: Face, span: number, width: number, soffit: number) {
  const count = Math.round(span / 1.24), pitch = span / count;
  const a = pitch / 2 - .023, b = width / 2, bevel = .059;
  const rim: Point[] = [
    [-a+bevel,-b], [a-bevel,-b], [a,-b+bevel], [a,b-bevel],
    [a-bevel,b], [-a+bevel,b], [-a,b-bevel], [-a,-b+bevel],
  ];
  // The top seats 8 mm inside the timber. Taper the corners down to a
  // submerged draft and omit both hidden caps. Water is at local y=.15.
  for (let i = 0; i < count; i++) {
    const u = (i + .5) * pitch - span / 2;
    const upper = rim.map(([x,z]) => at(u+x, soffit+.008, z));
    const lower = rim.map(([x,z]) => at(u+x*.89, soffit-.5, z*.87));
    for (let j = 0; j < rim.length; j++) {
      const k = (j+1) % rim.length;
      m.quad(lower[j], upper[j], upper[k], lower[k]);
    }
  }
}

// Each of the three original 370 mm backing pads per finger protrudes
// only 4.5 mm. Return a D section into both ends of each pad below the
// blue lens and the lower edge of bankN05's shadow channel (y=.452).
// https://www.marinedocksystems.com/buffer.htm
function buffers(m: Members, at: Face, reach: number) {
  const profile: Point[] = [[.335,.537], [.342,.595], [.391,.622], [.44,.595], [.447,.537]];
  for (let k = 0; k < 3; k++) {
    const u = 1.22 + (reach-2)*k/2 - reach/2;
    for (const side of [-1,1]) {
      const section = (x: number) => profile.map(([y,d]) => at(u+side*x, y, side*d));
      const a = section(-.181), b = section(.181);
      for (let i = 1; i < a.length; i++) {
        m.quad(a[i-1], b[i-1], b[i], a[i]);
        if (i > 1) {
          m.triangle(a[0], a[i-1], a[i]);
          m.triangle(b[0], b[i], b[i-1]);
        }
      }
    }
  }
}

export const huishan26: ShanghaiSite = {
  key: 'huishanBerthFloats26',
  ways: [],
  requires: [1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan East Marina flotation', origin, lots, material);
    const shell = new Members(g, finish('Moulded pontoon floats', 0x273134, .026, .752, .023));
    for (const [x,z,length] of [[945,169.2,38], [988.7,169.6,41]]) {
      const u = x-origin[0], v = z-origin[1];
      // The 2.42 m spine carries through-piles at v-.29. Leave a 466 mm
      // service channel between the two banks, clear of all twelve shafts.
      floats(shell, localFace(u, v-.847, 0), length-.064, .638, .253);
      floats(shell, localFace(u, v+.55, 0), length-.064, 1.224, .253);
      for (let j = 0; j < 6; j++) {
        const reach = Math.min(12.6, 9.2+j*.92);
        const centre = u + (j-2.5)*(length-2)/5;
        const at = localFace(centre, v-1.21-reach/2, -Math.PI/2);
        floats(shell, at, reach-.064, .89, .306);
        buffers(shell, at, reach);
      }
    }
    shell.flush();
    return group();
  },
};

// Separate from the illustrative southern berths. Three inclined fingers
// and their flared roots are visible in the northeast inlet, at pixels
// (69,116), (78,144), (84,170) of the following 256 px tile.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439105
// The survey gives the ends. Stem width, hardware, sections and deck level
// are estimates. The joint plates use the same detail as bankAB05.
// https://www.shhk.gov.cn/xwzx/002008/002008045/002008045002/20251113/e4705b8d-613b-4e60-902d-bc888856bc91.html
const tips: Point[] = [[17.27,12.71], [24.8,12.91], [31.69,12.68]];
const rise = .586, inside = .494, edge = inside + 15*.154;
const bank = localFace(988.2-origin[0], 91.3-origin[1], Math.atan2(-45.4,-12.7));
// Distances along and into the water from edge 0-1 of OSM way 656626149.
const point = ([s,d]: Point, y: number) => bank(-s, y, d);
type Pier = { boards: Members; frame: Members; rubber: Members };

function surface(m: Pier, a: Point, b: Point, c: Point, d: Point, uv: (p: Point) => Point) {
  m.boards.triangle(point(a,rise), point(b,rise), point(c,rise), ...uv(a), ...uv(b), ...uv(c));
  m.boards.triangle(point(a,rise), point(c,rise), point(d,rise), ...uv(a), ...uv(c), ...uv(d));
}

function rim(m: Pier, a: Point, b: Point) {
  const strip = (batch: Members, bottom: number, top: number) =>
    batch.quad(point(a,bottom), point(b,bottom), point(b,top), point(a,top));
  strip(m.rubber, -.214, .346);
  strip(m.frame, .346, .409);
  strip(m.rubber, .409, .432);
  strip(m.frame, .432, .522);
  const width = Math.hypot(a[0]-b[0], a[1]-b[1]);
  m.boards.quad(point(b,.522), point(b,rise), point(a,rise), point(a,.522), 0,.045,width,.109);
}

// Low cast cleat with two splayed feet, a rounded throat and tapered
// horns. Approximate the 300 mm class, without identifying a supplier.
// https://www.marinedocksystems.com/cleats.htm
function cleat(m: Pier, at: Face, z: number) {
  const x = -.681;
  box(m.rubber, [.274,.027,.126], [x,rise+.01,z], at);
  box(m.frame, [.25,.027,.108], [x,rise+.034,z], at);
  box(m.frame, [.168,.047,.058], [x,rise+.124,z], at);
  const horn: Face = (u,y,d=0) => {
    const flare = Math.abs(u)-.078, taper = 1-4.15*flare;
    return at(x+u, rise+.124+.172*flare+y*taper, z+d*taper);
  };
  for (const side of [-1,1]) {
    m.frame.strut(at(x+side*.051,rise+.037,z), at(x+side*.071,rise+.113,z), .048, 8);
    box(m.frame, [.09,.044,.055], [side*.123,0,0], horn);
  }
}

function finger(m: Pier, [tip, depth]: Point) {
  const slope = .618, scale = Math.hypot(1, slope);
  const root = tip - slope*(depth-edge);
  const end = point([tip, depth], 0);
  const toe = localFace(end[0], end[2], Math.atan2(-12.7,45.4)+Math.atan(slope));
  const splay = 1.91;
  // Nine 154 mm boards. Preserve metre UVs across the flares and mitres,
  // so the board shader can filter the seams at aerial viewing distances.
  const uv = ([s,d]: Point): Point => [((s-root)*slope+d-edge)/scale, (s-root-(d-edge)*slope)/scale+.693];
  const l: Point = [root-splay,edge], r: Point = [root+splay,edge];
  // Cut the throat on the stem and the toe square to the inclined axis.
  // The open root shares its edge with the landing, without an end cap.
  let left = l, right = r;
  for (const [u,w] of [[1.782,.693], [(depth-edge)*scale-.196,.693], [(depth-edge)*scale,.507]]) {
    const station = root + slope*u/scale, reach = edge + u/scale;
    const a: Point = [station-w/scale, reach+slope*w/scale];
    const b: Point = [station+w/scale, reach-slope*w/scale];
    surface(m, left, right, b, a, uv);
    rim(m, right, b);
    rim(m, a, left);
    left = a;
    right = b;
  }
  rim(m, right, left);
  // Low double-horn cleats at the toe and a paired shoe at the hinge.
  for (const side of [-1,1]) {
    box(m.frame, [.184,.042,.478], [-root+side*.478,rise+.017,edge], bank);
    box(m.rubber, [.137,.047,.205], [-root+side*.478,rise+.056,edge], bank);
    cleat(m, toe, side*.475);
  }
  return [l,r] as const;
}

export const huishanSpurs26: ShanghaiSite = {
  key: 'huishanEastSpurs26',
  ways: [],
  requires: [1322937147],
  build(lots, material) {
    const { g, finish, group } = block('Huishan northeast landing', origin, lots, material);
    const m: Pier = {
      boards: new Members(g, heritageFinish(finish('Reddish timber', 0x85513f, .055, .708, .072), 'deck')),
      frame: new Members(g, finish('Aluminium channels', 0x97a5a7, .58, .372, .123)),
      rubber: new Members(g, finish('Dark pontoon base', 0x253133, .093, .719, .029)),
    };
    const start = 4.47, stop = 34.87;
    const a: Point = [start,inside], b: Point = [stop,inside];
    const c: Point = [stop,edge], d: Point = [start,edge];
    rim(m, b, c);
    rim(m, d, a);
    let previous = d;
    const uv = ([s,z]: Point): Point => [s,z-inside];
    const bay = (next: Point, opening: boolean) => {
      const back: Point = [previous[0],inside], far: Point = [next[0],inside];
      surface(m, back, far, next, previous, uv);
      rim(m, back, far);
      if (!opening) rim(m, next, previous);
      previous = next;
    };
    for (const tip of tips) {
      const [l,r] = finger(m, tip);
      bay(l, false);
      bay(r, true);
    }
    bay(c, false);
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
