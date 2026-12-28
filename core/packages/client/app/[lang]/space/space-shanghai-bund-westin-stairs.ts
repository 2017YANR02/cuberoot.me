import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, pi, type Westin } from './space-shanghai-bund-westin-kit';

type Path = (t: number, side: number) => Point;
const at = (p: Point, y: number): Vec3 => [p[0],y,p[1]];

// Paired quarter turns meet on a suspended cross landing. A single wide
// return flight then arrives at the gallery above the entrance. Mirroring
// only the plan and keeping the tread tops upwards matters for walking.
function flight(k: Westin, path: Path, base: number, central: boolean, tier: number) {
  const { m } = k;
  const count=15, rise=2.5/count;
  const rails = (step: number, s: number, h: number) =>
    at(path(step/count,s),base+rise*step+h);
  for (let i=0;i<count;i++) {
    const a=rails(i,-1,rise), b=rails(i,1,rise);
    const c=rails(i+1,1,0), d=rails(i+1,-1,0);
    const up=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]);
    if (up>0) m.glass.quad(a,b,c,d);
    else m.glass.quad(b,a,d,c);
    const colour=tier===2 ? m.lilac : tier===1 && central ? m.white : m.aqua;
    colour.strut([a[0],a[1]-.029,a[2]],[b[0],b[1]-.029,b[2]],.061,4,.058);
    m.bronze.strut([c[0],c[1]-.053,c[2]],[d[0],d[1]-.053,d[2]],.069,4,.083);
    for (const s of both) {
      m.glass.quad(rails(i,s,.036),rails(i,s,1.084),rails(i+1,s,1.084),rails(i+1,s,.036));
      m.steel.strut(rails(i,s,1.096),rails(i+1,s,1.096),.059);
      m.bronze.strut(rails(i,s,-.053),rails(i+1,s,-.053),.093,4,.154);
      if (i%5===0) m.steel.strut(rails(i,s,.015),rails(i,s,1.093),.044);
    }
    if (central) {
      for (const s of both) m.bronze.strut(rails(i,s*.36,-.077),rails(i+1,s*.36,-.077),.113,4,.19);
    }
  }
}

export function heavenlyStairs(k: Westin) {
  const { m, box }=k;
  for (let j=0;j<3;j++) {
    const y=j*5;
    for (const d of both) {
      flight(k,(t,s)=>{
        const a=t*pi/2, r=5.55+s;
        return [-10+r*Math.sin(a),d*(3.45+r*Math.cos(a))];
      },y,false,j);
      const a=3.45*d,b=2.21*d;
      m.glass.quad([-5.55,y+2.5,a],[-5.55,y+3.579,a],[-5.55,y+3.579,b],[-5.55,y+2.5,b]);
      box(m.steel,-5.55,y+3.596,d*2.83,.061,.06,1.248);
      box(m.steel,-5.55,y+3.028,b,.053,1.161,.053);
    }
    const h=y+2.5;
    m.glass.quad([-5.55,h,-3.45],[-5.55,h,3.45],[-3.35,h,3.45],[-3.35,h,-3.45]);
    // Leave the landing transparent, supported on closely spaced steel
    // cross members like the steps on the two rising flights.
    for (let i=-6;i<=6;i++) {
      const z=i*.565;
      box(m.steel,-4.45,h-.082,z,2.177,.147,.107);
      if (i%2===0) box(j===2?m.lilac:m.aqua,-4.45,h-.064,z+.059,2.076,.086,.058);
    }
    for (const s of both) box(m.bronze,-4.45+s*1.069,h-.124,0,.11,.229,6.913);
    for (const z of [-3.45,-2.21,2.21,3.45]) box(m.steel,-3.344,h+.515,z,.057,1.168,.057);
    box(m.steel,-3.346,h+1.096,0,.073,.071,6.91);
    m.glass.quad([-3.35,h,-3.45],[-3.35,h+1.086,-3.45],[-3.35,h+1.086,3.45],[-3.35,h,3.45]);
    flight(k,(t,s)=>[-5.55-t*4.45,s*2.21],h,true,j);
  }
  // Slender paired hangers leave the passage below the landing open.
  for (const d of both) for (const x of [-5.57,-3.337]) {
    const z=3.387*d;
    m.steel.strut([x,2.332,z],[x,20.521,z],.058,6);
    for(const h of [2.356,7.356,12.356,20.47]) box(m.gold,x,h,z,.156,.131,.154);
  }
}
