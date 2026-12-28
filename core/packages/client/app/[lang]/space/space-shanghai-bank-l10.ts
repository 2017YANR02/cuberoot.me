import { between, block, front, length, offsetPoint, panel, planPoint, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Guohua Financial Center T2, Tongzhou Road / East Yuhang Road.
// HK314-05, March 2023 public plan: 21 floors, 100 m structure and a
// three-storey 23.99 m P2 annex against the north face. The roof screen
// reaches 108 m per Hongkou's 2023 opening notice.
// https://www.shhk.gov.cn/slh/038001/20231030/e886c593-c29d-4869-8c93-3662345e399b.html
// https://www.thepaper.cn/newsDetail_forward_29833325 (4.5 m office module)
// https://www.credaward.com/project/324937/ (AI Planetworks, built photos)
// The south elevation has 18 bays, eight more on the chamfer. The piers
// narrow towards the skyline. Cut heights, night occupancy and plant are inferred.
const way = 1330539161;
const bays = [18, 18, 8, 14, 13];
const peaks = [108, 103.1, 108, 102.9, 103.2];
const lobby = 12.35, pitch = 4.5, floors = 19;
const level = (n: number) => lobby + pitch * n;
const mix = (a: number, b: number, t: number) => a + t * (b - a);
const at = ([x,z]: Point, y: number): Vec3 => [x,y,z];

// Offset all the corners first. The reveals then stay joined even on
// the short fifth side, where two differently inclined screens meet.
function elevation(plan: Plan, i: number) {
  const count = plan.length, j = (i + 1) % count;
  const a = plan[i], b = plan[j], w = length(a,b);
  const u = offsetPoint([plan[(i + count - 1) % count],a,b],1,1);
  const v = offsetPoint([a,b,plan[(j + 1) % count]],1,1);
  const f: Face = (x, y, d = 0) => {
    const t = x / w;
    return [mix(mix(a[0],u[0],d),mix(b[0],v[0],d),t), y, mix(mix(a[1],u[1],d),mix(b[1],v[1],d),t)];
  };
  return { w, f };
}

function lite(m: Members, f: Face, a: number, b: number, lo: number, hi: number, d = 0) {
  m.quad(f(a,lo,d),f(b,lo,d),f(b,hi,d),f(a,hi,d));
}

// One tapered, three-sided pier. A slim return in red aluminium turns
// down each edge into the recessed glass. Omit returns on joined corners.
function pier(f: Face, m: Members, side: Members, span: number, x: number, lo: number, hi: number,
  bottom: number, top: number, d: number, back: number) {
  const a = Math.max(0, x - bottom / 2), b = Math.min(span, x + bottom / 2);
  const c = Math.min(span, x + top / 2), e = Math.max(0, x - top / 2);
  const A = f(a,lo,d), B = f(b,lo,d), C = f(c,hi,d), E = f(e,hi,d);
  m.quad(A,B,C,E);
  if (a > 0) side.quad(f(a,lo,back),A,E,f(e,hi,back));
  if (b < span) side.quad(B,f(b,lo,back),f(c,hi,back),C);
}

function noise(i: number, j: number) {
  const v = Math.sin(37.23 * i + 8.209 * j + 61.714) * 11402.708;
  return v - Math.floor(v);
}

export const bankL10: ShanghaiSite = {
  key: 'bankL10', ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Guohua Financial Center T2', [-465,-299], lots, material);
    const p = outline(way);
    if (p.length !== bays.length || p[0][1] >= p[1][1] || length(p[2],p[3]) > 21)
      throw new Error('Check Guohua T2 chamfer and north annex alignment');
    const ivory = new Members(g, finish('textured enamel', 0xe1d9cd, .26, .42, .217));
    const edge = new Members(g, finish('edge light', 0xfff2d9, .31, .37, 2.24));
    const brick = new Members(g, finish('terracotta returns', 0xa45d48, .3, .42, .115));
    const bronze = new Members(g, finish('bronze soffit', 0x653d32, .23, .44, .068));
    const shade = new Members(g, finish('shadow box', 0x222a30, .32, .34, .035));
    const glass = new Members(g, finish('blue curtain wall', 0x344956, .47, .18, .052));
    const sky = new Members(g, finish('reflected sky', 0x58727e, .47, .19, .071));
    const warm = new Members(g, finish('warm office', 0xf3ce96, .19, .3, 1.35));
    const cool = new Members(g, finish('cool office', 0xb7cdd6, .25, .25, .94));
    const atrium = new Members(g, finish('sky court', 0xffe1ac, .18, .26, 1.56));
    const box = (m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number) =>
      panel(g, f, [w,h,depth], [x,y,d], m.material);

    // Six bays either side of the west corner rise clear of the V columns.
    const lift = (i: number, bay: number) => i === 0 ? Math.max(0,bay - 12) * .51 :
      i === 1 ? Math.max(0,6 - bay) * .51 : 0;
    const rib = (n: number) => .221 + .695 * Math.pow(Math.max(0, 1 - n / 18), 1.62);
    const courses = [2,3,4,5,6,7,8,9,11,13,15,18];
    const cuts = [0,2,5,8,11,15,18,21];
    // Adjacent tenants share a lighting schedule within each storey.
    const occupancy = [.05,.08,.13,.086,.53,.63,.26,.11,.045,.41,.74,.55,.81,.27,.48,.38,.08,.025,0];
    for (const [i,count] of bays.entries()) {
      const { w, f } = elevation(p,i), next = (i + 1) % p.length;
      const step = w / count, cap = (x: number) => mix(peaks[i],peaks[next],x/w);
      // Three storeys of uninterrupted warm glazing wrap the south-east
      // corner, with the intermediate slab shadow lines ending at the void.
      const court = (j: number) => i === 1 && j >= 11 || i === 2 && j < 2;
      for (let n = 0; n < floors; n++) {
        const y = level(n);
        const showcase = n >= 12 && n < 15;
        for (let j = 0; j < count; j++) {
          const a = j * step, b = a + step;
          const cluster = Math.floor((j + n % 4) / 4);
          const r = noise(i * 13 + cluster, n);
          const reflection = noise(j + i * 83, Math.floor(n/5));
          const open = showcase && court(j);
          if (open) {
            const back = -1.73, top = y + pitch;
            lite(n === 12 ? warm : atrium,f,a,b,y,top,back);
            if (i === 1 && j === 11)
              brick.quad(f(a,y),f(a,y,back),f(a,top,back),f(a,top));
            if (i === 2 && j === 1)
              brick.quad(f(b,y,back),f(b,y),f(b,top),f(b,top,back));
            if (n === 12) {
              ivory.quad(f(a,y),f(b,y),f(b,y,back),f(a,y,back));
              lite(bronze,f,a,b,y,y+.38,back+.052);
              lite(sky,f,a,b,y-.022,y+1.065,-.391);
              lite(bronze,f,a,b,y+1.044,y+1.131,-.366);
              bronze.quad(f(a,y+1.131,-.366),f(b,y+1.131,-.366),f(b,y+1.131,-.452),f(a,y+1.131,-.452));
              pier(f,bronze,bronze,w,a+.118,y-.021,y+1.077,.062,.062,-.348,-.46);
            }
            if (n === 14) {
              ivory.quad(f(a,top,back),f(b,top,back),f(b,top),f(a,top));
              lite(bronze,f,a,b,top-.544,top,back+.057);
              lite(edge,f,a,b,top-.63,top-.53,back+.061);
            }
            pier(f,bronze,brick,w,a+.19,y,top,.098,.098,back+.285,back-.034);
            lite(bronze,f,a,b,y + 2.91,y + 3.012,.082);
            lite(bronze,f,a,b,y + 3.953,y + 4.043,.083);
            continue;
          }
          const occupied = r < occupancy[n] * (i === 1 || i === 2 ? 1 : .72);
          const lit = (n + 2*cluster + i) % 6 ? cool : warm;
          const m = occupied ? lit : reflection < .104 ? shade : reflection < .28 && n < 18 ? sky : glass;
          m.quad(f(a,y + (n ? 0 : lift(i,j))),f(b,y + (n ? 0 : lift(i,j + 1))),
            f(b,y + pitch),f(a,y + pitch));
          if (occupied && n > 0) {
            lite(sky,f,a,b,y+.249,y+.77,.033);
            lite(sky,f,a,b,y+3.388,y+3.718,.039);
            lite(shade,f,a,b,y+3.348,y+3.434,.062);
          }
        }
        if (!n) continue;
        const shadow = (a: number,b: number) => {
          lite(shade,f,a,b,y - .755,y + .159,.034);
          lite(sky,f,a,b,y - .781,y - .704,.052);
        };
        if ((n === 13 || n === 14) && i === 1) shadow(0,11 * step);
        else if ((n === 13 || n === 14) && i === 2) shadow(2 * step,w);
        else shadow(0,w);
      }
      // Low single-storey frames gradually give way to double and triple
      // storey frames. Sills and heads are deep enough to cast shade.
      for (const n of courses) {
        const hi = level(n) + .139, lo = level(n) - .142;
        lite(ivory,f,0,w,lo,hi,.258);
        brick.quad(f(0,hi,.258),f(w,hi,.258),f(w,hi,-.014),f(0,hi,-.014));
        bronze.quad(f(0,lo,-.014),f(w,lo,-.014),f(w,lo,.258),f(0,lo,.258));
      }
      for (let j = 0; j <= count; j++) {
        const x = j * step;
        for (let k = 1; k < cuts.length; k++) {
          const n = cuts[k-1], m = cuts[k];
          const a = level(n) + (n ? 0 : lift(i,j)), b = m === 21 ? cap(x) - .055 : level(m);
          pier(f,ivory,brick,w,x,a,b,rib(n),rib(m),.304,-.016);
        }
      }

      // The louvred crown folds along the ridge in the published roof plan.
      for (let j = 0; j < count; j++) {
        const a = j * step, b = a + step;
        const ca = cap(a), cb = cap(b);
        const y = lobby + lift(i,j), z = lobby + lift(i,j+1);
        const m = j % 3 === 1 ? glass : shade;
        m.quad(f(a,level(floors)),f(b,level(floors)),f(b,cb),f(a,ca));
        shade.quad(f(b,99.9,-.118),f(a,99.9,-.118),f(a,ca,-.118),f(b,cb,-.118));
        ivory.quad(f(a,y,.276),f(b,z,.276),f(b,z+.735,.276),f(a,y+.735,.276));
        brick.quad(f(a,y+.735,.276),f(b,z+.735,.276),f(b,z+.735,-.009),f(a,y+.735,-.009));
        bronze.quad(f(a,y,-.038),f(b,z,-.038),f(b,z,.276),f(a,y,.276));
      }
      for (let j = 1; j <= 6; j++) {
        const y = level(floors) + j * .66;
        lite(glass,f,0,w,y,y+.094,.06);
      }
      edge.quad(f(0,cap(0)-.323,.321),f(w,cap(w)-.323,.321),f(w,cap(w),.321),f(0,cap(0),.321));
      ivory.quad(f(0,cap(0)-.323,-.441),f(w,cap(w)-.323,-.441),f(w,cap(w)-.323,.321),f(0,cap(0)-.323,.321));
      ivory.quad(f(0,cap(0),.321),f(w,cap(w),.321),f(w,cap(w),-.441),f(0,cap(0),-.441));
      ivory.quad(f(w,cap(w)-.557,-.441),f(0,cap(0)-.557,-.441),f(0,cap(0),-.441),f(w,cap(w),-.441));
    }

    // Oblique spine and cross ties visible above the mechanical deck.
    const roof = scaled(p,.981);
    g.extrude({ points: scaled(p,1.005) },99.625,.375,shade.material);
    const high = (i: number) => at(roof[i],peaks[i] - .579);
    for (const i of roof.keys()) {
      g.beam(at(roof[i],99.76),high(i),.528,ivory.material);
      g.beam(high(i),high((i + 1) % roof.length),.479,ivory.material);
    }
    g.beam(high(0),high(2),.776,ivory.material);
    g.beam(high(2),high(4),.61,ivory.material);
    const tie = (i: number, j: number, t: number) =>
      at(between(roof[i],roof[j],t),mix(peaks[i],peaks[j],t) - .591);
    for (const t of [.246,.493,.742]) {
      g.beam(tie(1,0,t),tie(1,2,t),.349,ivory.material);
      g.beam(tie(3,2,t),tie(3,4,t),.342,ivory.material);
      g.beam(tie(4,0,t),tie(4,2,t),.371,ivory.material);
    }
    const south = front(p[2],p[1]);
    for (const [x,z,w,d,h] of [[-6,-15,13,8.31,3.66],[4,-24,8,12,3.95],[6,-10,9.1,6.44,2.29]]) {
      box(bronze,south,x,99.932+h/2,z,w,h,d);
      box(sky,south,x,99.98+h,z,w+.228,.17,d+.281);
      for (const side of [-1,1]) {
        box(shade,south,x+side*w*.235,100.075+h,z,w*.38,.13,d*.738);
        for (let n = -2; n <= 2; n++)
          box(glass,south,x+side*w*.235,100.164+h,z+n*d*.137,w*.378,.101,d*.074);
      }
    }

    // Cut the glass lobby back on a diagonal. A folded, ribbed canopy
    // rises from that cut and meets the six upswept bays on each side.
    const a = between(p[1],p[0],1/3), b = between(p[1],p[2],1/3);
    const under: Plan = [p[0],a,b,p[2],p[3],p[4]];
    const vestibule = scaled(under,.977);
    const mid = between(a,b,.5);
    g.extrude({ points: scaled(p,1.04) },-.424,.497,ivory.material);
    for (const [i,q] of under.entries()) {
      const r = under[(i + 1) % under.length];
      bronze.triangle([0,lobby,0],at(r,lobby),at(q,lobby));
      const { w, f } = elevation(vestibule,i);
      const count = Math.round(w / 2.08);
      for (let j = 0; j < count; j++) {
        const x = w*j/count, y = w*(j+1)/count;
        const m = i === 2 || i === 3 ? (j%6 < 4 ? cool : sky) : j%4 ? glass : sky;
        lite(m,f,x,y,.034,6.012);
        lite(i === 2 && j%4 ? warm : m,f,x,y,6.012,lobby+.051);
      }
      for (let j = 0; j <= count; j++) pier(f,ivory,shade,w,w*j/count,.032,lobby,.086,.086,.107,-.032);
      for (const y of [3.674,6.012,9.699]) lite(shade,f,0,w,y-.055,y+.055,.052);
    }
    const tip = lobby + lift(1,0);
    bronze.triangle(at(b,lobby),at(p[1],tip),at(a,lobby));
    for (let k = 1; k < 26; k++) {
      const t = k / 26, y = mix(tip,lobby,t);
      g.beam(at(between(p[1],a,t),y),at(between(p[1],b,t),y),.146,brick.material);
    }
    const foot = between(p[1],mid,.348);
    for (const q of [between(a,b,.191),between(a,b,.809)]) {
      const top = between(p[1],q,.586);
      g.beam(at(foot,-.189),at(top,mix(tip,lobby,.586)+.436),1.578,ivory.material,1.863);
    }

    // East Yuhang Road drop-off. The illuminated canopy returns into
    // the curtain wall. Its lower portal encloses three glazed entrances.
    const door = front(vestibule[3],vestibule[2]);
    const centre = -3.201;
    box(ivory,door,centre,-.138,1.807,15.483,.434,4.132);
    box(ivory,door,centre,-.19,3.971,15.785,.328,.744);
    box(ivory,door,centre,5.778,2.24,18.662,.325,4.763);
    box(brick,door,centre,5.832,4.573,18.734,.248,.186);
    for (const x of [-7,-3.5,0,3.5,7]) box(atrium,door,centre+x,5.608,2.485,2.879,.08,.21);
    box(ivory,door,centre,3.957,1.234,12.791,.24,2.831);
    for (const s of [-1,1]) {
      box(ivory,door,centre+s*6.242,1.986,1.227,.302,3.963,2.847);
      box(brick,door,centre+s*6.075,1.947,1.247,.132,3.892,2.719);
    }
    for (let k = -1; k <= 1; k++) {
      const x = centre+k*4.02;
      box(glass,door,x,1.944,.912,4.013,3.797,.193);
      box(warm,door,x,3.473,1.019,3.963,.634,.107);
      box(edge,door,x,3.132,1.031,4.035,.105,.145);
      for (const dx of [-1.951,0,1.951]) box(bronze,door,x+dx,1.622,1.052,.11,3.132,.151);
      for (const dx of [-.19,.19]) box(edge,door,x+dx,1.46,1.151,.059,.897,.313);
    }

    // P2 shares T2's north edge. Register the other three corners to
    // the plan. The free-standing P1 belongs to its own mapped parcel.
    const north = front(p[0],p[4]), half = length(p[0],p[4])/2;
    const annex: Plan = [p[0],p[4],planPoint(north,half-38.2,9.4),
      planPoint(north,half-18.1,39.2),planPoint(north,half+9.2,21.6)];
    const retail = scaled(annex,.876,planPoint(north,0,14));
    g.extrude({ points: annex },-.425,.471,ivory.material);
    g.extrude({ points: retail },.016,6.371,glass.material);
    g.extrude({ points: annex },6.114,.584,bronze.material);
    g.extrude({ points: annex },23.605,.385,ivory.material);
    for (let i = 1; i < annex.length; i++) {
      const { w, f } = elevation(annex,i);
      const store = elevation(retail,i);
      const count = Math.round(w/2.324);
      for (let k = 0; k < count; k++) {
        const x = w*k/count, y = w*(k+1)/count;
        lite(k%6 < 3 ? glass : sky,f,x,y,6.578,15.075);
        lite(k%9 < 3 ? cool : glass,f,x,y,15.075,23.689);
        const lo = store.w*k/count, hi = store.w*(k+1)/count;
        lite(k%7 < 4 ? sky : glass,store.f,lo,hi,.294,4.274,.045);
        lite(k%7 < 4 ? warm : glass,store.f,lo,hi,4.274,5.607,.042);
        pier(store.f,bronze,shade,store.w,lo,.04,6.217,.104,.104,.134,-.038);
      }
      lite(bronze,store.f,0,store.w,4.172,4.309,.114);
      lite(bronze,store.f,0,store.w,5.397,6.216,.145);
      lite(warm,store.f,0,store.w,5.472,5.583,.177);
      for (let k = 0; k <= count; k++) {
        pier(f,ivory,brick,w,w*k/count,6.117,23.905,.435,.383,.297,-.012);
        if (k%4 === 0) {
          const point = (y: number) => f((k+.5)/(count+1)*w,y,-1.436);
          g.beam(point(-.073),point(6.309),.687,ivory.material);
        }
      }
      for (const y of [6.353,15.075,23.757]) {
        lite(ivory,f,0,w,y-.228,y+.228,.336);
        brick.quad(f(0,y+.228,.336),f(w,y+.228,.336),f(w,y+.228,-.032),f(0,y+.228,-.032));
        bronze.quad(f(0,y-.228,-.032),f(w,y-.228,-.032),f(w,y-.228,.336),f(0,y-.228,.336));
      }
      for (const y of [9.9,12.69,18.15,20.9]) lite(shade,f,0,w,y-.076,y+.076,.075);
    }
    const plant = front(annex[4],annex[3]);
    for (const x of [-6.1,6.1]) {
      box(sky,plant,x,24.147,-7.97,10.763,.453,8.366);
      for (let j = -4; j <= 4; j++) box(glass,plant,x+j*1.126,24.392,-7.97,1.044,.107,7.931);
    }
    for (const m of [ivory,edge,brick,bronze,shade,glass,sky,warm,cool,atrium]) m.flush();
    return group();
  },
};
