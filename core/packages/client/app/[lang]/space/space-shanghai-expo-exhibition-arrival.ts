import type { Vec3 } from './space-state';
import { bridge, ends, flanks, ground, sides, type Pavilion } from './space-shanghai-expo-exhibition-kit';

// Public floor and security positions, north and south gate photographs.
// https://www.meipian.cn/1h4e9kt7
export function arrival(kit: Pavilion) {
  const {m, box, floor, post, label, vertical} = kit;
  // Dark granite islands with occasional adjoining pairs, set into
  // the pale polished floor. Leave the 18 m line clear for the entry.
  for (let j=0;j<50;j++) {
    for (let i=0;i<9;i++) {
      const phase = (i*13+j*7)%23;
      if (phase<5) continue;
      const x = 2.7+i*3.6+(j%2?.81:0), z = -87.3+j*3.55;
      floor(m.basalt,x-.712,x+(phase>20 ? 2.14:.712),z-.712,z+.712,ground+.0045);
    }
  }
  for (const s of sides) {
    for (const side of sides) {
      const x = 18 + side*8.8, z = s*83.34;
      // Open arch, conveyor and upper scanner case. The central
      // walkway, including both banks of open leaves, stays clear.
      for (const edge of [-.596,.596]) box(m.graphite,x+edge-.075,x+edge+.075,z-.334,z+.334,ground,ground+2.29);
      box(m.dark,x-.679,x+.679,z-.348,z+.348,ground+2.287,ground+2.48);
      const f=ends(s,x,z+.352*s);
      vertical(m.jade,f,-.366,.366,ground+2.356,ground+2.414);
      const belt=x-side*1.711;
      box(m.steel,belt-.521,belt+.521,z-1.39,z+1.39,ground+.645,ground+.821);
      box(m.graphite,belt-.536,belt+.536,z-.652,z+.652,ground,ground+.65);
      box(m.dark,belt-.519,belt+.519,z-.637,z+.637,ground+.82,ground+1.662);
      for (const d of sides) {
        const ff=ends(d,belt,z+d*.644);
        vertical(m.graphite,ff,-.418,.418,ground+.899,ground+1.509);
        vertical(m.gilt,ff,-.422,.422,ground+1.523,ground+1.559);
        floor(m.dark,belt-.464,belt+.464,z+d*1.008-.373,z+d*1.008+.373,ground+.828);
      }
      // Retractable queue belts. Polished foot plates sit on the
      // same grade as the arch, with a gap for each inspection lane.
      for (const edge of [x-1.97*side,x+1.15*side]) {
        for (const step of [76.11,79.04,81.902]) {
          post(m.steel,edge,s*step,ground,ground+.921,.064,6);
          post(m.graphite,edge,s*step,ground,ground+.065,.343,6);
          post(m.dark,edge,s*step,ground+.837,ground+.985,.103,6);
        }
        vertical(m.ribbon,flanks(1,edge,0),-s*76.111,-s*81.899,ground+.858,ground+.927);
      }
    }
    // Suspended dark wayfinding panels and freestanding floor markers.
    const z=s*65.9;
    const f=ends(s,15.41,z+s*.096);
    box(m.dark,12.31,18.51,z-.092,z+.092,ground+4.67,ground+6.09);
    for (const x of [13.17,17.66]) post(m.graphite,x,z,ground+6.04,bridge-1.027,.063);
    for (const edge of sides) {
      const u=edge*2.74;
      vertical(m.jade,f,u-.34,u+.34,ground+4.681,ground+6.079);
      m.lamp.chain([f(u-edge*.114,ground+5.19,.018),f(u+edge*.09,ground+5.38,.018),
        f(u-edge*.114,ground+5.57,.018)],.065);
      label(m.ice,f,edge*s>0?'H2':'H1',edge*1.205,ground+5.35,.024,1.29,.707);
    }
    const face=ends(s,21.01,s*63.44);
    box(m.dark,20.557,21.463,63.37*s-.06,63.37*s+.06,ground,ground+2.367);
    vertical(m.jade,face,-.445,.445,ground+1.892,ground+2.361);
    label(m.ice,face,'1F',.133,ground+2.128,.023,.416,.264);
    label(m.jade,face,'H1  H2',0,ground+1.497,.023,.667,.135);
    for (const dy of [1.29,1.038,.67])
      vertical(m.steel,face,-.336,.336,ground+dy,ground+dy+.027,.021);
  }

  // The elevator rises through the eastern gallery. Its end cladding
  // repeats the square cutouts of the large atrium screens.
  box(m.graphite,19.12,23.84,-16.54,-11.23,ground,bridge+4.65);
  const front = ends(1,21.48,-11.21);
  const side = flanks(-1,19.108,-13.885);
  vertical(m.ice,front,-2.36,2.36,ground+3.23,bridge+4.67);
  vertical(m.ice,side,-2.655,2.655,ground,bridge+4.67);
  for (const [f,y] of [[front,ground],[flanks(1,23.865,-13.885),bridge]] as const) {
    vertical(m.dark,f,-1.42,1.42,y,y+3.216,.027);
    vertical(m.steel,f,-1.081,1.081,y,y+2.613,.053);
    vertical(m.graphite,f,-.017,.017,y,y+2.617,.065);
    vertical(m.jade,f,-.171,.171,y+2.796,y+3.012,.046);
  }
  for (let i=0;i<5;i++) {
    for (let j=0;j<18;j++) {
      const u=-2.12+.486*i, y=ground+.51+.875*j;
      const d=(j*7+i*11)%8;
      if (d<2) continue;
      const r=.037+.021*d;
      vertical(m.graphite,side,u-r,u+r,y-r,y+r,.011);
    }
  }
  vertical(m.blue,side,.257,2.55,ground+.216,bridge+4.56,.023);
  m.steel.strut(side(.33,ground+.28,.069),side(2.39,bridge+4.425,.069),.162);
  for (const z of [-20,-17.6,17.6,20]) planter(kit,3.93,z);
  for (const z of [-24.9,-21.5]) planter(kit,25.7,z);
}

export function planter({ m, box, floor }: Pavilion, x: number, z: number) {
  box(m.steel,x-.311,x+.311,z-.311,z+.311,ground,ground+.56);
  floor(m.dark,x-.304,x+.304,z-.305,z+.305,ground+.568);
  const root: Vec3 = [x,ground+.57,z];
  for (let i=0;i<19;i++) {
    const phase=2.4*i, r=.265+.072*(i%5), y=ground+1.04+.162*(i%4);
    const leaf = (radius: number, off: number, h: number): Vec3 =>
      [x+radius*Math.cos(phase+off),h,z+radius*Math.sin(phase+off)];
    const a=leaf(r*.57,-.16,y), b=leaf(r*.57,.16,y);
    const part=i%4===0 ? m.hedge : m.fern;
    part.triangle(root,a,b);
    part.triangle(a,b,leaf(r,.05,y-.126));
  }
}
