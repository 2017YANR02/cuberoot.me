import { Quaternion, Vector3 } from 'three';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { axis, TAU, polar, foyer, type LowerKit } from './space-shanghai-pearl-base-kit';

// The 72-gon profile is faceted along both parallels and meridians. Solving
// against the ideal sphere here would leave daylight at the lower rows.
function shellRadius(y: number, bearing: number, upper: boolean) {
  const from = upper ? 103 : 68.02, to = upper ? 117.98 : 85;
  const rows = upper ? 12 : 14, step = (to-from)/rows;
  const row = Math.max(0,Math.min(rows-1,Math.floor((y-from)/step)));
  const base = from + row*step;
  const r = (h: number) => Math.sqrt(625-(h-93)**2);
  const radius = r(base)+(r(base+step)-r(base))*(y-base)/step;
  const mid = (Math.floor(bearing*72/TAU)+.5)*TAU/72;
  return radius*Math.cos(TAU/144)/Math.cos(bearing-mid);
}

export function pearlJoints({m}: LowerKit) {
  function collar(azimuth: number, inclined: boolean, upper: boolean) {
    const segments = inclined ? 28 : 32;
    const radius = inclined ? 3.5 : 4.5;
    const from = new Vector3(...polar(azimuth,inclined ? 58.275 : 9.1,inclined ? 2 : 0));
    const to = new Vector3(...polar(azimuth,inclined ? 1.4 : 9.1,inclined ? 93 : 286));
    const dir = to.sub(from).normalize();
    const rotation = new Quaternion().setFromUnitVectors(new Vector3(0,1,0),dir);
    const ring: Vec3[][] = [];
    const sign = upper ? -1 : 1;
    for (let k = 0; k < segments; ++k) {
      const angle = k*TAU/segments;
      // Transport the actual section around the tube. An inclined member
      // cuts both the horizontal floor and the ball along non-circular seams.
      const n = new Vector3(Math.sin(angle),0,Math.cos(angle)).applyQuaternion(rotation);
      const at = (offset: number, y: number): Vec3 => {
        const d = radius + offset;
        const t = (y-from.y-d*n.y)/dir.y;
        return [from.x+dir.x*t+d*n.x,y,from.z+dir.z*t+d*n.z];
      };
      const section = (delta: number, off: number) => {
        let low = upper ? 103 : 68.02, high = upper ? 117.98 : 85;
        for (let i = 0; i < 19; ++i) {
          const mid = (low+high)/2, [x,,z] = at(delta,mid);
          const d = Math.hypot(x,z)-shellRadius(mid,Math.atan2(z,x),upper);
          if (sign*d > 0) low = mid;
          else high = mid;
        }
        return at(delta,(low+high)/2 + sign*off);
      };
      ring.push([
        section(-.014,-.338),section(.064,-.338),section(.064,-.151),
        section(.112,-.132),section(.281,-.064),section(.298,.041),
        at(-.021,foyer+.004),at(.091,foyer+.007),at(.091,foyer+.126),at(-.019,foyer+.162),
      ]);
    }
    const cover = (part: Members, j: number, reversed: boolean) => {
      for (let i=0; i<segments; ++i) {
        const a = ring[i], b = ring[(i+1)%segments];
        if (reversed) part.quad(b[j],a[j],a[j+1],b[j+1]);
        else part.quad(a[j],b[j],b[j+1],a[j+1]);
      }
    };
    cover(m.gunmetal,0,upper);
    cover(m.nickel,1,upper);
    cover(m.seam,2,upper);
    cover(m.silver,3,upper);
    cover(m.gunmetal,4,upper);
    if (!upper) {
      cover(m.seam,6,false);
      cover(m.gunmetal,7,false);
      cover(m.nickel,8,false);
    }
  }
  for (let i = 0; i < 3; ++i) {
    const a = axis + i*TAU/3;
    collar(a,false,false);
    collar(a,false,true);
    collar(a+Math.PI,true,false);
  }
}
