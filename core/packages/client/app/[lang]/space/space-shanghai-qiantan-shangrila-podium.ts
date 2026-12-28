import { length, ribbon, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, closed, garden, lobby, oval, pair, pi, quad, samples, shangriLaSite, tools, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';
import { hotelMark } from './space-shanghai-qiantan-shangrila-tower';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const well = { x:153.5, z:21.6, u:10.55, v:12.2 };
const soffit=8.12;
const wellArc = (side: number, offset = 0) => samples(14, t => [
  well.x + side * (well.u + offset) * Math.cos((t - .5) * pi * .92),
  well.z + (well.v + offset) * Math.sin((t - .5) * pi * .92),
]);
const entrancePots = [5.86, 5.86 + 1.47, 5.86 + 2 * 1.47];
function contour(k: ShangriLa) {
  const raw = k.base.map(k.toSurvey);
  // The OSM podium is a union including the office footprint. The office
  // owner supplies the rising tower and its pavement through this open cut.
  const notch: Plan=[[176.35,-5.78],[176.35,48.95],[231.3,48.95],[231.3,4.73]];
  return [...raw.slice(9,14),...notch,...raw.slice(20),...raw.slice(0,9)];
}

function fins(k: ShangriLa, path: Plan, inside=false) {
  const { g, f, m } = k;
  const {strip}=tools(k);
  for (let i=1;i<path.length;i++) {
    const a=path[i-1], b=path[i], w=length(a,b), count=Math.max(1,Math.round(w/(inside?1.54:1.68)));
    const ux=(b[0]-a[0])/w, uz=(b[1]-a[1])/w;
    const curtainEdge:Plan=[a,b].map(([x,z])=>[x-.039*uz,z+.039*ux]);
    if (inside) {
      strip(m.clear,curtainEdge,soffit,16.6);
      strip(m.retail,curtainEdge,16.6,garden-.28,w/count,5,27+i*6);
    }
    else {
      // The long southern prefunction gallery admits daylight through the
      // fins. Keep the bronze base, upper spandrel and eastern service wall.
      if (w>250 && a[1]>53 && b[1]>53) {
        const aperture=137.42;
        const edge=curtainEdge[0][1];
        strip(m.retail,[curtainEdge[0],[aperture,edge]],soffit,15.8,w/count,3,15+i*6);
        const daylight:Plan=[[aperture,edge],curtainEdge[1]];
        strip(m.metal,daylight,soffit,8.79);
        strip(m.clear,daylight,8.79,14.958);
        strip(m.metal,daylight,14.958,15.8);
      } else strip(m.retail,curtainEdge,soffit,15.8,w/count,3,15+i*6);
      strip(m.retail,curtainEdge,15.8,20.03,w/count,5,15+i*6);
      strip(m.retail,curtainEdge,20.03,garden-.26,w/count,6,15+i*6);
    }
    for(let j=0;j<count;j++) {
      const d=w*(j+.5)/count;
      const x=a[0]+ux*d,z=a[1]+uz*d;
      // Stay within the notch. The west portal of the office opens onto
      // the unglazed paving below this level, directly under the connector.
      const depth=inside?.48: .56+.17*Math.sin(.119*x+.085*z);
      const clearance=inside?.29:.35;
      const twist=.325*Math.sin(.091*x+.234*z);
      const rail=(t:number,side:number) => [0,.31,.63,1].map(h=>{
        const bow=Math.sin(pi*h);
        const out=depth*t-.041+clearance*t*bow;
        const lateral=(side*(.138-.082*t)+twist*t*bow);
        return f(x+out*uz+lateral*ux,soffit+.038+h*(garden-soffit-.32),z-out*ux+lateral*uz);
      });
      const lo=rail(0,-1), hi=rail(0,1), nose=rail(1,1), heel=rail(1,-1);
      ribbon(g,heel,lo,m.shadow);
      ribbon(g,nose,heel,m.pearl);
      ribbon(g,hi,nose,m.pearl);
    }
  }
}

function hotelDoor(k: ShangriLa) {
  const {m,f}=k, {x:cx,z:cz,left,right}=lobby;
  const {box,strip,rod,drum} = tools(k,at(f,cx,0,cz));
  // The two lines of automatic doors have an open 3.4 m centre slot.
  // Fixed glass only spans the transoms and sidelights.
  const gap=1.72;
  const wall=(a:number,b:number,d:number,lo:number,hi:number)=>{
    strip(m.clear,[[a,d],[b,d]],lo,hi);
    box(m.metal,[(a+b)/2,lo+.069,d],[b-a,.122,.143]);
    box(m.metal,[(a+b)/2,hi-.066,d],[b-a,.118,.144]);
  };
  const u=(right-left)/2;
  wall(-u,u,0,3.43,soffit);
  for(const s of pair) {
    wall(s*4.3,s*u,0,0,3.425);
    for (let j=0;j<10;j++) {
      const x=s*(4.3+j*(u-4.3)/9);
      box(m.metal,[x,soffit/2,0],[.082,soffit,.177]);
      if(j>0 && j%3===0) box(m.champagne,[x,soffit/2,-.118],[.035,soffit,.072]);
    }
    box(m.metal,[s*4.3,1.697,1.34],[.089,3.394,2.68]);
    box(m.metal,[s*2.14,(soffit+3.43)/2,0],[.082,soffit-3.43,.136]);
    for (const z of [0,2.71]) {
      wall(s*gap,s*4.3,z,.045,3.34);
      for (const dx of [gap,3.98]) box(m.champagne,[s*dx,1.69,z-.049],[.085,3.32,.115]);
      box(m.champagne,[s*2.73,1.09,z+.021],[2.01,.035,.054]);
      rod(m.champagne,[s*1.94,.76,z-.15],[s*1.94,1.69,z-.15],.047,true);
      for(const h of [.83,1.62]) rod(m.champagne,[s*1.94,h,z-.15],[s*1.94,h,z],.034,true);
    }
  }
  for(const z of [0,2.71]) box(m.metal,[0,3.38,z],[8.79,.16,.28]);
  box(m.metal,[0,3.54,1.356],[8.88,.154,2.98]);
  box(m.light,[0,3.44,1.356],[6.7,.049,1.75]);
  // Bronze-lined projecting entrance. Its soffit sits beneath the wider
  // cantilever of the shared podium.
  box(m.metal,[0,4.55,-4.92],[22.4,.52,10.44]);
  box(m.champagne,[0,4.261,-4.96],[22.1,.11,10.29]);
  box(m.metal,[0,4.57,-10.115],[22.38,1.01,.21]);
  hotelMark(k,at(f,cx,4.59,cz-10.236,pi));
  for (const z of [-1.09,-6.52,-9.52]) box(m.line,[0,4.191,z],[21.64,.036,.06]);
  for(let i=-7;i<=7;i++) {
    box(m.metal,[i*1.43,4.192,-5.11],[.039,.036,9.88]);
    if (i%2===0)
      for(const z of [-2.21,-8.26]) drum(m.light,[i*1.43,4.169,z],.091,.038,.084,8);
  }
  for(const s of pair) {
    for(const z of [-8.94,-2.4]) {
      drum(m.metal,[s*10.3,2.137,z],.246,4.274,.266,12);
      drum(m.champagne,[s*10.3,.218,z],.278,.436,.296,12);
    }
    for (const offset of entrancePots) {
      const x = s * offset;
      drum(m.pavers,[x,.31,-5.56],.39,.62,.28,10);
      drum(m.champagne,[x,.611,-5.56],.401,.036,.4,10);
      drum(m.plant,[x,1.03,-5.56],.33,.84,.43,9);
      drum(m.meadow,[x,1.43,-5.56],.31,.12,.36,9);
    }
    for(let j=0;j<6;j++) {
      const x=s*(3.52+1.13*j);
      drum(m.metal,[x,.394,-8.78],.089,.792,.093,9);
      drum(m.line,[x,.716,-8.78],.093,.047,.093,9);
    }
  }
}

function court(k: ShangriLa) {
  const {m,f}=k, {x,z}=well;
  const {plate,drum,box}=tools(k);
  const edge=oval(x,z,6.28,7.37,40);
  plate(m.pavers,edge,.299,.298,[oval(x,z,5.73,6.82,40)]);
  plate(m.water,oval(x,z,5.75,6.84,40),.233,.088);
  plate(m.metal,oval(x,z,5.79,6.88,40),.146,.146);
  plate(m.champagne,oval(x,z,5.899,6.989,40),.311,.023,[oval(x,z,5.817,6.91,40)]);
  for(let j=0;j<11;j++) {
    const a=2*j*pi/11;
    drum(m.light,[x+5.71*Math.cos(a),.263,z+6.81*Math.sin(a)],.084,.036,.078,8);
  }
  for(const u of [136.65,169.4]) {
    for(const v of [1.8,41.9]) {
      drum(m.metal,[u,soffit/2,v],.742,soffit,.798,16);
      drum(m.champagne,[u,.437,v],.825,.877,.856,16);
      drum(m.light,[u,soffit-.154,v],1.16,.215,1.08,16);
    }
  }
  for(let i=0;i<7;i++) {
    for(const u of [138.25,168.75]) box(m.line,[u,soffit-.018,2.4+6.4*i],[1.14,.032,.064]);
  }
  pendant(k);
  const roof=tools(k,at(f,x,soffit,z));
  for(const s of pair) {
    const t=s*(well.u+.61);
    roof.strip(m.champagne,[[t,-5.08],[t,5.08]],-.051,0);
  }
}

function lower(k: ShangriLa) {
  const {m}=k,{plate,box,strip,drum}=tools(k);
  const west:Plan=[[.21,-20],[176.35,-20],[176.35,48.95],[231.3,48.95],[231.3,-20],
    [257.5,-20],[261,7.2],[267.02,50.7],[267.02,55.84],[.21,55.84]];
  plate(m.pavers,west,0,.21);
  // Setback storefront groups leave a through drive parallel to the
  // north face and a covered second arrival at the west office doors.
  const shops:Plan=[[lobby.right,lobby.z],[122.7,1.2],[129.5,3.1],[131.2,6.03],[131.2,43.2],
    [129.1,47.12],[126.3,48.37],[6.3,48.37],[4.02,46.75],[3.28,43.61],
    [3.28,6.27],[4.32,3.45],[6.7,1.2],[lobby.left,lobby.z]];
  const east:Plan=[[234.31,8.66],[255.84,8.66],[262,46.15],[261.32,48.1],[234.31,48.1]];
  for(const part of [shops,closed(east)]) {
    for(let i=1;i<part.length;i++) {
      const p=part[i-1], q=part[i], w=length(p,q), n=Math.max(1,Math.round(w/2.12));
      strip(m.retail,[p,q],0,soffit,w/n,0,15+i*5);
      strip(m.metal,[[p[0]+.018*(q[1]-p[1])/w,p[1]-.018*(q[0]-p[0])/w],
        [q[0]+.018*(q[1]-p[1])/w,q[1]-.018*(q[0]-p[0])/w]],0,.18);
      for(let j=0;j<n;j++) {
        const x=p[0]+(q[0]-p[0])*j/n, z=p[1]+(q[1]-p[1])*j/n;
        box(m.metal,[x,soffit/2,z],[.081,soffit,.166],0,Math.atan2(q[1]-p[1],q[0]-p[0]));
      }
    }
  }
  plate(m.road,[[.41,-16.92],[172.8,-16.92],[172.8,-6.33],[.41,-6.33]],.009,.031);
  for(const x of [8.4,20.5,32.6,70.6,82.7,94.8,106.9,119,131.1]) {
    drum(m.metal,[x,soffit/2,-3.34],.416,soffit,.468,12);
    drum(m.champagne,[x,.228,-3.34],.491,.456,.506,12);
    drum(m.light,[x,soffit-.276,-3.34],.527,.128,.527,12);
  }
  for(let i=0;i<11;i++) {
    const x=8.31+i*11.1;
    drum(m.metal,[x,soffit/2,51.86],.432,soffit,.503,12);
    box(m.line,[x,soffit-.016,50.24],[3.57,.03,.082]);
  }
  for(let i=0;i<25;i++) box(m.pavers,[3.47+6.43*i,.012,-13.19],[2.51,.015,.11]);
  // Low planted islands interrupt neither the doors nor the transverse paths.
  for(const x of [18,88,117]) {
    const bed:Plan=[...quad([x-10,-19.54],[x-11.69,-18.59],[x-10,-17.64],5),
      ...quad([x+10,-17.64],[x+11.69,-18.59],[x+10,-19.54],5)];
    plate(m.shadow,bed,.398,.397);
    plate(m.plant,bed,.75,.35);
    for (const d of [-6,0,6]) {
      drum(m.metal,[x+d,1.486,-18.61],.041,2.07,.066,8);
      drum(m.line,[x+d,2.606,-18.61],.226,.322,.214,8);
      drum(m.metal,[x+d,2.797,-18.61],.273,.056,.278,8);
    }
  }
  hotelDoor(k);
  court(k);
}

export function podium(k: ShangriLa) {
  const {m}=k,{plate,strip,guard}=tools(k);
  const plan=contour(k);
  const hole=oval(well.x,well.z,well.u,well.v,48);
  plate(m.shadow,plan,soffit+.42,.42,[hole]);
  plate(m.pavers,plan,garden,.31,[hole]);
  const officeSide=plan.slice(5,9);
  // The narrow returns close the podium behind the free-standing tower.
  // Level 3 has a real six metre opening into the office lift lobby.
  // The threshold itself belongs to the office side of the joint.
  strip(m.metal,officeSide.slice(1),soffit+.42,garden-.31);
  const wall=tools(k);
  for(const [v0,v1,lo] of [[-5.77,18.25,8.54],[18.25,24.25,14.14],[24.25,48.95,8.54]]) {
    wall.box(m.metal,[176.30,(23.92+lo)*.5,(v0+v1)*.5],[.1,23.92-lo,v1-v0]);
  }
  plate(m.shadow,plan,16.83,.27,[hole]);
  const perimeter=plan.slice(8).concat(plan.slice(0,6));
  fins(k,perimeter);
  fins(k,closed(hole.slice().reverse()),true);
  guard(closed(plan),garden,1.18,3.29);
  const ellipse=closed(oval(well.x,well.z,well.u+.36,well.v+.36,48));
  plate(m.pearl,ellipse.slice(0,-1),garden+.537,.54,[hole]);
  guard(ellipse,garden+.53,.76,2.34);
  for(const side of pair) {
    strip(m.line,wellArc(side),soffit-.036,soffit);
  }
  lower(k);
}

// The office and hotel arrivals share a circular, stepped water table.
// Individual gold leaves are attached to slender cables below an annulus.
function pendant(k: ShangriLa) {
  const { f,m,g } = k;
  const p=at(f,well.x,0,well.z);
  const {plate,rod,drum,strip}=tools(k,p);
  const round=oval(0,0,4.58,4.58,48);
  drum(m.metal,[0,.359,0],4.51,.254,4.44,48);
  strip(m.line,closed(oval(0,0,4.495,4.495,48)),.309,.374);
  plate(m.water,round,.509,.051);
  plate(m.shadow,oval(0,0,2.42,2.42,32),8.96,.103,[oval(0,0,2.283,2.283,32)]);
  const n=16;
  for (let i=0;i<n;i++) {
    const angle=i*pi*2/n, c=Math.cos(angle),s=Math.sin(angle),x=2.35*c,z=2.35*s;
    if (i%2===0) rod(m.shadow,[x,8.9,z],[well.u*c,11.23,well.v*s],.029);
    const bottom=1.47+.45*Math.sin(3*angle);
    rod(m.metal,[x,bottom-.097,z],[x,8.86,z],.024);
    for(let j=0;j<21;j++) {
      const y=bottom+j*(7.45-bottom)/20;
      const theta=angle+j*.68, r=.191+.031*Math.cos(j*1.42+angle);
      const leaf=at(p,x,y,z,theta);
      const a=[leaf(-r,.075,-.12),leaf(-.016,-.027,-.15),leaf(r,.032,-.117)];
      const b=[leaf(-r,.007,.132),leaf(.013,.032,.147),leaf(r,-.049,.118)];
      ribbon(g,a,b,m.champagne);
      // Reverse the lower skin and retain a real six millimetre separation.
      const low = (p: ReturnType<typeof leaf>): ReturnType<typeof leaf> => [p[0],p[1]-.006,p[2]];
      ribbon(g,b.map(low),a.map(low),m.champagne);
    }
  }
}

// SFAP's covered arrival and KPF's open court above the suspended leaves.
// The trim profiles, collars and planted volumes are estimates fitted to
// the existing door pockets, light strips, cables and raised water table.
// https://www.sfap.com.cn/23970.html
// https://www.kpf.com/project/qiantan-center
// https://indesignadd.com/Design/Details/204
function joinProfiles(batch: Members, a: Vec3[], b: Vec3[]) {
  for (let j = 1; j < a.length; j++) batch.quad(a[j - 1], a[j], b[j], b[j - 1]);
}

function entryReveals(door: Face, trim: Members) {
  // The two solid jambs stand outside both sets of sliding doors. The
  // folded vertical trims end before the tracks and the terrazzo inlays.
  for (const side of pair) for (let j = 0; j < 11; j++) {
    const start = .221 + j * .209;
    const rib = (y: number) => {
      const point = (z: number, projection: number) => door(side * (4.2555 - projection), y, start + z);
      const row = [point(0, 0), point(.019, .043), point(.066, .056), point(.094, 0)] as const;
      return side === 1 ? [...row] : [...row].reverse();
    };
    const low = rib(.132), high = rib(3.249);
    joinProfiles(trim, low, high);
    trim.quad(low[3], low[2], low[1], low[0]);
    trim.quad(high[0], high[1], high[2], high[3]);
  }
  // Light panel and steel head are already in place. Connect their edges.
  const rim = (x: number, z: number) => [
    door(x * 3.35, 3.4155, 1.356 + z * .875),
    door(x * 3.387, 3.397, 1.356 + z * .912),
    door(x * 3.47, 3.463, 1.356 + z * .995),
  ];
  const corners = [rim(-1, -1), rim(1, -1), rim(1, 1), rim(-1, 1)];
  corners.forEach((a, i) => joinProfiles(trim, a, corners[(i + 1) % 4]));
}

function urnFoliage(door: Face, plants: Members) {
  // Each tuft grows from one chord of the nine-sided clipped hedge.
  for (const side of pair) for (const offset of entrancePots) {
    const f = at(door, side * offset, 0, -5.56);
    const angle = (i: number) => 2 * pi * i / 9;
    const tip = f(.04 * Math.sin(offset), 1.697 + .042 * side, .02 * side);
    const crown = (i: number) => {
      const a = angle(i), t = side * offset + a * 3;
      const r = .314 + .042 * Math.sin(t);
      return [
        f(-.285 * Math.sin(a), 1.49, .285 * Math.cos(a)),
        f(-r * Math.sin(a), 1.552 + .047 * Math.cos(t), r * Math.cos(a)),
      ];
    };
    for (let i = 0; i < 9; i++) {
      const a = angle(i), b = angle(i + 1), phase = 2.4 * i + side * offset;
      const point = (t: number, y: number, d = 0) => {
        const r = .43 - .1 * (y - .61) / .84 + d;
        return f(-r * ((1 - t) * Math.sin(a) + t * Math.sin(b)), y,
          r * ((1 - t) * Math.cos(a) + t * Math.cos(b)));
      };
      const h = 1.053 + .065 * Math.sin(phase);
      const centre = point(.41, h, .077 + .029 * Math.cos(phase));
      const left = point(.04, h - .118), right = point(.951, h + .093);
      plants.quad(centre, left, point(.38, 1.342), right);
      plants.quad(centre, right, point(.68, .694), left);
      const p = crown(i), q = crown(i + 1);
      joinProfiles(plants, p, q);
      plants.triangle(p[1], tip, q[1]);
    }
  }
}

// The eight ties stop at the vertices of the 48-sided well. The glass
// behind them follows two flat chords, each offset by 39 mm in fins().
// Seat the narrow ends on the 29 mm cable caps and splay out to the panes.
function cableSeat(p: Face, a: number, trim: Members) {
  const x = well.u * Math.cos(a), z = well.v * Math.sin(a);
  const u = x - 2.35 * Math.cos(a), v = z - 2.35 * Math.sin(a);
  const span = Math.hypot(u, v), slope = (11.23 - 8.9) / span;
  const tip = (side: number, h: number) => {
    const t = .0096 * side;
    return p(x - (t * v + h * slope * u) / span, 11.23 + h, z + (t * u - h * slope * v) / span);
  };
  const foot = (side: number, h: number) => {
    const b = a + side * pi / 24;
    const dx = well.u * Math.cos(b) - x, dz = well.v * Math.sin(b) - z;
    const w = Math.hypot(dx, dz);
    // At diagonal stations the tie is oblique to both panes. Keep the
    // entire 156 by 112 mm foot behind its inclined end plane.
    return p(x + (.078 * dx + side * .039 * dz) / w, 11.23 + h, z + (.078 * dz - side * .039 * dx) / w);
  };
  const corners: Plan = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const section = corners.map(([s, t]) => [tip(s, t * .0096), foot(s, t * .056)]);
  section.forEach((q, i) => joinProfiles(trim, q, section[(i + 1) % 4]));
}

function courtTrim(f: Face, trim: Members, lamp: Members) {
  // Continue the two vertical strips round their lower edges. The lights
  // stop at the same open ends, keeping the original skylight aperture.
  for (const side of pair) {
    const edge = (out: number, drop: number) => {
      const p = wellArc(side, out).map(([x, z]) => f(x, soffit - drop, z));
      return side > 0 ? p : p.reverse();
    };
    const a = edge(0, .036), b = edge(.092, .051), c = edge(.192, 0);
    for (let i = 1; i < a.length; i++) {
      lamp.quad(a[i - 1], b[i - 1], b[i], a[i]);
      trim.quad(b[i - 1], c[i - 1], c[i], b[i]);
    }
    const top = edge(0, 0), end = a.length - 1;
    trim.quad(c[0], b[0], a[0], top[0]);
    trim.quad(top[end], a[end], b[end], c[end]);
  }

  const p = at(f, well.x, 0, well.z);
  // The pool overhangs its tapered plinth. Fold the edge back to the
  // plinth, clear of the existing recessed light and the reflective top.
  const lip = (i: number) => {
    const a = i * pi / 24;
    const atRadius = (r: number, h: number) => p(r * Math.cos(a), h, r * Math.sin(a));
    return [atRadius(4.44 + .07 * (.412 - .232) / .254, .412), atRadius(4.603, .452),
      atRadius(4.612, .49), atRadius(4.58, .509)];
  };
  for (let i = 0; i < 48; i++) joinProfiles(trim, lip(i), lip(i + 1));

  // The collars fit between the 24 mm square suspension wires
  // and the inner and outer edges of the original carrier ring.
  for (let i = 0; i < 16; i++) {
    const a = i * pi / 8;
    if (i % 2 === 0) cableSeat(p, a, trim);
    const seat = at(p, 2.35 * Math.cos(a), 0, 2.35 * Math.sin(a));
    const section = (j: number) => {
      const atRadius = (r: number, h: number) => seat(r * Math.cos(j * pi / 2), h, r * Math.sin(j * pi / 2));
      return [atRadius(.026, 8.731), atRadius(.059, 8.788), atRadius(.059, 8.857)];
    };
    for (let j = 0; j < 4; j++) joinProfiles(trim, section(j), section(j + 1));
  }
}

export const qiantanShangriLaArrivalDetails: ShanghaiSite = {
  key: 'qiantanShangriLaArrivalDetails',
  ways: [],
  requires: [1546451606, 1546451607],
  build(lots, material, font) {
    const k = shangriLaSite(lots, material, font, {
      suffix: 'Arrival and skylight', anchor: [-2080, 11142], glazing: lobby.z,
    });
    const trim = new Members(k.g, k.m.champagne), plants = new Members(k.g, k.m.plant);
    const lamp = new Members(k.g, k.m.line);
    const door = at(k.f, lobby.x, 0, lobby.z);
    entryReveals(door, trim);
    urnFoliage(door, plants);
    courtTrim(k.f, trim, lamp);
    trim.flush();
    plants.flush();
    lamp.flush();
    return k.batch();
  },
};
