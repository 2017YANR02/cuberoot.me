import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { TAU, band, deg, faceAt, foyer, polar, trim, type LowerKit } from './space-shanghai-pearl-base-kit';

// 78 m wraparound installation. SMG documents the 240-degree span and
// moving walkway. Sony Professional Focus 196, pp. 34-35 gives the screen
// arcs (56.4/77 m), area (567 m²) and 2 x 13 projector arrangement.
// The curvature between the measured edges and the orientation are inferred.
export const start = 72*deg, sweep = 240*deg, end = start+sweep;
const projectors = 13, stations = projectors*12;
const toe = 17.46, crown = 77/sweep, mask = (sweep-56.4/toe)/2;
const floor = foyer+.05, high = floor+5.385;
const profile = (t: number) => {
  const r = toe + (crown-toe)*t + 1.88*Math.sin(Math.PI*t);
  const y = floor + (high-floor)*(.5-.5*Math.cos(Math.PI*t));
  return [r,y];
};
const sample = (angle: number, t: number): Vec3 => {
  const [r,y]=profile(t);
  return polar(angle,r,y);
};

// Static calibration ribbons use the screen's own facets, rather than
// stacked overlays or exhibition imagery. There is no film or audio track.
function panorama({m}: LowerKit) {
  type Row = [number, Members];
  const rows = (u: number): Row[] => {
    const t = TAU*u;
    const low = .473+.053*Math.sin(3*t+.41)+.019*Math.cos(6*t-.81);
    const high = .716+.056*Math.sin(2*t-.29)-.018*Math.cos(5*t+.3);
    const w = .063+.023*Math.sin(4*t+.9);
    const q = .081+.028*Math.cos(3*t-.3);
    return [
      [0,m.field],[.064,m.field],[.127,m.shade],[.188,m.field],[.251,m.field],
      [.317,m.shade],[.38,m.field],[low,m.shade],[low+.19*w,m.aqua],
      [low+.244*w,m.cold],[low+.341*w,m.aqua],[low+.62*w,m.violet],
      [low+w,m.shade],[(low+w+high)/2,m.field],[high,m.shade],
      [high+.32*q,m.violet],[high+.50*q,m.coral],[high+.57*q,m.violet],
      [high+.718*q,m.shade],[high+q,m.field],[(high+q+.894)/2,m.field],
      [.894,m.shade],[.952,m.field],[1,m.field],
    ];
  };
  // The lower lip is shorter than the wheelchair-height sightline. Ease
  // the black end masks away before the first row at full screen width.
  const width = (t:number) => mask*Math.max(0,1-t/.38)**2;
  const line = (u:number) => rows(u).map(([t,mat])=>{
    const a = start+width(t)+u*(sweep-2*width(t));
    return { p:sample(a,t), t, mat };
  });
  let left = line(0);
  for (let j=1; j<=stations; ++j) {
    const right = line(j/stations);
    for (let k=1; k<right.length; ++k) {
      right[k].mat.quad(left[k-1].p,right[k-1].p,right[k].p,left[k].p);
    }
    left = right;
  }
  for (const side of [-1,1]) {
    const edge = side===-1 ? start : end;
    const steps = rows(0).slice(0,7).map(row=>row[0]);
    for (let j=1; j<steps.length; ++j) {
      const p=steps[j-1], q=steps[j];
      for (let i=0; i<16; ++i) {
        const a = sample(edge-side*width(p)*i/16,p), b = sample(edge-side*width(p)*(i+1)/16,p);
        const c = sample(edge-side*width(q)*(i+1)/16,q), d = sample(edge-side*width(q)*i/16,q);
        if (side<0) {
          m.lining.triangle(a,b,c);
          if (width(q)>0) m.lining.triangle(a,c,d);
        } else {
          m.lining.triangle(b,a,d);
          if (width(q)>0) m.lining.triangle(b,d,c);
        }
      }
    }
  }
  // Short radial floor return and acoustic top selvage.
  band(m.lining,[[toe,floor],[17.071,floor-.008]],stations,start,end);
  band(m.lining,[[crown,high+.028],[crown,high-.027]],stations,start,end);
}

