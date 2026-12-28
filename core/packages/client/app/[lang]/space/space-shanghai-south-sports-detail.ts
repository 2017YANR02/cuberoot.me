import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { length, localFace, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { plantMaterial } from './space-shanghai-planting';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, blend, ground, plus, rise, sportsVenue, type Surface, type V, type Venue } from './space-shanghai-oriental-sports-kit';
import { crownAngle, crownOrigin, podium } from './space-shanghai-oriental-sports-plan';

// Land-side edges of huangpu.json water ways 447994701, 447994702 and
// 447994703, projected into the Crown frame. The two gaps are the paired
// causeways in gmp's Shanghai Oriental Sports Center site plan (2249_01).
// Leave the water, including the narrow basin between the paths, to the city.
const west: Plan = [
  [-97.955,97.16], [-90.012,105.864], [-82.149,113.494], [-67.714,124.884],
  [-53.387,133.302], [-38.131,140.442], [-23.886,145.477], [-22.188,222.588],
];
const basin: Plan = [
  [-6.734,221.818], [-9.573,146.653], [2.265,147.361], [11.596,147.378],
  [23.415,146.821], [20.438,196.962], [18.864,224.785],
];
const east: Plan = [
  [33.984,227.056], [36.566,175.846], [39.142,143.2], [49.583,141.367],
  [60.397,137.029], [72.959,131.147], [85.272,123.403],
];
const trees: Plan = [[-91,99],[-82,108],[-73,116],[-63,122],[-52,128],[-41,134],[-30,138]];
const treeScale = (i: number) => 1 + .1*Math.sin(i*2.64);

// Offset each shared corner along its mitre. The coping and uprights stay
// on land even where the two paths turn sharply out of the curved plaza.
function parapetFrames(bank: Plan) {
  const normals = bank.slice(1).map(([x,z],i): Point => {
    const p = bank[i], span = length(p,bank[i+1]);
    return [(z-p[1])/span, (p[0]-x)/span];
  });
  return bank.map(([x,z],i) => {
    const a = normals[i-1] ?? normals[0], b = normals[i] ?? a;
    const d = 1 + a[0]*b[0] + a[1]*b[1];
    return (offset: number, h: number) =>
      at([x + offset*(a[0]+b[0])/d, z + offset*(a[1]+b[1])/d],ground+h);
  });
}

function parapet(k: Venue, bank: Plan, stone: Surface, rail: Surface) {
  const points = parapetFrames(bank);
  // Sweep the whole handrail section through the same mitred corners.
  // Separate straight sticks would leave the outer elbows open at eye level.
  const inner = .24-.083/2, outer = .24+.083/2, low = 1.13-.072/2, high = 1.13+.072/2;
  for (let i=1; i<points.length; i++) {
    const a = points[i-1], b = points[i];
    k.quad(stone,a(.02,.13),b(.02,.13),b(.46,.13),a(.46,.13));
    for (const offset of [.02,.46]) k.band(stone,a(offset,0),b(offset,0),[0,.13,0]);
    const p = a(.24,.13), q = b(.24,.13);
    const n = Math.ceil(length(bank[i-1],bank[i])/2.4);
    const posts = i===points.length-1 ? n+1 : n;
    for (let j=0; j<posts; j++) {
      const foot = blend(p,q,j/n);
      k.stick(rail,foot,rise(foot,low-.13),.063,.063,false);
    }
    for (const h of [low,high]) {
      k.quad(rail,a(inner,h),b(inner,h),b(outer,h),a(outer,h));
    }
    for (const offset of [inner,outer]) {
      k.band(rail,a(offset,low),b(offset,low),[0,high-low,0]);
    }
    for (const h of [.21,.4,.59,.78]) k.band(rail,rise(p,h),rise(q,h),[0,.028,0]);
  }
  for (const end of [points[0],points[points.length-1]]) {
    k.band(stone,end(.02,0),end(.46,0),[0,.13,0]);
    k.band(rail,end(inner,low),end(outer,low),[0,high-low,0]);
  }
}

