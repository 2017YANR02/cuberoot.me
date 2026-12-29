import { architecturalGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { galleryLight } from './space-shanghai-jinmao-light';
import { sportsVenue, blend, lerp, plus, rise, type Surface, type V } from './space-shanghai-oriental-sports-kit';
import { concourse, crownAngle, crownOrigin, deck, eave, gable, head, upperLanding } from './space-shanghai-oriental-sports-plan';
import { front, length, type Lot, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { canopyFinish } from './space-bund-esplanade-lights-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Font } from 'three/addons/loaders/FontLoader.js';

export function crownVenue(lots: Lot, factory: MaterialFactory, font: Font) {
  const k = sportsVenue('Oriental Sports Center Crown',crownOrigin,crownAngle,lots,factory,font);
  const f=k.surface;
  const m={
    sail:f('fluoropolymer aluminium',0xf3f3f0,.22,.37,.153),
    wash:canopyFinish(f('uplighted arch returns',0xd3dce0,.22,.397,.154),'fan'),
    cove:f('pearl reverse folds',0xdfe2e2,.18,.395,.229),
    fin:f('inclined shade returns',0xb0bbbf,.19,.38,.132),
    hairline:f('panel gaskets',0x78848c,.34,.44,.102),
    tin:exteriorFinish(f('standing seam valleys',0x9ba7b2,.44,.44,.102),'aluminium'),
    skylight:f('upper north light',0x436477,.31,.26,.148),
    steel:f('white steel rails',0xe5e8e6,.29,.43,.198),
    mullion:f('gunmetal curtain grid',0x374958,.42,.34,.085),
    silver:f('handrails',0x99a4aa,.61,.3,.142),
    glass:architecturalGlass(f('low iron hall glazing',0x92b7c3,.15,.15,.025)),
    night:f('arcade soffit wash',0xf5e8cb,.08,.33,.67),
    light:galleryLight(f('linear opal diffusers',0xfff1d7,.095,.24,1.26)),
    marker:galleryLight(f('white entrance numerals',0xf4fcff,.085,.3,.664)),
    slab:exteriorFinish(f('split stone landing',0xb9b8b1,.1,.72,.165),'promenade'),
    paving:exteriorFinish(f('polished public foyer',0xded9ce,.11,.37,.267),'terrace'),
    wall:exteriorFinish(f('dressed granite cheeks',0x958e82,.12,.65,.222),'cladding'),
    fascia:f('graphite fascia',0x374249,.32,.48,.109),
    seats:f('timber benches',0xb48b5f,.12,.58,.189),
    shrub:f('trimmed privet',0x587044,.012,.84,.057),
    leaf:f('boxwood tips',0x738749,.015,.81,.078),
    blue:f('indigo entrance blades',0x1b526f,.26,.37,.287),
  };
  return {...k,m};
}
export type Crown = ReturnType<typeof crownVenue>;

// The ten ribs have common vertices along each valley. In plan the seams
// pull in through the centre, and each white rib flares towards both tips.
const lines = (v: number) => {
  const r=.076+.414*Math.abs(v)**3.45;
  return [0,.5-r,.5-2*r/3,.5-r/3,.5,.5+r/3,.5+2*r/3,.5+r,1];
};
const axis = (i: number, v: number): V => {
  const [x,y,z]=eave(i,1);
  return [x*(.943+.057*v*v), y-3.72*(1-v*v), z*v];
};
function top(i: number, u: number, v: number): V {
  const [x,y,z]=blend(axis(i,v),axis(i+1,v),u);
  const dip=Math.sin(Math.PI*u);
  return [x,y-.69*dip*(.25+.75*v**4),z-.69*dip*v**5];
}
function inner(i: number, v: number): V {
  const [x,y,z]=head(i,1);
  return [x,y-(2.02-5.24*(Math.abs(i-5)/5)**5)*(1-v*v),z*v];
}

function roof(k: Crown) {
  const {m,quad,stick}=k;
  for (let i=0;i<10;i++) {
    for (let s=0;s<24;s++) {
      const v=s/12-1, w=(s+1)/12-1;
      const a=lines(v).map(u=>top(i,u,v)), b=lines(w).map(u=>top(i,u,w));
      for (let j=0;j<8;j++) {
        const skin=j===0||j===7 ? (s<3||s>20 ? m.skylight : m.tin) : m.sail;
        quad(skin,a[j],b[j],b[j+1],a[j+1]);
      }
      // Folded flashings along both sides of the membrane. At the very
      // tips the channels are only sixteen centimetres wide.
      for (const j of [1,7]) stick(m.cove,rise(a[j],.051),rise(b[j],.051),.106,.106,false);
      quad(m.cove,inner(i,v),inner(i+1,v),inner(i+1,w),inner(i,w));
      if (i>0) stick(m.steel,rise(inner(i,v),-.16),rise(inner(i,w),-.16),.32,.42,false);
    }
  }
  // A lower glazed gable is tucked into each bowed outer edge, leaving a
  // deep white reveal and a slender strip of skylight above it.
  for (const s of [-1,1]) for (let j=0;j<24;j++) {
    const v=j/12-1, w=(j+1)/12-1;
    const a=axis(s<0?0:10,v), b=axis(s<0?0:10,w);
    const c=gable(s,v), d=gable(s,w);
    const p=blend(a,c,.16), q=blend(b,d,.16);
    quad(m.sail,a,b,q,p);
    quad(m.cove,p,q,d,c);
    stick(m.hairline,plus(p,[s*.02,-.016,0]),plus(q,[s*.02,-.016,0]),.052,.052,false);
    if (j%2===0) stick(m.hairline,rise(a,-.018),rise(c,-.018),.039,.039,false);
  }
}

// The inboard apex, outer corners, and overhanging peak are independent
// control points. This is the Y-shaped section visible under every arch.
const feet: [number,number][] = [[8.87,75.45],[25.93,71.51],[42.02,65.04],[56.77,55.91],[70.58,43]];
function sail(k: Crown, i: number, s: number) {
  const { m,quad,tri }=k;
  const [fx,fz]=feet[i<5?4-i:i-5];
  const sign=i<5?-1:1;
  const a=eave(i,s), b=eave(i+1,s);
  const c=head(i,s), d=head(i+1,s);
  const contact=blend(c,d,.5);
  const tip: V=[fx*sign,deck,fz*s];
  const heel=blend(tip,[contact[0],deck,contact[2]],.48);
  const point = (u: number, t: number): V => {
    const p=top(i,u,s);
    const foot: V = [tip[0]+(u-.5)*2.36,deck,tip[2]+(u-.5)*(b[2]-a[2])*.123];
    const expansion=t*(.29+.71*t);
    return [lerp(foot[0],p[0],expansion),lerp(deck,p[1],t),lerp(foot[2],p[2],t**2.23)];
  };
  const spine = (t: number): V => blend(heel,contact,t);
  const us=lines(1);
  const forward: V=[0,0,.022*s];
  const node=(j: number, t: number) => point(us[j],t);
  const ticks=10;
  for (let row=0;row<ticks;row++) {
    const v=row/ticks, w=(row+1)/ticks;
    for (let j=0;j<us.length-1;j++) {
      const p=node(j,v), q=node(j+1,v), r=node(j+1,w), t=node(j,w);
      quad(m.sail,p,q,r,t);
      // Thin strips on the panel surface give the real radial joint fan.
      if (j>1) quad(m.hairline,plus(p,forward),plus(t,forward),
        plus(blend(t,r,.014),forward),plus(blend(p,q,.014),forward));
      if (row>0) quad(m.hairline,plus(p,forward),plus(q,forward),
        plus(blend(q,r,.006),forward),plus(blend(p,t,.006),forward));
      if (row===ticks-1) tri(m.cove,t,r,contact);
    }
    for (const j of [0,1]) {
      const side=j===0?-1:1, outer=point(j,v), high=point(j,w);
      const h=spine(v), l=spine(w);
      const curve = (p: V, q: V, u: number): V => {
        const bend=Math.sin(Math.PI*u);
        return plus(blend(p,q,u),[side*.54*bend,-.18*bend,-s*.26*bend]);
      };
      for (let j=0;j<5;j++) {
        const front=curve(outer,h,j/5), rear=curve(outer,h,(j+1)/5);
        const end=curve(high,l,j/5), back=curve(high,l,(j+1)/5);
        // Each recessed foot light travels up one fold. Keep the UV
        // cone local to this cheek, and flip the opposing face outwards.
        const uv=(idx: number,t: number): Point => [(.254+.307*t)*(idx/5-.53),.512+.944*t];
        if (side*s<0) quad(m.wash,front,end,back,rear,
          [uv(j,v),uv(j,w),uv(j+1,w),uv(j+1,v)]);
        else quad(m.wash,front,rear,back,end,
          [uv(j,v),uv(j+1,v),uv(j+1,w),uv(j,w)]);
        if (row>0) {
          const gap: V=[side*.018,-.011,-s*.009];
          quad(m.hairline,plus(front,gap),plus(rear,gap),
            plus(blend(rear,back,.006),gap),plus(blend(front,end,.006),gap));
        }
        if (row===ticks-1) {
          // Return to the straight lower edge of the folded roof.
          const middle=blend(high,l,.5);
          tri(m.cove,middle,end,back);
        }
      }
    }
  }
  tri(m.fin,a,c,contact);
  tri(m.fin,contact,d,b);
  for (const j of [-1,1]) {
    const p=plus(blend(heel,tip,.59),[j*2.08,.046,0]);
    k.box(m.mullion,p,.49,.076,1.185);
    k.box(m.night,rise(p,.048),.35,.028,1.038);
  }
}

export function crownRoof(k: Crown) {
  roof(k);
  for (const s of [-1,1]) for (let i=0;i<10;i++) sail(k,i,s);
}

// Marcus Bredt's west elevation and lake view for gmp, published by DBZ:
// https://www.dbz.de/imgs/102413778_3b08547283.jpg
// https://www.dbz.de/imgs/102413769_a63e4f62ca.jpg
// The dark curved lips sit above the returns of the white sails. Their
// sections and the brightness of the foyer baffles are photographic estimates.
export const crownRoofDetails: ShanghaiSite = {
  key: 'orientalSportsCrownRim',
  ways: [],
  requires: [447994705],
  build(lots, material, font) {
    // Match the glTF translation before landing a profile on a shared edge.
    const origin: Point=[Math.fround(crownOrigin[0]),Math.fround(crownOrigin[1])];
    const k = sportsVenue('Crown folded roof edges',origin,crownAngle,lots,material,font);
    const dark = exteriorFinish(k.surface('recessed slats',0x617384,.33,.39,.036),'louvre');
    const alloy = k.surface('aluminium cappings',0xcbd3d6,.42,.33,.111);
    const opal = k.surface('foyer reflector faces',0xffefd1,.12,.49,1.58);

    // Seat each folded profile on a single, existing roof seam. A box with
    // a flat bottom would cross both pitches on every change of gradient.
    type Fold = [V,V,V];
    const cap=(a: Fold,b: Fold,web: Surface,first: boolean,last: boolean) => {
      k.quad(web,a[0],b[0],b[1],a[1]);
      k.quad(alloy,a[1],b[1],b[2],a[2]);
      k.quad(web,a[2],b[2],b[0],a[0]);
      if (first) k.tri(web,a[0],a[1],a[2]);
      if (last) k.tri(web,b[2],b[1],b[0]);
    };

    // Two dark bands seen from each end, with a third at the skyline.
    // Return the caps to the roof before the triangular lights, on the
    // shell's own longitudinal stations. Leave the central pans unobstructed.
    for (const i of [1,2,3,7,8,9]) {
      const outer=Math.min(i,10-i);
      const end=outer===1?8:9;
      const section = (j: number): Fold => {
        const p = axis(i,j/12);
        const h = (Math.abs(j)===end ? .18 : 1)*(.47-.046*outer);
        const w = h*.37;
        return [p,plus(p,[-w,h,0]),plus(p,[w,h,0])];
      };
      let a = section(-end);
      for (let j=1-end;j<=end;j++) {
        const b = section(j);
        cap(a,b,dark,j===1-end,j===end);
        a=b;
      }
    }

    // Two transverse caps on each skylight. The folded halves share a
    // single mitre above the ridge and stop short of the original flashings.
    for (let i=1;i<10;i++) for (const s of [-1,1]) {
      for (const j of [10,11]) {
        const v = s*j/12, cuts = lines(v), p = axis(i,v);
        const section = (a: V): Fold => [a,plus(a,[0,.094,.071]),plus(a,[0,.094,-.071])];
        const end = (q: V) => section(blend(p,q,1-.195/Math.abs(q[0]-p[0])));
        const mid=section(p);
        cap(end(top(i-1,cuts[7],v)),mid,alloy,true,false);
        cap(mid,end(top(i,cuts[1],v)),alloy,false,true);
      }
    }

    // In the lake photograph the upper triangular panes also pick up a
    // wash from the pale roof lining. Hang the reflectors from the seams
    // between bays, clear of the acoustic ceiling and the forked supports.
    // https://www.gooood.cn/shanghai-oriental-sports-center-gmp.htm
    for (const side of [-1,1]) for (let i=2;i<8;i++) {
      const edge=(j: number,u: number) => {
        const p=inner(i,side*j/12), q=inner(i+1,side*j/12);
        return blend(p,q,.032+.936*u);
      };
      for (let j=8;j<10;j++) {
        const a=edge(j,0), b=edge(j,1);
        const c=rise(edge(j+1,1),-.475), d=rise(edge(j+1,0),-.475);
        const p=rise(a,-.475), q=rise(b,-.475);
        k.quad(opal,p,q,c,d);
        if (j===8) k.quad(alloy,a,b,q,p);
        if (j===9) k.quad(alloy,c,d,edge(j+1,0),edge(j+1,1));
      }
    }

    // Two tiers of indirect lighting visible through the lake-side glass.
    // Sit on the existing balcony fascias, between the three wall uprights
    // in each bay. Keep the central upper entrances completely clear.
    for (let i=0;i<concourse.length;i++) {
      const a=concourse[i], b=concourse[(i+1)%concourse.length];
      if (Math.abs(a[1]+b[1])<66) continue;
      const face=front(a,b), w=length(a,b);
      const joints=[-.5,-.25,.25,.5];
      for (const upper of [false,true]) {
        const y=upper?upperLanding-.59:deck+8.74;
        const topY=y+(upper?1.22:1.86);
        for (let col=0;col<3;col++) {
          if (upper && (i+1)%12===0 && col===1) continue;
          const l=joints[col]*w+.14, r=joints[col+1]*w-.14;
          const edge=(u: number) => [
            face(u,y+.262,.18),face(u,y+.339,.222),face(u,topY,.062),face(u,topY,0),
          ];
          const p=edge(l), q=edge(r);
          for (let j=0;j<3;j++) k.quad(j===1?opal:alloy,p[j],q[j],q[j+1],p[j+1]);
          k.quad(alloy,p[0],p[1],p[2],p[3]);
          k.quad(alloy,q[3],q[2],q[1],q[0]);
        }
      }
    }
    return k.complete();
  },
};