function projectorPairs(k: LowerKit) {
  const {g,m,box}=k;
  // The back of the equipment recess is just outside the widest cuts
  // through the inclined legs. Both ranks sit over the back of the belt.
  band(m.acoustic,[[15.204,foyer],[15.204,82.241]],104,start,end);
  band(m.lining,[[15.196,82.237],[15.196,high],[crown,high]],104,start,end);
  band(m.gunmetal,[[15.18,82.263],[16.053,82.263],[16.053,82.376]],104,start,end);
  band(m.seam,[[15.711,82.89],[15.978,82.89],[15.978,82.931]],104,start,end);
  band(m.acoustic,[[15.532,83.345],[16.047,83.345],[16.047,high]],104,start,end);
  for (let i=0;i<projectors;++i) {
    const a=start+(i+.5)*sweep/projectors;
    const f=faceAt(a,15.641);
    for (const side of [-1,1]) {
      box(m.gunmetal,f,[.061,1.151,.068],[side*.44,82.831,-.169]);
      m.nickel.strut(f(side*.44,82.29,.251),f(side*.44,82.569,-.17),.037);
    }
    for (const row of [0,1]) {
      const y=82.594+.559*row;
      box(m.gunmetal,f,[.766,.348,.723],[0,y,-.028]);
      box(m.seam,f,[.746,.314,.034],[0,y,.347]);
      box(m.acoustic,f,[.319,.191,.021],[-.177,y,.371]);
      const aim=polar(a,19.511,row===0?79.1:81.872);
      const lens=f(.114,y,.377);
      const dir=new THREE.Vector3(...aim).sub(new THREE.Vector3(...lens)).normalize();
      const facing=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
      g.add(new THREE.CylinderGeometry(.119,.136,.154,12),m.nickel.material,lens,facing);
      const tip = new THREE.Vector3(...lens).addScaledVector(dir,.086);
      g.add(new THREE.CylinderGeometry(.084,.101,.026,12),m.field.material,tip.toArray(),facing);
      g.add(new THREE.CylinderGeometry(.039,.041,.009,10),m.cold.material,tip.addScaledVector(dir,.017).toArray(),facing);
      box(m.warm,f,[.018,.011,.012],[-.328,y+.124,.368]);
    }
  }
}

function travelator({m}: LowerKit) {
  const t = foyer+.043;
  const low=15.49, high=16.924;
  // The real travelator moves. Author a level stationary belt here so its
  // combs, joints and guarded edges work in the same walking collision mesh.
  for (let i=0; i<stations; ++i) {
    const a=start+i*sweep/stations, b=start+(i+1)*sweep/stations;
    const edge = a+(b-a)*.972;
    band(m.belt,[[high,t],[low,t]],1,a,edge);
    band(m.seam,[[high,t],[low,t]],1,edge,b);
  }
  for (const r of [15.552,16.862]) {
    band(m.brass,[[r+.02,t+.002],[r,t+.002]],stations,start,end);
  }
  for (const r of [15.408,17.006]) {
    trim(m.gunmetal,r-.088,r+.088,foyer-.01,foyer+.152,78,start,end);
    band(m.glass,[[r,foyer+.145],[r,foyer+.981]],78,start,end);
    band(m.silver,[[r+.029,foyer+.921],[r+.029,foyer+.992],[r-.029,foyer+.992],[r-.029,foyer+.921]],78,start,end);
    trim(m.seam,r-.051,r+.051,foyer+.986,foyer+1.064,78,start,end);
    const sign = r<16?1:-1;
    band(m.aqua,[[r+.089*sign,foyer+.079-.008*sign],[r+.089*sign,foyer+.079+.008*sign]],78,start,end);
    for(let i=0; i<=26; ++i) {
      const a=start+i*sweep/26;
      m.nickel.strut(polar(a,r,foyer+.145),polar(a,r,foyer+.991),.043);
    }
  }
  for (const side of [-1,1]) {
    const edge = side<0 ? start : end;
    const f=localFace(0,0,edge);
    const a = side<0 ? high : low, b = side<0 ? low : high;
    m.nickel.quad(f(a,t),f(a,foyer+.003,.326*side),f(b,foyer+.003,.326*side),f(b,t));
    for(let i=0;i<29;++i) {
      const r=low+.039+i*.048;
      m.brass.quad(f(r,t+.002),f(r,t-.01,.098*side),f(r+.026*side,t-.01,.098*side),f(r+.026*side,t+.002));
    }
    for (const r of [15.408,17.006]) {
      // A shared section between successive bends seals the handrail at
      // the comb. Open-ended straight struts leave slits at arm's length.
      const section = [[.051,.026],[.038,.039],[-.038,.039],[-.051,.026],
        [-.051,-.026],[-.038,-.039],[.038,-.039],[.051,-.026]];
      const point=(a:number,dx=0,dh=0)=>f(r+dx,
        foyer+.584+(.441+dh)*Math.cos(a),side*(.441+dh)*Math.sin(a));
      for (let j=0;j<16;++j) {
        const a=Math.PI*j/16, b=Math.PI*(j+1)/16;
        m.glass.triangle(f(r,foyer+.584),point(b),point(a));
        for(let i=0;i<section.length;++i) {
          const [x,h]=section[i], [u,v]=section[(i+1)%section.length];
          const p=side>0?a:b, q=side>0?b:a;
          m.seam.quad(point(p,x,h),point(p,u,v),point(q,u,v),point(q,x,h));
        }
      }
      m.warm.strut(f(r,foyer+.096,.007*side),f(r,foyer+.096,.28*side),.045);
    }
  }
}

export function cinema(k: LowerKit) {
  panorama(k);
  projectorPairs(k);
  travelator(k);
}