export const southSportsDetail: ShanghaiSite = {
  key: 'orientalSportsLakefront',
  ways: [],
  requires: [447994705],
  build(lots, material, font) {
    const k = sportsVenue('Crown lake forecourt',crownOrigin,crownAngle,lots,material,font);
    const { g, surface, stick } = k;
    const paving = exteriorFinish(surface('granite paving',0xb7b6ae,.05,.79,.065),'promenade');
    const stone = surface('pale stone coping',0xd1cdc2,.04,.72,.09);
    const dark = surface('basalt plinths',0x4e5657,.08,.84,.04);
    const steel = surface('brushed steel rails',0x899397,.72,.27,.16);
    const light = surface('opal path lanterns',0xffe4b7,.05,.38,1.65);
    const bark = surface('tree trunks',0x4b3327,.02,.89,.009);
    const foliage = bedding(surface('lakeside planting',0x52743f,.01,.91,.046));

    // Meet the existing 42 m wide Gate 11 stair apron at its last edge,
    // after 48 treads, three landings and the short lower pavement.
    const eastCheek = podium.filter(([x,z])=>x>0 && z>0);
    const westCheek = podium.filter(([x,z])=>x<0 && z>0);
    const front = westCheek[0][1];
    const foot = front + 48*.35 + 3*1.44;
    // The bottom pair of 87 mm balusters straddles the paving joint.
    const r = .087/2;
    const cheek: Plan = [
      [21,front], [21,foot-r], [21+r,foot-r], [21+r,foot+r], [21,foot+r], [21,foot+5.61],
    ];
    const shore = [...west, ...basin, ...east];
    const plan: Plan = [
      ...shore, ...eastCheek, ...cheek, ...cheek.map(([x,z]): Point => [-x,z]).reverse(), ...westCheek,
    ];
    k.plate(paving,plan,ground);
    // The podium and stair cheeks already close the inner edge.
    const rim = [plan[plan.length-1], ...shore, eastCheek[0]];
    for (let i=1; i<rim.length; i++) {
      k.band(dark,at(rim[i-1],ground),at(rim[i],ground),[0,-.57,0]);
    }
    for (const bank of [west,basin,east]) parapet(k,bank,stone,steel);

    // WES project photographs and the 2024 aerial: planted seat edges
    // behind the open promenade, trees only on the western lake arc.
    // Furniture sizes, lamp spacing and planting heights are estimates.
    for (const side of [-1,1]) {
      for (const [x,z,w] of [[43,120,15],[64,110,12]]) {
        const f = localFace(side*x,z,-side*.45);
        const a = f(-w/2,ground,0), b = f(w/2,ground,0);
        stick(dark,rise(a,.2),rise(b,.2),1.95,.4);
        stick(stone,rise(a,.435),rise(b,.435),2.1,.096);
        stick(foliage,f(.31-w/2,ground+.65,-.18),f(w/2-.31,ground+.65,-.18),1.17,.39);
      }
      for (const [x,z] of [[33,127],[56,117],[78,102]]) {
        const p = at([side*x,z],ground);
        g.add(new CylinderGeometry(.077,.115,3.96,8),dark,rise(p,1.98));
        g.add(new CylinderGeometry(.104,.104,.52,8),light,rise(p,4.21));
        g.add(new CylinderGeometry(.117,.117,.085,8),steel,rise(p,4.502));
      }
    }
    trees.forEach(([x,z],i) => {
      const p = at([x,z],ground), scale = treeScale(i);
      g.add(new CylinderGeometry(.12,.19,4.3*scale,7),bark,rise(p,2.15*scale));
      for (let j=0; j<3; j++) {
        const a = i + j*2.1, dx = Math.cos(a), dz = Math.sin(a);
        stick(bark,[x+dx*.91,ground,z+dz*.91],rise(p,1.92),.059,.059,false);
        const crown = new IcosahedronGeometry((1.65-.16*j)*scale,1);
        crown.scale(1,1.37,.92);
        g.add(crown,foliage,[x+dx*.66,ground+(4.65+j*.83)*scale,z+dz*.66]);
      }
    });
    return k.complete();
  },
};

