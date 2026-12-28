import { localFace, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { artWings } from './space-shanghai-west-campus';
import { exterior, solid } from './space-shanghai-west-campus-detail';
import { artRoof } from './space-shanghai-xuhui26-ali';

// East aerial, https://m.10100.com/article/24086825 (705d6a3a-9f10-4e2e-ab6e-22434d4b9f71)
// and Esri World Imagery over way/863990764. The two high roofs carry
// grouped plant. Five have rounded terraces and a planted margin. The
// colours, service sections and dimensions are estimates. Keep every
// original fan, louvre and perimeter rail where the host put it.
type Roof = { alloy: Members; paving: Members; planting: Members; grille: Members };

// Include each bearing to a corner in the sweep. This keeps the paving
// out of the rectangular plant kerb even on the narrow east roof.
function bearings(corners: Plan, count: number) {
  const keys = corners.map(([x,z]) => Math.atan2(z,x));
  const angles = [...keys];
  for (let i=0; i<count; i++) {
    const t = i*2*Math.PI/count - Math.PI;
    if (keys.every(a => Math.cos(a-t)<.9995)) angles.push(t);
  }
  return angles.sort((a,b)=>a-b);
}

function distanceToEdge(edge: Plan, x: number, z: number) {
  let r = Infinity;
  for (let i=0; i<edge.length; i++) {
    const [a,b] = edge[i], [c,d] = edge[(i+1)%edge.length];
    const den = x*(d-b)-z*(c-a);
    if (den>0) r = Math.min(r,(a*d-b*c)/den);
  }
  return r;
}

function rectangle(w: number, d: number): Plan {
  return [[-w,-d],[w,-d],[w,d],[-w,d]];
}

// Match the corners of each roof to the aerial independently. These
// are the estimated terrace radii from the plant room, starting east
// and proceeding clockwise in 22.5 degree steps. The west roof is
// hidden from that angle; its smaller terrace uses the overhead view.
const terraces: Partial<Record<number, number[]>> = {
  1: [5.5,6,7.6,11,12.4,13,13.7,14.4,13.2,14.2,15.3,12.9,10.7,9.1,7,5.8],
  2: [6.2,5.8,6.3,6,6.1,5.7,5.8,6.3,6.2,7.5,9.3,8.1,8.4,8.4,8.2,6.8],
  3: [7.4,8.3,9.2,10,9.7,9,10.7,17.6,13.5,10.6,8.9,7.9,6.7,6.4,6,6.4],
  4: [10.4,10.6,10.4,10.6,11.6,13,12.7,13,14.4,10.1,7.4,6.6,6.4,7.2,9.5,10.2],
  6: [11.3,10,8.2,7.9,8.8,9.7,9.3,9.6,10.6,10.4,10.9,8.7,8.1,7.5,7.4,8.6],
};

function radius(samples: number[], angle: number) {
  const n = samples.length, t = n*(1+angle/(2*Math.PI)), i = Math.floor(t), u = t-i;
  const a = samples[(i-1)%n], b = samples[i%n], c = samples[(i+1)%n], d = samples[(i+2)%n];
  return b + .5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)));
}

function garden(m: Roof, at: Face, index: number, edge: Plan, y: number) {
  const dimensions = terraces[index];
  if (!dimensions) return;
  const angle = bearings([...edge,...rectangle(4.29,3.79)], 40);
  const courses = [m.alloy, m.paving, m.alloy, m.alloy, m.alloy, m.planting, m.alloy, m.alloy, m.alloy];
  const sections = angle.map(t => {
    const x = Math.cos(t), z = Math.sin(t);
    const inner = Math.min(4.29/Math.abs(x),3.79/Math.abs(z));
    const outer = distanceToEdge(edge,x,z)*.927;
    const lip = Math.min(outer-.47, Math.max(inner+.25, radius(dimensions,t)));
    const verge = .33+.043*Math.sin(7*t+index)+.024*Math.cos(11*t);
    const point = (r: number, h: number) => at(r*x,y+h,r*z);
    return [
      point(inner,-.024),point(inner,.123),point(lip,.123),point(lip,.356),
      point(lip+.153,.356),point(lip+.153,.321),point(outer-.094,verge),
      point(outer-.094,.429),point(outer,.429),point(outer,-.024),
    ];
  });
  sections.forEach((a,i) => {
    const b = sections[(i+1)%sections.length];
    courses.forEach((batch,k) => batch.quad(a[k],b[k],b[k+1],a[k+1]));
  });
}

