import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { panel, planPoint, type Face, type Point } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { member } from './space-shanghai-walkway';

// A small number of folded, closed blades hold up at seated eye height.
// The larger tree canopy belongs to the bank and park planting schedules.
export function rosette({ g, surface }: CivicWorks, centre: Point, base: number, size: number, phase: number, tall = false) {
  const tint = ['shaded-ivy', 'maple-ivy', 'spring-ivy'];
  const [x,z] = centre;
  const count = tall ? 11 : 8;
  const batches: number[][] = [[],[],[]];
  for (let j=0; j<count; j++) {
    const angle = phase + j*2.39996;
    const c = Math.cos(angle), s = Math.sin(angle);
    const t = (j+.5)/count;
    const r = size*(1.117-.594*t)*(.897+.147*Math.sin(j*2.76+phase));
    const h = size*(.181+1.1*t)*(tall ? 1.37 : .77);
    const w = size*(.095+.068*Math.sin(t*Math.PI));
    const arch = size*((1-t)*.481+.087*Math.cos(angle*3.24));
    // New growth stands high. Outer blades bow out and dip at their tips.
    // A raised centre vein and a flatter underside close each cross-section.
    const at = (v:number, side=0):Vec3 => {
      const run=r*(.054+.946*v);
      const lateral=w*(side*Math.sin(v*Math.PI)+.52*v*v*Math.cos(angle));
      const rise=h*Math.sin(1.572*v)+arch*Math.sin(v*Math.PI);
      const drop=side*w*(side*.392+.226*Math.sin(j+v));
      return [x+c*run-s*lateral,base+rise-drop-.024,z+s*run+c*lateral];
    };
    const pos=batches[t<.32 ? 0 : (j+Math.floor(phase))%3===0 ? 2 : 1];
    const first=at(0), tip=at(1);
    const row=(f:number)=>[at(f,1),at(f),at(f,-1)];
    let [a,b,c0]=row(.269);
    pos.push(...first,...a,...b,...first,...b,...c0,...first,...c0,...a);
    for (const f of tall ? [.54,.836] : [.757]) {
      const [l,m,n]=row(f);
      pos.push(...a,...l,...b,...l,...m,...b,...b,...m,...c0,...m,...n,...c0,
        ...c0,...n,...a,...n,...l,...a);
      a=l; b=m; c0=n;
    }
    pos.push(...a,...tip,...b,...b,...tip,...c0,...c0,...tip,...a);
  }
  batches.forEach((positions,k) => {
    if (!positions.length) return;
    const uv: number[] = [];
    for (let i=0; i<positions.length; i+=3) uv.push(positions[i]-x,positions[i+1]-base);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    g.add(geo,surface(tint[k]));
  });
}

// Pink-red bracts rise through the leaves on their own slender green stems.
function blooms({ g, surface }: CivicWorks, [x,z]:Point, y:number, rotation:number) {
  for (let i=0; i<3; i++) {
    const theta = rotation+i*2.4;
    const end: Vec3 = [x+Math.cos(theta)*.12,y+.397+i*.082,z+Math.sin(theta)*.12];
    member(g,surface('maple-ivy'),[x,y-.023,z],end,.012);
    const petal = new THREE.IcosahedronGeometry(1).scale(.076,.027,.096);
    petal.rotateX(-.48).rotateY(theta);
    g.add(petal,surface('parasol-burgundy'),end);
    g.add(new THREE.CylinderGeometry(.007,.011,.068,5),surface('tactile-yellow'),[end[0],end[1]+.039,end[2]]);
  }
}

export function border(site:CivicWorks, f:Face, start:number, end:number, depth:number, y:number, seed:number) {
  const n = Math.max(2,Math.floor((end-start)/.43));
  for (let j=0; j<n; j++) {
    const phase = j*4.117+seed;
    const p = planPoint(f,start+(j+.5)*(end-start)/n,depth+.091*Math.sin(phase));
    const size = .298+.068*Math.sin(phase*1.52);
    rosette(site,p,y,size,phase);
    if (j%6===2) blooms(site,p,y,phase);
  }
}

// Shield the garden lights on top and along the sides, leaving a low strip
// on the path side. The existing tall lamps along way 965030436 stay put.
export function lantern({ g, surface }: CivicWorks, f:Face, u:number, d:number, base:number) {
  const frame=surface('charcoal');
  panel(g,f,[.172,.045,.172],[u,base+.022,d],frame);
  panel(g,f,[.124,.497,.124],[u,base+.284,d],frame);
  panel(g,f,[.096,.124,.096],[u,base+.592,d],surface('warm-linear'));
  for (const a of [-.057,.057]) {
    panel(g,f,[.022,.127,.126],[u+a,base+.592,d],frame);
  }
  panel(g,f,[.156,.038,.156],[u,base+.667,d],surface('bronze-edging'));
}
