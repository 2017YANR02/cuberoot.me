import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { centre, lantern, pavement, pi, type Bright } from './space-shanghai-bund-bright-kit';
import type { Vec3 } from './space-state';

const levels = [
  [13.46, 4.99], [11.64, 4.53], [9.89, 4.19], [8.18, 3.94],
] as const;

// Each side of the six-sided lantern bears twin barrel vaults. At the
// arrises the two curved eaves meet at a valley above a common post.
function vaults(k: Bright, tier: number, y: number) {
  const { m } = k;
  const [r,h] = levels[tier];
  const next = levels[tier+1]?.[0] ?? 6.52;
  const n = 10;
  const arc = (i: number): Point => {
    const angle = i*pi/6;
    const a = i%2 ? Math.cos(pi/6) : 1;
    return [a*Math.cos(angle),a*Math.sin(angle)];
  };
  for (let j=0;j<12;j++) {
    const a = arc(j), b = arc(j+1);
    const p = (i: number, radius: number, height: number): Vec3 => {
      const t = i/n;
      return [centre[0]+radius*(a[0]+(b[0]-a[0])*t),y+height,centre[1]+radius*(a[1]+(b[1]-a[1])*t)];
    };
    const crown = (i: number) => h*(.583+.459*Math.sqrt(Math.max(0,1-(2*i/n-1)**2)));
    const post = (i: number) => crown(i)-.177;
    const lining = next-.029;
    const inner = (i: number) => Math.min(h+.053, crown(i)+.26);
    for (let i=0;i<n;i++) {
      const u = i+1;
      const lo = p(i,r,0), hi = p(i,r,post(i));
      const glass = 15*j+2, v = tier*4;
      m.blue.quad(lo,hi,p(u,r,post(u)),p(u,r,0),glass+i*.5,v,glass+u*.5,v+post(u)/1.59);
      // A blue wash over the glazing is invisible by day. Keep the posts
      // and radial frames outside the wash to read at night from Pudong.
      m.wash.quad(p(i,r+.023,.076),p(i,r+.023,post(i)),p(u,r+.023,post(u)),p(u,r+.023,.076));
      const e = r+.395;
      m.shadow.quad(hi,p(i,e,post(i)-.069),p(u,e,post(u)-.069),p(u,r,post(u)));
      m.spire.quad(p(i,e,post(i)-.069),p(i,e,crown(i)+.184),
        p(u,e,crown(u)+.184),p(u,e,post(u)-.069));
      m.ice.quad(p(i,e+.012,post(i)+.017),p(i,e+.012,crown(i)+.131),
        p(u,e+.012,crown(u)+.131),p(u,e+.012,post(u)+.017));
      m.spire.quad(p(i,e,crown(i)+.184),p(i,lining,inner(i)),p(u,lining,inner(u)),p(u,e,crown(u)+.184));
      if (i%2===0) {
        const w = i===0 ? .121 : .064;
        m.bronze.strut(p(i,r+.057,0),p(i,r+.057,post(i)),w);
        m.bronze.strut(p(i,e+.042,crown(i)+.211),p(i,lining,inner(i)+.029),.048);
      }
    }
    if (j%2===0) {
      // Narrow upward beams follow the centre of every other window.
      m.ice.quad(p(4,r+.037,.178),p(4,r+.037,h*.821),p(5,r+.037,h*.831),p(5,r+.037,.178));
    }
    for (const rail of [.055,.309,.537]) {
      m.bronze.strut(p(0,r+.062,h*rail),p(n,r+.062,h*rail),rail===.055?.104:.053);
    }
    // A darker lining closes the low part of the valley against the
    // glazing of the next tier. It follows the vault profile at both ends.
    for (let i=0;i<n;i++) {
      const a = inner(i), b = inner(i+1);
      m.shadow.quad(p(i,lining,a),p(i,lining,h+.114),p(i+1,lining,h+.114),p(i+1,lining,b));
    }
    if (j%2===0) {
      m.silver.strut(p(0,r+.14,-.165),p(0,r+.14,post(0)),.119,6);
      m.ice.strut(p(0,r+.219,.428),p(0,r+.219,post(0)-.079),.043);
    }
  }
}