function cowls(m: Roof, at: Face, y: number, blender: boolean) {
  if (!blender) {
    // The procedural enclosure is taller and has a closed top.
    solid(m.alloy,at,[0,y+2.2,0],[8.27,.115,7.32]);
    return;
  }
  const box = rectangle(2.05,3.69), angles = bearings(box,16);
  for (const side of [-1,1]) {
    const rows = angles.map(t => {
      const x = Math.cos(t), z = Math.sin(t);
      const spot = (r:number,h:number) => at(side*2.055+r*x,y+h,r*z);
      const outer = distanceToEdge(box,x,z);
      return [spot(1.36,1.55),spot(1.36,1.692),spot(outer,1.692),spot(outer,1.568)];
    });
    rows.forEach((a,i) => {
      const b = rows[(i+1)%rows.length];
      for (let j=0;j<3;j++) m.alloy.quad(a[j],b[j],b[j+1],a[j+1]);
    });
  }
}

function plant(m: Roof, at: Face, y: number, northwest: boolean) {
  const bank = (x:number,z:number,w:number,d:number,h:number) => {
    solid(m.alloy,at,[x,y+h/2-.016,z],[w,h+.032,d]);
    solid(m.grille,at,[x,y+h-.198,z],[w+.052,.238,d+.052]);
    solid(m.alloy,at,[x,y+h+.006,z],[w+.12,.084,d+.12]);
    const n = Math.floor(w/1.62);
    for (let j=1;j<n;j++) {
      solid(m.alloy,at,[x-w/2+j*w/n,y+h-.193,z],[.097,.333,d+.093]);
    }
    // The discharge slots leave room for a service walk beside the
    // inspection panels. Group them by cabinet, clear of the fan ducts.
    if (h<1.7) return;
    for (let j=0;j<n;j++) {
      const u = x-w/2+(j+.5)*w/n;
      solid(m.grille,at,[u,y+h+.088,z+d*.183],[w/n-.29,.105,d*.278]);
      for (const f of [-.23,.23]) {
        solid(m.alloy,at,[u+f*w/n,y+h+.139,z+d*.183],[.058,.055,d*.271]);
      }
    }
  };
  if (northwest) {
    bank(-4.2,-8.9,9.36,4.4,2.15);
    bank(4.42,-9.27,6.89,5.4,2.26);
    bank(7.62,.89,4.2,10.1,1.28);
    bank(2.8,7.21,4.12,4.37,1.24);
    bank(-7.06,-2.71,4.1,4.89,2.96);
  } else {
    bank(-8.08,-5.22,5.3,6.83,2.74);
    bank(-9.27,3.38,6.2,7.45,1.85);
    bank(1.41,-8.14,6.38,4.07,2.35);
    bank(-1.63,7.49,8.23,4.08,1.06);
    // Low dark panel bank on the river side, clear of the two fans.
    solid(m.alloy,at,[8.36,y+.21,-1.37],[4.79,.485,13.99]);
    for (let i=0;i<3;i++) for (let j=0;j<7;j++) {
      solid(m.grille,at,[6.8+1.56*i,y+.46,-7.28+1.97*j],[1.505,.076,1.915]);
    }
  }
}

// Two narrow bays of shade are visible on the north terrace.
function shade(m: Roof, at: Face, y: number) {
  for (const u of [-9.17,-5.94,-2.71]) for (const v of [-10.8,-5.33]) {
    solid(m.grille,at,[u,y+1.414,v],[.124,2.91,.124]);
  }
  for (const u of [-7.555,-4.325]) {
    solid(m.grille,at,[u,y+2.845,-8.065],[3.16,.089,6.10]);
    for (const side of [-1,1]) {
      const x = u+side*1.60;
      const end = (v:number) => [at(x,y+2.868,v),at(x,y+2.93,v),at(u,y+3.219,v)];
      const a = end(-8.065-3.085*side), b = end(-8.065+3.085*side);
      for (const k of [0,1]) m.alloy.quad(a[k],a[k+1],b[k+1],b[k]);
      m.alloy.triangle(a[0],a[2],a[1]);
      m.alloy.triangle(b[0],b[1],b[2]);
    }
  }
}

export const xuhuiAliRoofs: ShanghaiSite = {
  key: 'xuhuiAliRoofs', ways: [], requires: [863990764],
  build(lots, material, _font, _roads, _map, source) {
    const { finish, complete } = exterior('Art Tower roof gardens', [-3955,9730], 0, lots, material);
    const m: Roof = {
      alloy: finish('aluminium covers',0xdededa,.29,.44,.017),
      paving: finish('terrace slabs',0xbcb9b3,.06,.67,.012,'pavers'),
      planting: finish('green roofs',0x6b843d,.01,.86,.016,'turf'),
      grille: finish('grilles',0x41505a,.37,.52,.008),
    };
    const blender = source==='blender';
    artWings.forEach((_,i) => {
      const { centre: [x,z], edge, y } = artRoof(i,blender);
      const at = localFace(x,z,0);
      cowls(m,at,y,blender);
      if (i===0 || i===5) plant(m,at,y,i===0);
      else garden(m,at,i,edge,y);
      if (i===1) shade(m,at,y);
    });
    return complete();
  },
};
