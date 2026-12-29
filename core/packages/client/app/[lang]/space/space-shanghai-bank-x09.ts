import type { Mesh } from 'three';
import { between, block, length, localFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Binjiang I, west end of the south row at Lane 245, Yaoyuan Road.
// https://www.openstreetmap.org/way/862247006
// https://www.shanghai.gov.cn/gwk/search/content/37a7720948944fd0a14568dffd1a80c0
// The construction report gives 27 to 31 floors across the two parcels,
// including an open social lobby. This slab's count and pitch are estimates.
// https://www.shcngz.com/pages/news_detail.aspx?newsid=357
// Zhoudao's entrance photograph shows the paired inset balconies flanked
// by short windows and long bronze spandrels. Jiemian shows the end walls.
// https://static.zhoudaosh.com/files/himages/2021/20211219/d378855a91cf7f549b389dcbf253689b.jpg
// https://n.sinaimg.cn/sinakd20211216s/199/w1080h719/20211216/2bc8-68f559cdf0e38040e210c6154227592b.jpg
// A stair landing between paired window stacks is visible across the road.
// https://m.cnhubei.com/content/2021-12/02/content_14293036.html
// The distant roof screens and the dark central run in the orthophoto:
// https://imagepphcloud.thepaper.cn/pph/image/225/203/116.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214321/439048
const way = 862247006;
const grade = .195, first = grade + 3.99, pitch = 2.97;
const floors = 29, roof = first + pitch * (floors - 1), attic = roof - pitch * 4;
const signs = [-1, 1];

function yaohua(lots: Lot, material: MaterialFactory) {
  const [sw, nw, ne, se] = lots.get('way/' + way)!.points;
  const yaw = Math.atan2(sw[1] - se[1], se[0] - sw[0]);
  const { g, finish, group } = block('Yaohua Binjiang I southwest', between(sw, ne, .5), lots, material);
  const x = length(sw, se) / 2, z = length(sw, nw) / 2;
  const south = localFace(0, z, 0), north = localFace(0, -z, Math.PI);
  const west = localFace(-x, 0, Math.PI/2), east = localFace(x, 0, -Math.PI/2);
  const m = {
    stone: new Members(g, exteriorFinish(finish('Cream ashlar', 0xdbcbb0, .058, .695, .094), 'cladding')),
    sill: new Members(g, finish('Cut limestone', 0xb9a78f, .102, .647, .076)),
    bronze: new Members(g, finish('Metal spandrels', 0x534b46, .39, .417, .049)),
    grille: new Members(g, exteriorFinish(finish('AC screens', 0x70695d, .351, .49, .043), 'louvre')),
    dark: new Members(g, finish('Window reveals', 0x2c2b2c, .208, .52, .024)),
    glazing: new Members(g, curtain(finish('Apartment panes', 0x536575, .369, .216, .004), 'apartment')),
    clear: new Members(g, architecturalGlass(finish('Clear panes', 0x809aa7, .282, .17, .003))),
    lamp: new Members(g, finish('Warm curtains', 0xf4c58f, .051, .53, .76)),
    pearl: new Members(g, finish('Cool shades', 0xb9c5cb, .06, .49, .532)),
  };
  const box = (b: Members, at: Vec3, dims: Vec3) => g.box(dims, at, b.material);
  function complete() {
    for (const b of Object.values(m)) b.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  }
  return { m, x, z, south, north, west, east, box, complete };
}
type Building = ReturnType<typeof yaohua>;
type Palette = Building['m'];

// Recesses share a continuous pair of side walls. The courses crossing
// them only need an exposed fascia, sill and soffit.
function course(part: Members, f: Face, l: number, r: number, low: number, high: number, d: number, back = -1.49) {
  sheet(part, f, low, high, l, r, d);
  part.quad(f(l,high,back), f(l,high,d), f(r,high,d), f(r,high,back));
  part.quad(f(l,low,d), f(l,low,back), f(r,low,back), f(r,low,d));
}
function pier(part: Members, f: Face, l: number, r: number, low: number, high: number, d: number) {
  course(part, f, l, r, low, high, d);
  part.quad(f(l,low,d), f(l,high,d), f(l,high,-1.49), f(l,low,-1.49));
  part.quad(f(r,low,-1.49), f(r,high,-1.49), f(r,high,d), f(r,low,d));
}

// Separate the glazing from the lit back wall. The asymmetric curtains
// and low dark furniture vary by apartment, independently of the shader.
function room(m: Palette, f: Face, l: number, r: number, b: number, t: number, d: number,
  row: number, column: number, panes = 2) {
  const seed = (Math.imul(2731 + row*61, column*197 + 97) ^ Math.imul(577*column, row + 391)) >>> 0;
  const endWindow = column >= 27 && column <= 33;
  const lit = row === 0 ? [58,61,62,63,73,79].includes(column) : seed%41 < (endWindow ? 9 : 7);
  if (lit) {
    const fold = (r-l) * (.13 + .055*(seed%7)), left = seed%2 === 1;
    sheet(seed%5 < 3 ? m.lamp : m.pearl, f, b, t, l, r, d-.257);
    sheet(m.sill, f, b, t, left ? l : r-fold, left ? l+fold : r, d-.111);
    sheet(m.dark, f, b, b+.236, l, r, d-.073);
    if (seed%3 === 1) sheet(m.bronze, f, t-.415, t, l, r, d-.096);
    sheet(m.clear, f, b, t, l, r, d);
  } else {
    const u = column*4 + 119;
    sheet(m.glazing, f, b, t, l, r, d, u, row+57, u+panes, row+58);
  }
  for (let i=1; i<panes; i++) {
    const u = l+(r-l)*i/panes;
    sheet(m.dark, f, b, t, u-.036, u+.036, d+.027);
  }
}

function courtyard({ m, south: f, x }: Building) {
  // Half the elevation from the vent stack to the return. Narrow bathroom
  // windows and twin loggias occupy one stone frame. The outer pair of
  // living-room stacks has taller, dark two-storey surrounds.
  pier(m.grille, f, -.586, .586, first, roof, -.214);
  for (let i=1; i<floors; i++) {
    const y = first+(i-1)*pitch;
    course(m.stone, f, -.586, .586, y-.327, y+.567, .016, -.29);
    for (const h of [1.242,1.967]) sheet(m.sill, f, y+h, y+h+.055, -.584, .584, -.126);
  }
  for (const side of signs) {
    const span = (a: number, b: number): [number, number] => side > 0 ? [a,b] : [-b,-a];
    for (const [l,r] of [[.586,.78],[2.967,4.145],[5.75,6.248],[7.47,8.058],
      [10.421,11.122],[13.485,14.073],[15.295,15.793],[17.145,17.58],[x-.701,x]]) {
      pier(m.stone, f, ...span(l,r), first-.248, roof+1.116, .029);
    }
    for (let i=1; i<floors; i++) {
      const y = first + (i-1)*pitch, top = y + pitch - .326;
      const key = side > 0 ? 13 : 1;
      const frame = i <= 4 || i >= floors-4 || i%2 === 1;
      const etched = frame ? m.stone : m.bronze;
      course(m.stone, f, ...span(.776,15.291), y-.326, y+.566, .012);
      course(etched, f, ...span(15.787,x-.699), y-.326, y+.574, frame ? .009 : -.111);
      room(m, f, ...span(.78,2.967), y+.565, top, -.256, i, key);
      sheet(m.bronze, f, y+.551, y+.637, ...span(.781,2.963), -.042);
      sheet(m.sill, f, y+1.121, y+1.186, ...span(.78,2.967), -.088);
      for (const [j,l,r] of [[1,4.145,5.75],[6,15.793,17.145],[7,17.58,x-.701]]) {
        room(m, f, ...span(l,r), y+.564, top, -.263, i, key+j, r-l>1.54 ? 2 : 1);
        sheet(m.bronze, f, y+1.126, y+1.193, ...span(l,r), -.195);
        if (!frame && j===1) sheet(m.bronze, f, y-.325, y+.564, ...span(l,r), .032);
      }
      for (const [j,l,r] of [[2,6.248,7.47],[5,14.073,15.295]]) {
        room(m, f, ...span(l,r), y+1.027, top-.118, -.315, i, key+j, 1);
        sheet(m.bronze, f, y+.56, y+1.03, ...span(l,r), -.163);
        sheet(m.sill, f, top-.122, top, ...span(l,r), -.148);
      }
      for (const [j,l,r] of [[3,8.058,10.421],[4,11.122,13.485]]) {
        room(m, f, ...span(l,r), y+.568, top-.187, -1.106, i, key+j);
        sheet(m.dark, f, top-.191, top, ...span(l,r), -.987);
        for (const h of [.743,.957]) {
          sheet(m.bronze, f, y+h, y+h+.061, ...span(l,r), -.064);
        }
        if (i < 9) course(m.bronze, f, ...span(l,r), y+1.186, y+1.247, -.041, -.122);
        else sheet(m.bronze, f, y+1.186, y+1.247, ...span(l,r), -.041);
        const u = side*(l+r)/2;
        sheet(m.sill, f, y+.564, y+1.244, u-.034, u+.034, -.078);
      }
    }
  }
  course(m.stone, f, -x, x, first-.53, first-.216, .251);
  course(m.stone, f, -x, x, first+4*pitch-.389, first+4*pitch-.22, .186);
  course(m.stone, f, -x, x, attic-.511, attic-.164, .206);
  course(m.stone, f, -x, x, roof-.327, roof+1.146, .086);
}

function gables({ m, z, west, east }: Building) {
  for (const side of signs) {
    const f = side > 0 ? west : east;
    const span = (l: number, r: number): [number, number] => side > 0 ? [l,r] : [-r,-l];
    // Shallow two-storey stone ribs on the west face, separated from
    // the glazed corner stack by a narrow service window.
    for (const [l,r] of [[-z,-5.922],[3.132,3.74],[6.397,z]]) {
      pier(m.stone, f, ...span(l,r), first-.51, roof+1.075, .016);
    }
    pier(m.stone, f, ...span(-4.592,1.83), first-.51, attic-.205, .016);
    pier(m.grille, f, ...span(-5.922,-4.592), first-.386, roof+.67, -.245);
    for (let i=1; i<floors; i++) {
      const y = first+(i-1)*pitch;
      const cap = i >= floors-4, key = side > 0 ? 27 : 31;
      if (i%2 === 1 && !cap) course(m.sill, f, ...span(-4.199,1.825), y-.112, y+.067, .176, -.024);
      course(m.stone, f, ...span(-5.922,-4.592), y-.339, y+.611, -.033);
      course(m.bronze, f, ...span(1.83,z-.481), y-.295, y+.517, -.094);
      room(m, f, ...span(1.83,3.132), y+.515, y+pitch-.296, -.479, i, key, 1);
      room(m, f, ...span(3.74,6.397), y+.517, y+pitch-.296, -.417, i, key+1, 3);
      sheet(m.bronze, f, y+1.201, y+1.268, ...span(3.745,6.396), -.27);
      if (cap) {
        course(m.bronze, f, ...span(-4.594,1.83), y-.304, y+.582, -.132);
        room(m, f, ...span(-4.591,1.828), y+.582, y+pitch-.304, -.321, i, key+2, 5);
      } else {
        sheet(m.bronze, f, y+.604, y+.682, ...span(-5.922,-4.592), -.082);
      }
    }
    for (const y of [first,first+4*pitch,attic,roof]) {
      course(m.stone, f, -z, z, y-.51, y-.174, .217);
    }
    course(m.stone, f, -z, z, roof-.192, roof+1.141, .081);
  }
}

function service({ m, north: f, x }: Building) {
  const grid = [-x,-15.915,-12.71,-8.845,-5.02,-2.347,2.347,5.02,8.845,12.71,15.915,x];
  for (let j=0; j<grid.length; j++) {
    const edge = grid[j], lift = j===3 || j===8;
    const pad = lift ? .798 : .438;
    pier(m.stone, f, Math.max(-x,edge-pad), Math.min(x,edge+pad), first-.5, roof+1.08, lift ? .121 : -.042);
  }
  for (let i=1; i<floors; i++) {
    const y = first+(i-1)*pitch;
    for (const [l,r] of [[-x,-2.29],[2.29,x]]) course(m.stone, f, l, r, y-.31, y+.741, -.094);
    if (i%2 === 1) course(m.stone, f, -2.29, 2.29, y-.31, y+.741, -.094);
    else sheet(m.bronze, f, y-.31, y+.741, -2.331, 2.331, -.563);
    for (let j=0; j<grid.length-1; j++) {
      const left = grid[j]+.42, right = grid[j+1]-.42;
      if (j===4 || j===6) {
        sheet(m.grille, f, y+.74, y+pitch-.307, left, right, -.366);
      } else {
        const inset = j===5 ? -.941 : -.492;
        room(m, f, left, right, y+.74, y+pitch-.309, inset, i, 37+j, j===5 ? 3 : 2);
        if (j===5) sheet(m.bronze, f, y+1.124, y+1.244, left, right, -.459);
      }
    }
  }
  course(m.stone, f, -x, x, roof-.314, roof+1.144, .065);
}

function lobby({ m, x, z, box, south, north, east, west }: Building) {
  box(m.sill, [0,-.18,0], [2*x+.338,.75,2*z+.351]);
  box(m.dark, [0,(first+roof)/2,0], [2*x-2.83,roof-first,2*z-2.82]);
  box(m.bronze, [0,first-.255,0], [2*x-.102,.51,2*z-.095]);
  box(m.dark, [0,(grade+first)/2,0], [2*x-5.133,first-grade,2*z-4.992]);
  for (const f of [south,north]) {
    for (let j=-5; j<=5; j++) {
      const u = j*(x-.61)/5;
      if (j !== 0 || f !== north) {
        box(m.stone, f(u, (grade+first-.512)/2, -.595), [.821,first-grade-.508,1.241]);
      }
      if (j===5) break;
      if (f===north && (j===-1 || j===0)) continue;
      room(m, f, u+.125, u+(x-.61)/5-.125, grade+.12, first-.533, -1.868, 0, j+(f===south ? 61 : 76), 3);
      if (j%2===0) box(m.lamp, f(u+1.924,first-.549,-.862), [1.236,.091,.161]);
    }
  }
  for (const f of [west,east]) {
    for (const u of [-4.75,0,4.75]) {
      pier(m.stone, f, u-.489, u+.489, grade, first-.48, -.088);
    }
    for (const u of [-2.38,2.38]) {
      sheet(m.grille, f, grade+.677, first-1.17, u-1.884, u+1.884, -.697);
    }
    course(m.sill, f, -z, z, grade, grade+.676, -.165);
  }
  // Recessed illuminated entry facing the internal path.
  sheet(m.lamp, north, grade, first-.502, -3.411, 3.411, -1.426);
  for (let j=-3; j<=3; j++) {
    const u = j*1.107;
    pier(m.bronze, north, u-.048, u+.048, grade, first-.53, -.684);
    if (j<3) sheet(m.clear, north, grade+.134, first-.496, u+.05, u+1.062, -.729);
  }
  box(m.bronze, north(0, first-.769, .59), [9.054,.267,3.172]);
  for (const u of [-2.676,0,2.676]) {
    box(m.lamp, north(u, first-.918, .882), [2.317,.047,.139]);
  }
  for (const u of [-3.836,3.836]) {
    const start = north(u,1.134,.127), stop = north(u,.755,2.056);
    m.bronze.strut(north(u,.132,.127), start, .073);
    m.bronze.strut(north(u,-.237,2.056), stop, .073);
    m.bronze.strut(start, stop, .082);
  }
  for (let j=0; j<3; j++) {
    const h = .686-j*.179;
    box(m.sill, north(0, -.515+h/2, .502+j*.689), [8.49+j*.389,h,.755]);
  }
}

function top({ m, box, x, z }: Building) {
  box(m.sill, [0,roof+.088,0], [2*x-.158,.471,2*z-.18]);
  // The satellite image shows a long dark strip and a narrower service
  // area against its north side. Use an open screen around the plant.
  box(m.bronze, [0,roof+.534,.893], [2*x-1.19,.479,7.971]);
  for (const u of [-14.63,-7.316,0,7.316,14.63]) {
    box(m.grille, [u,roof+1.278,1.343], [6.497,1.043,4.733]);
    box(m.dark, [u,roof+1.854,1.343], [6.153,.163,4.51]);
    for (const v of [-.439,1.343,3.125]) {
      m.bronze.strut([u-3.09,roof+1.977,v], [u+3.09,roof+1.977,v], .117, 4, .102);
    }
  }
  for (const u of [-11.28,0,11.28]) {
    box(m.stone, [u,roof+1.587,-3.899], [6.025,2.584,4.228]);
    box(m.grille, [u,roof+1.777,-1.771], [5.245,1.721,.163]);
    box(m.sill, [u,roof+2.941,-3.899], [6.204,.217,4.412]);
  }
  for (const v of [-5.931,5.931]) {
    const end = x-1.284;
    for (let i=-12; i<=12; i++) {
      const u = end*i/12;
      m.bronze.strut([u,roof+.306,v], [u,roof+3.569,v], .101);
    }
    for (const h of [1.217,2.281,3.569]) m.bronze.strut([-end,roof+h,v], [end,roof+h,v], .133);
  }
  for (const side of signs) {
    const u = side*(x-1.284);
    for (let i=-3; i<=3; i++) {
      m.bronze.strut([u,roof+.312,i*1.481], [u,roof+3.565,i*1.481], .102);
    }
    for (const h of [1.217,2.281,3.569]) m.bronze.strut([u,roof+h,-5.931], [u,roof+h,5.931], .134);
  }
}

export const bankX09: ShanghaiSite = {
  key: 'bankX09', ways: [way],
  build(lots, material) {
    const k = yaohua(lots,material);
    lobby(k);
    courtyard(k);
    gables(k);
    service(k);
    top(k);
    return k.complete();
  },
};
