import { block, front, length, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { box, pane, reveal, shifted } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';

// 济阳一村西南院北排。三单元，东西长边向东略偏北，楼梯背北，南面为双列封阳台。
// https://www.openstreetmap.org/way/862247300
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer
// https://m.fang.com/xiaoqu/sh/1210764776.html 北侧横向梯窗、排水管和白色小山墙
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// 西营路 170 弄 19 号剖面给出同小区六层、层高 2.8 米。屋面坡度和各户封窗状态估算。
const way = 862247300, grade = .26, pitch = 2.8, floors = 6;
const top = grade + floors * pitch, edge = top + .17, peak = top + 2.37;
const signs = [-1, 1] as const;

function materials({ g, finish }: ReturnType<typeof block>) {
  return {
    sand: new Members(g, exteriorFinish(finish('Sand limewash', 0xe7d6a8, .02, .81, .027), 'dash')),
    brick: new Members(g, exteriorFinish(finish('Lower painted render', 0xae5749, .025, .81, .021), 'dash')),
    clay: new Members(g, exteriorFinish(finish('Oxide hipped roof', 0x8b392f, .035, .71, .015), 'tile')),
    white: new Members(g, finish('White painted trim', 0xe2e0d3, .21, .46, .035)),
    dark: new Members(g, finish('Shaded steel', 0x3c4241, .24, .41, .014)),
    windows: new Members(g, curtain(finish('Casements', 0x455765, .27, .25, .004), 'apartment')),
    clear: new Members(g, regentGlass(finish('Glazed galleries', 0x718696, .18, .21))),
    lit: new Members(g, finish('Blinds in lamplight', 0xffd8a5, .042, .6, .57)),
    green: plantMaterial(finish('Court plane trees', 0x5a7343, .01, .84, .013)),
  };
}
type Paint = ReturnType<typeof materials>;

function fraction(x: number, k: number) {
  const n = Math.sin(x * 47.24 + k * 8.928) * 908.721;
  return n - Math.floor(n);
}

// Give each opening a measured recess in the wall. A lit flat has a blind
// and furniture behind clear glass, both visible at oblique angles.
function opening(m: Paint, f: Face, k: number, key: number, width: number, height: number,
  sill: number, panes: number, balcony = false) {
  const left = -width / 2, right = width / 2, high = sill + height;
  const tint = fraction(key, k + 3), back = balcony && tint < .18 ? -.71 : -.133;
  const bay = width / panes;
  reveal(m.white, f, left, right, sill, high, back);
  if (fraction(key % 10 + .4, k) < .29 && tint > .18) {
    reveal(m.dark, f, left, right, sill, high, back - .73, back);
    pane(m.lit, f, left, right, sill, high, back - .73);
    pane(m.dark, f, left, right, sill, sill + .13 + tint * .14, back - .34);
    pane(m.sand, f, left, left + width * (.12 + tint * .3), sill, high, back - .18);
    pane(m.clear, f, left, right, sill, high, back);
  } else {
    const u = key * 6 + 7;
    m.windows.quad(f(right,sill,back), f(right,high,back), f(left,high,back), f(left,sill,back),
      u + panes, k, u, k + 1);
    if (tint > .58) pane(tint > .78 ? m.white : m.dark, f, right - bay, right,
      high - height * (.14 + .49 * tint), high, back + .012);
  }
  const sash = tint < .28 ? m.dark : m.white;
  for (let i = 0; i <= panes; i++) {
    const x = left + i * bay;
    pane(sash, f, x - .033, x + .033, sill, high, back + .032);
  }
  if (height > 1) pane(sash, f, left, right, high - .334, high - .284, back + .036);
  pane(m.white, f, left - .076, right + .076, sill - .074, sill, .042);
  if (balcony && back < -.5) {
    pane(m.dark, f, left, right, sill + .315, sill + .36, .044);
    for (let i = -5; i <= 5; i++) pane(m.dark, f, i * .26 - .016, i * .26 + .016, sill, sill + .32, .038);
  }
}

function room(m: Paint, f: Face, k: number, key: number, span: number,
  width: number, height: number, panes: number, projection = 0) {
  const paint = k < 2 ? m.brick : m.sand, floor = grade + k * pitch;
  const sill = floor + 2.39 - height;
  const outer = shifted(f, 0, projection);
  pane(paint, outer, -span/2, span/2, floor, sill);
  pane(paint, outer, -span/2, span/2, floor + 2.39, floor + pitch);
  for (const side of signs) {
    const x = side * span / 2, jamb = side * width / 2;
    pane(paint, outer, Math.min(x,jamb), Math.max(x,jamb), sill, floor + 2.39);
    if (projection && (side === (key % 2 ? 1 : -1) || key === 10 || key === 15)) {
      const a = side < 0 ? projection : 0, b = projection - a;
      m.sand.quad(f(x,floor,a), f(x,floor + pitch,a), f(x,floor + pitch,b), f(x,floor,b));
    }
  }
  opening(m, outer, k, key, width, height, sill, panes, projection > .8);
  if (projection > .8) {
    pane(m.white, outer, -span/2, span/2, floor + .052, floor + .16, .034);
    if (fraction(key + 7,k) > .712) {
      for (const side of signs) m.dark.strut(outer(side * 1.39,sill - .21), outer(side * 1.39,sill - .12,.77), .04);
      m.white.strut(outer(-1.49,sill - .12,.763), outer(1.49,sill - .12,.763), .046);
    }
  } else if (height > 1.2 && fraction(key + 9,k) < .118) {
    box(m.white, outer, .39, floor + .52, .197, .81, .54, .4);
    pane(m.dark, outer, .055, .515, floor + .32, floor + .72, .407);
    for (let i = 0; i < 4; i++) pane(m.white, outer, .065, .509, floor + .36 + .09*i, floor + .39 + .09*i, .42);
  }
}

function stair(m: Paint, f: Face) {
  pane(m.brick, f, -1.83, 1.83, grade, grade + pitch);
  box(m.dark, f, 0, grade + 1.186, .065, 2.015, 2.372, .16);
  for (const side of signs) {
    const x = side * .444;
    pane(m.white, f, x - .411, x + .411, grade + .059, grade + 2.21, .164);
    pane(m.lit, f, x - .346, x + .346, grade + .82, grade + 2.122, .181);
    pane(m.dark, f, x - .346, x + .346, grade + .131, grade + .73, .181);
    m.dark.strut(f(x - side * .253, grade + .94,.23), f(x - side * .253, grade + 1.34,.23), .064);
    m.dark.strut(f(side * 1.32, grade + 3.19,.01), f(side * 1.32, grade + 2.57,1.31), .054);
    m.white.chain([f(side * 1.78, -.03,.37), f(side * 1.78,.52,.14), f(side * 1.78,top - .24,.14),
      f(side * 1.78,edge,.4)], .097, 4);
  }
  box(m.sand, f, 0, grade + 2.473, .72, 3.18, .18, 1.57);
  box(m.dark, f, 0, grade + 2.604, .75, 3.25, .091, 1.586);
  for (let j = 0; j < 3; j++) box(m.white, f, 0, grade - .254 - j * .155, .34 + j * .519, 2.38, .51, .54);
}

function roof(m: Paint, south: Face, north: Face, width: number, depth: number) {
  const h = width / 2 + .34, d = depth / 2 + .36, ridge = h - 3.11;
  const f = shifted(south, 0, -depth/2);
  box(m.sand, f, 0, top - .034, 0, width + .31, .25, depth + .31);
  box(m.white, f, 0, edge - .054, 0, h * 2, .147, d * 2);
  const a = f(-h,edge,d), b = f(h,edge,d), c = f(h,edge,-d), e = f(-h,edge,-d);
  const p = f(-ridge,peak), q = f(ridge,peak);
  // Tile rows step down toward both gutters and shorten against the hips.
  for (const side of signs) {
    const course = (i: number, end: number, lift = 0) => {
      const t = i / 15;
      return f(end * side * (h + (ridge - h) * t), edge + (peak-edge) * t + lift, side * d * (1-t));
    };
    for (let i = 0; i < 15; i++) {
      const left = course(i,-1,.025), right = course(i,1,.025);
      m.clay.quad(course(i,-1), course(i,1), right, left);
      m.clay.quad(left, right, course(i+1,1), course(i+1,-1));
    }
  }
  m.clay.triangle(b,c,q);
  m.clay.triangle(e,a,p);
  m.clay.chain([a,p,q,c], .143, 6);
  m.clay.strut(e,p,.134,5);
  m.clay.strut(b,q,.134,5);
  m.dark.chain([a,b,c,e], .094, 4, true);
  for (const j of [-1,0,1]) {
    const face = shifted(north,j*width/3), y = edge + .35;
    const far = face(0,y + 1.3,.36 - (y + 1.3 - edge) * d/(peak-edge));
    const l = face(-1.23,y + .82,-.28), r = face(1.23,y + .82,-.28), tip = face(0,y + 1.48,-.28);
    box(m.white, face, 0, y + .294, -1.573, 2.23, 1.032, 2.32);
    m.white.triangle(l,r,tip);
    m.clay.quad(l,tip,far,face(-1.23,y + .82,-2.97));
    m.clay.quad(tip,r,face(1.23,y + .82,-2.97),far);
    m.white.chain([l,tip,r], .134, 5);
    pane(m.dark, face, -.79,.79, y + .041,y + .684,-.393);
    for (const side of signs) {
      for (let i = 0; i < 4; i++) {
        const x = side * .407, low = y + .086 + i * .147;
        pane(m.white,face,x - .325,x + .325,low,low + .078,-.365);
      }
    }
    const sf = shifted(south, j*width/3);
    const x = sf(-1.77,edge,.43), z = sf(1.77,edge,.43), t = sf(0,edge + .76,.43);
    const back = sf(0,edge + .76,.36 - .76*d/(peak - edge));
    m.sand.triangle(x,z,t);
    m.clay.triangle(x,t,back);
    m.clay.triangle(t,z,back);
    m.white.chain([x,t,z], .14);
  }
}

export const bankAG01: ShanghaiSite = {
  key: 'bankAG01',
  ways: [way],
  build(lots, material) {
    const site = block('Jiyang No. 1, north of south court', [-2050,9664], lots, material);
    const { g, outline, group } = site, m = materials(site), plan = outline(way);
    const [sw,nw,ne,se] = plan;
    const north = front(nw,ne), south = front(se,sw), unit = length(nw,ne)/3, w = length(se,sw)/3;
    g.extrude({ points: plan }, -.62, grade + .62, m.dark.material);
    for (const j of [-1,0,1]) {
      const n = shifted(north, j*unit), s = shifted(south, -j*w);
      const wide = (unit - 3.66)/2 - 2.19;
      stair(m,n);
      for (let k = 1; k < floors; k++) room(m,n,k,23+j,3.66,2.27,.835,3);
      for (const side of signs) {
        const key = (j+1)*2 + (side+1)/2;
        const kitchen = shifted(n, side * (unit/2 - wide/2));
        const bath = shifted(n, side * (1.83 + 2.19/2));
        const sun = shifted(s, -side * (w/2 - 1.797));
        const bed = shifted(s, -side * (w/2 - 3.594)/2);
        for (let k = 0; k < floors; k++) {
          room(m,kitchen,k,key,wide,1.673,1.396,3);
          room(m,bath,k,key + 30,2.19,.831,1.29,2);
          room(m,sun,k,key + 10,3.594,3.095,1.57,5,1.02);
          room(m,bed,k,key + 20,w/2 - 3.594,1.96,1.44,3);
        }
        // The central pairs of balconies share a continuous slab.
        if (key === 0 || key === 5 || side === 1) {
          const paired = key !== 0 && key !== 5, centre = paired ? -1.797 : 0;
          const span = paired ? 7.188 : 3.594;
          box(m.white,sun,centre,top,.454,span,.25,1.328);
          box(m.dark,sun,centre,-.12,.461,span,.764,1.116);
        }
      }
    }
    for (const [a,b] of [[sw,nw],[ne,se]]) {
      const f = front(a,b), span = length(a,b);
      for (let k = 0; k < floors; k++) room(m,f,k,a===sw ? 37 : 38,span,1.18,1.33,2);
      for (const side of signs) m.white.strut(f(side*4.97,grade,.078),f(side*4.97,top,.078),.096,6);
    }
    roof(m,south,north,w*3,length(sw,nw));
    // The north yard is heavily planted. Keep the three doors and their paths clear.
    for (const [x,z,h] of [[-6.71,6.3,8.73],[7.18,5.52,6.42]]) {
      box(m.sand,north,x,-.226,z,3.94,.658,1.47);
      box(m.dark,north,x,.09,z,3.71,.061,1.25);
      tree(g,north(x,.09,z),h,h*.29,m.dark.material,m.green);
    }
    for (const batch of Object.values(m)) if (batch instanceof Members) batch.flush();
    return group();
  },
};
