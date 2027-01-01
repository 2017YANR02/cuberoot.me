import type { Plan, Point } from './space-shanghai-block';

export type Paving = { addPaving(points: Plan, elevation: (x:number,z:number) => number): unknown };

// Shared edges of two consecutive flights have different subdivisions.
// Two independent point-in-polygon tests can both reject the seam exactly.
// Extend only the collision surface by a millimetre and take the higher side.
export function pavingJoint(plan: Plan): Plan {
  const turn = plan.reduce((sum,[x,z],i)=>{
    const [u,v] = plan[(i+1)%plan.length];
    return sum+x*v-z*u;
  },0);
  const outward = (i: number): Point => {
    const [x,z] = plan[i], [u,v] = plan[(i+1)%plan.length];
    const s = Math.sign(turn)/Math.hypot(u-x,v-z);
    return [(v-z)*s,(x-u)*s];
  };
  return plan.map(([x,z],i)=>{
    const [u,v] = outward((i+plan.length-1)%plan.length), [a,b] = outward(i);
    const d = .001/Math.max(.16,1+u*a+v*b);
    return [x+(u+a)*d,z+(v+b)*d];
  });
}
