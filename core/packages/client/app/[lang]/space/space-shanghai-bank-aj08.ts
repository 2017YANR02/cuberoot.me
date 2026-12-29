import { block, counterclockwise, front, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { inset } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// The lower right of the panorama shows the angled roof, the light
// forecourt, lawns, a row of small trees and aligned square tree boxes
// in the paved rear yard. Keep the blue canopy and entrance of G08.
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_l.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214319/439039
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214319/439040
// Heights, paving pattern, light fittings and tree spacing are estimated.
const way = 865188855;
const grade = -.16;
const at = localFace(0,0,0);
function palette({g,finish}: ReturnType<typeof block>) {
  return {
    stone: new Members(g,exteriorFinish(finish('Warm granite',0xb8b3a5,.03,.83,.05),'terrace')),
    slate: new Members(g,exteriorFinish(finish('Grey paving',0x888c88,.06,.82,.031),'court')),
    metal: new Members(g,finish('Dark frames and trunks',0x354039,.19,.65,.025)),
    silver: new Members(g,finish('Galvanised posts',0xa5b2b1,.49,.4,.046)),
    deep: new Members(g,bedding(finish('Clipped yew',0x284c37,.012,.9,.015))),
    lawn: new Members(g,bedding(finish('Sloping lawn',0x5b8245,.021,.88,.022))),
    bloom: new Members(g,bedding(finish('Young tips',0x94a94e,.018,.89,.025))),
    leaf: new Members(g,plantMaterial(finish('Fine shoots',0xa6c183,.018,.91,.017))),
    lamp: new Members(g,finish('Warm garden lights',0xffdcab,.051,.38,2.37)),
  };
}
type Palette = ReturnType<typeof palette>;

function planting(m: Palette) {
  let seed = 865188855;
  const rand = () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const circle = (u: number) => Math.PI*2*u;
  function tree(x: number, z: number, height: number, radius: number, accent = false) {
    const phase = circle(rand()), slender = radius/height<.277;
    const lean = .21+rand()*.338;
    const fork = at(x+lean*Math.cos(phase),height*(slender ? .322 : .368),z+lean*Math.sin(phase));
    const root = at(x,-.397,z);
    const trunk = .019*height+.053;
    m.metal.strut(root,fork,trunk,5);
    // A shallow dark collar meets the turf at the trunk.
    const contact = at(x,-.059,z);
    const around = (i: number) => at(x+radius*.426*Math.cos(circle(i/7)),-.093,z+radius*.373*Math.sin(circle(i/7)));
    for (let i=0; i<7; i++) m.deep.triangle(contact,around(i+1),around(i));
    const sun = accent ? m.bloom : rand()<.73 ? m.lawn : m.deep;
    for (let j=0; j<4; j++) {
      const angle = phase+circle(j/3)+rand()*.38;
      const reach = radius*(j===3 ? .086 : .447+.142*rand());
      const width = radius*(.524+.159*rand());
      const cx = x+Math.cos(angle)*reach, cz = z+Math.sin(angle)*reach;
      const cy = height*(j===3 ? .796 : .539+.06*j+rand()*.069);
      const dy = height*(slender ? .301 : .229)*(.791+rand()*.318);
      const low = at(cx-.239*Math.cos(angle),cy-dy,cz-.137*Math.sin(angle));
      const high = at(cx+width*.177*Math.cos(angle),cy+dy,cz+width*.147*Math.sin(angle));
      m.metal.strut(fork,at(cx,cy-.34*dy,cz),trunk*.503,3);
      const ring = Array.from({length:5},(_,i) => {
        const t = angle+circle(i/5)+rand()*.31;
        const r = width*(.791+rand()*.379);
        const lo = at(cx+r*Math.cos(t),cy+dy*(rand()*.45-.583),cz+r*Math.sin(t));
        const hi = at(cx+.784*r*Math.cos(t+.135),cy+dy*(.283+rand()*.392),cz+.784*r*Math.sin(t+.135));
        return { t,lo,hi };
      });
      for (let i=0; i<5; i++) {
        const {t,lo,hi} = ring[i], next = ring[(i+1)%5];
        m.deep.triangle(low,lo,next.lo);
        (j===3 || rand()>.515 ? sun : m.deep).quad(lo,hi,next.hi,next.lo);
        (rand()<.137 && accent ? m.lawn : sun).triangle(hi,high,next.hi);
        if (i===4) continue;
        // The card leans out from inside the branch. Its lower edge is
        // hidden by the dense foliage, giving the cutout an uneven tip.
        const h = dy*(.418+.626*rand()), q = width*(.316+.258*rand());
        const px = cx+width*.552*Math.cos(t), pz = cz+width*.552*Math.sin(t);
        const py = cy+dy*(.632*rand()-.263);
        const shoot = (k: number, side: number) => at(
          px+width*.684*k*Math.cos(t)-q*side*Math.sin(t),
          py+h*k+side*.207*q*Math.sin(t*4),
          pz+width*.684*k*Math.sin(t)+q*side*Math.cos(t));
        m.leaf.quad(shoot(0,-1),shoot(1,-1),shoot(1,1),shoot(0,1),.002,.995,.445,.005);
      }
    }
  }

  // The nursery boxes have four corner uprights and two open rails.
  // Stagger the young trees to follow the long side of the parking lot.
  const rear = localFace(-15,-26,-.214);
  for (let row=0; row<3; row++) {
    for (let col=0; col<5; col++) {
      const u = (col-2)*7.39, d = (row-1)*6.23;
      const [x,z] = planPoint(rear,u,d);
      const h = 6.64+rand()*2.37;
      solid(m.metal,rear,[u,.049,d],[1.59,.473,1.59]);
      solid(m.deep,rear,[u,.287,d],[1.44,.078,1.44]);
      for (const sign of [-1,1]) {
        for (const t of [-1,1]) {
          const a = u+sign*.689, b = d+t*.689;
          m.metal.strut(rear(a,.218,b),rear(a,1.141,b),.061);
          m.silver.strut(rear(a,1.086,b),rear(u,1.968,d),.032);
        }
        m.metal.strut(rear(u-.697,1.115,d+sign*.686),rear(u+.697,1.115,d+sign*.686),.062);
        m.metal.strut(rear(u+sign*.686,1.115,d-.697),rear(u+sign*.686,1.115,d+.697),.062);
      }
      tree(x,z,h,1.51+rand()*.63,(col+row*2)%7===1);
    }
  }
  const grove = [
    [-34.6,9.2,5.62,2.06],[-28.87,16.43,6.7,2.38],[-22.34,18.4,6.32,2.45],
    [-15.9,20.53,5.77,2.08],[-9,21.28,6.32,2.24],[-4.21,22.98,5.46,1.65],
    [18.88,17.31,6.48,2.41],[24.12,14.89,7.29,2.75],[30.39,11.31,7.85,2.83],
    [35.53,8.03,6.11,2.26],[41.47,8.46,7.71,2.9],[37.61,18.27,6.62,2.3],
    [-25.11,25.21,5.22,2.13],[-13.37,29.86,6.73,2.33],[24.73,23.73,5.94,2.4],
  ];
  for (const [i,[x,z,h,r]] of grove.entries()) tree(x,z,h,r,i===3 || i===9);
}

function paths(site: ReturnType<typeof block>, m: Palette, edge: Plan, entry: Face) {
  const court: Plan = [[-41,-37],[14,-45],[26,-34],[33,-4.23],[36.9,2.04],[45.21,4.68],
    [46.29,18.82],[18.73,29.75],[-14.44,36.47],[-39.54,24.83],[-44.18,9.33]];
  // The short diagonal also clears the south corner of OSM 865188854.
  // Cut around the plinth, and keep the lowest tread, at -.173, clear.
  // A shallow slope joins it to the new paving at -.16.
  site.g.extrude({points:court,holes:[inset(edge,-.816)]},-.436,.209,m.slate.material);
  const surround = inset(edge,-3.571);
  site.g.extrude({points:surround,holes:[inset(edge,-.883)]},-.282,.068,m.stone.material);
  const slab = (points: Plan, top: number, surface: Members) =>
    site.g.extrude({points},-.319,top+.319,surface.material);
  const rear = localFace(-15,-26,-.214);
  const rearPad: Plan = [[-18.03,-9.23],[18.03,-9.23],[18.03,9.32],[-18.03,9.32]];
  slab(rearPad.map(([u,d])=>planPoint(rear,u,d)),grade,m.stone);
  for (let i=0; i<6; i++) {
    const u = (i-2.5)*7.14;
    solid(m.slate,rear,[u,grade+.004,0],[.093,.028,18.37]);
  }
  for (const d of [-8.93,-3.034,3.034,9.018]) {
    solid(m.slate,rear,[0,grade+.019,d],[35.98,.028,.086]);
  }

  const west: Plan = [[-42,9.5],[-35.2,6.13],[-30.62,13.21],[-10.4,18.93],[-1.52,18.97],
    [.117,31.67],[-14.2,34.21],[-36.4,24.56]];
  const east: Plan = [[13.8,16.11],[20.11,13.94],[30.96,4.53],[42.77,6.66],
    [44.6,17.72],[18.37,27.19],[16.23,26.47]];
  for (const ring of [west,east]) {
    slab(ring,grade,m.stone);
    slab(inset(ring,.29),grade+.089,m.lawn);
    const inner = inset(ring,.156);
    for (let i=0; i<inner.length; i++) {
      const [x,z] = inner[i], [xx,zz] = inner[(i+1)%inner.length];
      m.stone.strut(at(x,grade+.094,z),at(xx,grade+.094,zz),.321,4,.173);
    }
  }

  for (const [t,h] of [[0,-.196],[1,grade]]) {
    const start = 4.221+t*2.116, end = t ? 17.3 : 6.337;
    const tail = t ? 5.84 : 4.609;
    const y = t ? h : grade;
    m.stone.quad(entry(-4.61,h,start),entry(-tail,y,end),entry(tail,y,end),entry(4.61,h,start));
    for (const sign of [-1,1]) {
      const a = entry(sign*4.56,h+.021,start), b = entry(sign*(tail-.05),y+.021,end);
      m.slate.strut(a,b,.168,4,.055);
    }
  }
  // The landing has a narrow trench drain before the granite panels.
  solid(m.metal,entry,[0,-.191,4.496],[8.77,.026,.141]);
  for (let j=0; j<53; j++) {
    const x = (j-26)*.163;
    m.silver.strut(entry(x,-.174,4.418),entry(x,-.174,4.574),.045,4,.018);
  }
  for (const u of [-2.79,-1.398,0,1.398,2.79]) {
    m.slate.strut(entry(u,grade+.004,6.34),entry(u*1.21,grade+.004,17.266),.038,4,.013);
  }
  for (const d of [7.02,10.1,13.18,16.26]) {
    const half = 4.31+(d-6.3)*.112;
    solid(m.slate,entry,[0,grade+.017,d],[half*2,.028,.131]);
  }
  for (const sign of [-1,1]) {
    for (let i=0; i<3; i++) {
      const u = sign*(5.206+i*.41), d = 6.46+4.606*i;
      solid(m.metal,entry,[u,.233,d],[.246,.844,.246]);
      solid(m.lamp,entry,[u,.648,d],[.26,.149,.26]);
      solid(m.silver,entry,[u,.744,d],[.294,.06,.294]);
      solid(m.stone,entry,[u,-.092,d],[.618,.228,.604]);
    }
  }
}

function furniture(m: Palette) {
  for (const [x,z] of [[-32.35,-10.12],[10.27,-25.06],[-28.11,20.77],[30.76,17.62],[-8.4,25.66],[21.43,21.24]]) {
    drum(m.metal,at,x,z,-.256,.33,.171,.13,6);
    drum(m.silver,at,x,z,.33,4.526,.103,.063,7,false,false);
    m.silver.chain([at(x,4.52,z),at(x,4.736,z-.13),at(x,4.82,z-.32),at(x,4.82,z-.762)],.09);
    solid(m.metal,at,[x,4.79,z-.83],[.33,.109,.645]);
    solid(m.lamp,at,[x,4.718,z-.83],[.285,.041,.589]);
  }
  for (const [x,z,len,angle] of [[-24.1,28.397,19.72,.394],[29.49,22.43,19.27,-.365],
    [-26.14,-36.96,19.81,-.141]]) {
    const hedge = localFace(x,z,angle);
    solid(m.deep,hedge,[0,.234,0],[len,.914,1.175]);
    const count = Math.ceil(len/1.24);
    for (let i=0; i<count; i++) {
      const u = len*((i+.5)/count-.5), h = .813+.145*Math.sin(3.48*i);
      const p = hedge(u,h,0);
      const rim = (j: number) => hedge(u+.912*Math.cos(j*Math.PI/3),.422,.731*Math.sin(j*Math.PI/3));
      for (let j=0; j<6; j++) {
        (j===i%5 ? m.lawn : m.deep).triangle(rim(j),p,rim(j+1));
      }
    }
  }
}

export const bankAJ08: ShanghaiSite = {
  key: 'bankAJ08', ways: [], requires: [way],
  build(lots,material) {
    const site = block('Yaohua folded roof courtyard',[-3249,8690],lots,material);
    const edge = counterclockwise(site.outline(way)), facade = inset(edge,.44);
    const m = palette(site);
    paths(site,m,edge,front(facade[3],facade[4]));
    planting(m);
    furniture(m);
    for (const part of Object.values(m)) part.flush();
    return site.group();
  },
};
