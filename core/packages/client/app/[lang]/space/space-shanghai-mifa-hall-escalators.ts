import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import {
  eastFoot, eastHead, gallery, upper, westFoot, westHead, type Yard, type Finish,
} from './space-shanghai-mifa-hall-kit';

export const half = 1.54;

export function axis(a: Point, b: Point) {
  const distance = Math.hypot(b[0]-a[0], b[1]-a[1]);
  const x = (b[0]-a[0])/distance, y = (b[1]-a[1])/distance;
  function plan(t: number, v: number): Point {
    return [a[0]+t*x-v*y, a[1]+t*y+v*x];
  }
  const pt = (t: number, v: number, z: number): Vec3 => [...plan(t,v),z];
  return { plan, pt, distance };
}

function escalators(k: Yard, a: Point, b: Point, lower: number, higher: number) {
  const { m, quad, beam, pipe } = k;
  const { pt, distance: d } = axis(a, b);
  const rise = higher-lower;
  const n = Math.ceil(rise/.18);
  const run = d/n;
  const level = (t: number) => lower + t/d*rise;

  // Leave the last tread 3 mm below the lip, so the top landing has no
  // coplanar patch. The stairs have real horizontal steps for BundWalk.
  const treadHeight = (rise-.003)/n;
  const body = (t: number) => lower === 0 ? Math.max(.014, level(t)-.69) : level(t)-.69;
  const start = lower === 0 ? .704*d/rise : 0;
  quad(m.mesh,pt(start,-half,body(start)),pt(start,half,body(start)),pt(d,half,body(d)),pt(d,-half,body(d)));
  if (start>0) {
    quad(m.iron,pt(0,-half,.014),pt(0,half,.014),pt(start,half,.014),pt(start,-half,.014));
  }
  if (lower>0) {
    quad(m.iron,pt(0,-half,body(0)),pt(0,-half,lower),pt(0,half,lower),pt(0,half,body(0)));
  }
  quad(m.web,pt(d,-half,body(d)),pt(d,half,body(d)),pt(d,half,higher),pt(d,-half,higher));
  for (const s of [-1,1]) {
    const edge = s*half;
    const panel = (u: number, v: number) => {
      const ring: [Vec3,Vec3,Vec3,Vec3] = [
        pt(u,edge,body(u)),pt(v,edge,body(v)),pt(v,edge,level(v)+.229),pt(u,edge,level(u)+.229),
      ];
      quad(m.mesh, ...(s<0 ? ring : ring.reverse() as typeof ring));
    };
    panel(start,d);
    if (start>0) panel(0,start);
    beam(m.zinc,pt(0,edge,lower+.206),pt(d,edge,higher+.206),.047,.065);
    beam(m.iron,pt(start,edge,body(start)+.018),pt(d,edge,body(d)+.018),.045,.081);
    for (let i=1; i<=6; i++) {
      const t = d*i/7;
      beam(m.iron,pt(t,edge+s*.017,body(t)),pt(t,edge+s*.017,level(t)+.187),.019);
    }

    const c = s*.742;
    const lo = c-.535, hi = c+.535;
    for (let i=0; i<n; i++) {
      const t = i*run, z = lower+i*treadHeight;
      // Separate reflective comb strips, painted edge and recessed tread.
      const horizontal = (mat: Finish, u: number, v: number) => {
        const h = z+treadHeight;
        quad(mat,pt(u,lo,h),pt(v,lo,h),pt(v,hi,h),pt(u,hi,h));
      };
      quad(m.iron,pt(t,lo,z),pt(t,lo,z+treadHeight),pt(t,hi,z+treadHeight),pt(t,hi,z));
      horizontal(m.safety,t,t+.023);
      horizontal(m.zinc,t+.023,t+run-.017);
      horizontal(m.iron,t+run-.017,t+run);
    }
    for (const [t,z,sign] of [[0,lower,-1],[d,higher,1]]) {
      const p = t+sign*.78;
      const u = Math.min(t,p), v = Math.max(t,p);
      quad(m.zinc,pt(u,lo,z+.006),pt(v,lo,z+.006),pt(v,hi,z+.006),pt(u,hi,z+.006));
      for (let j=-5; j<=5; j++) {
        const lateral = c+.09*j;
        beam(m.iron,pt(u,lateral,z+.009),pt(v,lateral,z+.009),.009,.004);
      }
    }
    for (const sign of [-1,1]) {
      const side = c+sign*.642;
      const at = (t: number, z: number) => pt(t,side,z);
      // Low brushed skirts cover the riser end-grain. The glass above
      // and the continuous moving handrail have their own return curves.
      beam(m.iron,at(0,lower+.091),at(d,higher+.091),.214,.327);
      quad(m.clear,at(0,lower+.24),at(d,higher+.24),at(d,higher+1.008),at(0,lower+1.008));
      beam(m.black,at(0,lower+1.046),at(d,higher+1.046),.097,.082);
      beam(m.zinc,at(0,lower+.969),at(d,higher+.969),.046,.035);
      beam(m.strip,at(0,lower+.278),at(d,higher+.278),.044,.018);
      for (const [t,h,dir] of [[0,lower,-1],[d,higher,1]]) {
        const u = t+.43*dir;
        beam(m.black,at(t,h+1.046),at(u,h+1.046),.097,.082);
        beam(m.iron,at(t,h+.138),at(u,h+.138),.213,.263);
        quad(m.clear,at(t,h+.244),at(u,h+.244),at(u,h+1.008),at(t,h+1.008));
        const arc = (angle: number) => at(u+dir*.405*Math.sin(angle),h+.641+.405*Math.cos(angle));
        for (let j=0; j<9; j++) {
          const a0 = j*Math.PI/9, a1 = (j+1)*Math.PI/9;
          beam(m.black,arc(a0),arc(a1),.093,.093);
        }
        pipe(m.zinc,at(u,h+.235),at(u,h+.378),.064);
        pipe(m.safety,at(u,h+.317),at(u,h+.354),.096);
      }
    }
  }
  // One centre cover closes the slot between the two outer skirt plates.
  beam(m.zinc,pt(0,0,lower+.238),pt(d,0,higher+.238),.131,.042);
}

export function publicEscalators(k: Yard) {
  escalators(k, westFoot, westHead, 0, upper);
  escalators(k, westFoot, westHead, upper, gallery);
  escalators(k, eastFoot, eastHead, 0, upper);
}