function bud(k: Bright, y: number) {
  const {m} = k;
  const p = (i: number, r: number, h: number): Vec3 => {
    const t = pi*i/12;
    return [centre[0]+r*Math.cos(t),y+h,centre[1]+r*Math.sin(t)];
  };
  // Twelve pointed leaves alternate between metal and blue glass. The
  // small facets lift from a hexagon at the foot to the round finial.
  for (let i=0;i<24;i++) {
    const rad = (n: number) => 6.52*Math.cos(pi/6)/Math.cos((n%4-2)*pi/12);
    const a = p(i,rad(i),-.09), b = p(i+1,rad(i+1),-.09);
    const c = p(i,5.231,i%2 ? 1.03 : 2.197), d = p(i+1,5.231,i%2 ? 2.197 : 1.03);
    const e = p(i,3.185,4.178), f = p(i+1,3.185,4.178);
    const g = p(i,1.023,5.533), h = p(i+1,1.023,5.533);
    m.blue.quad(a,c,d,b,2*i,0,2*i+1,1);
    m.wash.quad(p(i,rad(i)+.021,-.031),p(i,5.264,i%2 ? 1.036 : 2.206),
      p(i+1,5.264,i%2 ? 2.206 : 1.036),p(i+1,rad(i+1)+.021,-.031));
    const metal = i%4===1 || i%4===2;
    const face = metal ? m.spire : m.blue;
    face.quad(c,e,f,d);
    if (!metal) {
      m.wash.quad(p(i,5.269,i%2 ? 1.031 : 2.197),p(i,3.212,4.2),
        p(i+1,3.212,4.2),p(i+1,5.269,i%2 ? 2.197 : 1.031));
    }
    m.spire.quad(e,g,h,f);
    m.bronze.chain([a,c,e,g],.076);
    m.silver.strut(c,d,.095);
    if (i%2===0) m.ice.strut(p(i,5.307,2.23),p(i,3.22,4.23),.079);
  }
}

export function brightCrown(k: Bright) {
  const { g, m, drum } = k;
  let y = lantern+.027;
  for (const [i,level] of levels.entries()) {
    vaults(k,i,y);
    y += level[1];
  }
  bud(k,y);
  const [x,z] = centre;
  const top = pavement+150;
  // The bead is a stack of horizontal ribs following the ovoid silhouette.
  const lathe = (profile: Plan) => {
    g.add(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),24),m.spire.material,[x,0,z]);
  };
  const orb = top-14.18;
  const profile: Plan = [[1.061,y+5.479],[.791,orb-1.224]];
  for (let j=-4;j<=4;j++) {
    const r = 1.388*Math.sqrt(1-(j*.185)**2), h = orb+j*.252;
    profile.push([r-.103,h-.088],[r,h-.035],[r,h+.053],[r-.096,h+.088]);
    g.add(new THREE.CylinderGeometry(r+.022,r+.022,.086,24,1,true),m.ice.material,[x,h+.012,z]);
  }
  profile.push([.635,orb+1.226],[.524,orb+1.339],[.486,orb+3.53],[.179,top-2.398],
    [.126,top-1.395],[.069,top-.829],[.022,top]);
  lathe(profile);
  for (let i=0;i<3;i++) drum(m.bronze,[x,orb+1.641+.489*i,z],.614,.101,.614,18);
  const start=orb+1.352, end=top-1.484;
  drum(m.wash,[x,(start+end)/2,z],.172,end-start,.659,16);
  g.add(new THREE.SphereGeometry(.214,10,6),m.spire.material,[x,top-1.328,z]);
  g.add(new THREE.SphereGeometry(.25,10,6),m.ice.material,[x,top-1.328,z]);
  drum(m.ice,[x,top-.445,z],.046,.886,.089,10);
}