// The two lake elevations by Marcus Bredt show a pale line on the rail
// and thin drooping sprays around seven crowns, not a second row of trees.
// https://www.gooood.cn/shanghai-oriental-sports-center-gmp.htm
// https://www.wes-la.de/en/projects/2940/2011_Oriental_Sports_Center_Shanghai
export const crownLakeDetails: ShanghaiSite = {
  key: 'orientalSportsLakeEdge',
  ways: [],
  requires: [447994705],
  build(lots, material, font) {
    const origin: Point = [Math.fround(crownOrigin[0]),Math.fround(crownOrigin[1])];
    const k = sportsVenue('Crown lake edge lighting and foliage',origin,crownAngle,lots,material,font);
    const opal = k.surface('water-facing opal returns',0xffedca,.14,.42,1.02);
    const foliage = plantMaterial(k.surface('fine branches',0xe3eaca,.007,.92,.011));

    // Attach a triangular reflector to the water side of the existing top
    // rail. The estimated section follows the very same corner mitres.
    const lip = .24-.083/2;
    for (const bank of [west,basin,east]) {
      const frames=parapetFrames(bank);
      const profile=frames.map(p=>[p(lip,1.157),p(lip-.062,1.08),p(lip,1.098)]);
      for (let j=1;j<profile.length;j++) {
        const a=profile[j-1], b=profile[j];
        k.quad(opal,a[0],b[0],b[1],a[1]);
        k.quad(opal,a[1],b[1],b[2],a[2]);
        if (j===1) k.tri(opal,a[0],a[1],a[2]);
        if (j===profile.length-1) k.tri(opal,b[2],b[1],b[0]);
      }
    }

    // Use the shared Pudong atlas over the existing three-lobed cores.
    // The crown widths and heights are estimated from the lake photograph.
    const spray=(base: V,tip: V,t: number,roll: number,width: number)=>{
      const point=(p: V,w: number)=>plus(p,[-Math.sin(t)*w,roll*w,Math.cos(t)*w]);
      k.quad(foliage,point(base,-width),point(base,width),
        point(tip,width),point(tip,-width),[[.002,.995],[.445,.995],[.445,.005],[.002,.005]]);
    };
    trees.forEach(([x,z],i)=>{
      const scale=treeScale(i);
      for (let lobe=0;lobe<3;lobe++) {
        const a=i+lobe*2.1;
        const centre: V=[x+.66*Math.cos(a),ground+(4.65+.83*lobe)*scale,z+.66*Math.sin(a)];
        const radius=1.65-.16*lobe;
        for (let j=0;j<13;j++) {
          const t=a+j*2.4, dx=Math.cos(t), dz=Math.sin(t);
          const n=Math.sin(t*3.81+i*1.23), m=Math.cos(7.21*t+i);
          const h=.49+.74*m, radial=radius*(1.21+.15*n);
          const branch=(r: number,y: number)=>plus(centre,[dx*r*scale,y*scale,dz*r*scale]);
          // A shallow fork rooted just inside each ellipsoid. Break the
          // contours with pendant foliage instead of a ring of radial spikes.
          const r=.92*radius*Math.sqrt(.83-(h/(1.37*radius))**2);
          const top=h+.21*lobe-.18+.52*n;
          const start=branch(r,h), tip=branch(radial,top);
          spray(start,tip,t,.83*m,(.51+.08*n)*scale);
          const lower=branch(radial+.21+.14*m,Math.max(-1.58,top-1.17-.19*n));
          spray(blend(start,tip,.76),lower,t+.46*m,n*.36,.45*scale);
          if (!lobe || j%3===0) {
            spray(branch(r,.08),branch(radial,-1.47+.22*n),t-.29,.37*m,.52*scale);
          }
        }
      }
    });
    return k.complete();
  },
};
