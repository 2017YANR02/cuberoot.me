import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// No Three.js at runtime. Both the city loader and the Blender builders use
// these same axes and dimensions. +u points from the first survey point to
// the second, +v is 90 degrees clockwise on the local XZ map.
export type Axis = [Point, Point];
export function siteAxis([a, b]: Axis) {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(angle), s = Math.sin(angle);
  return (u: number, v: number): Point => [a[0] + u * c - v * s, a[1] + u * s + v * c];
}

export function localStation([a,b]:Axis) {
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),c=dx/l,s=dz/l;
  return (x:number,z:number):Point=>[(x-a[0])*c+(z-a[1])*s,(z-a[1])*c-(x-a[0])*s];
}

// Ground is drawn at -1, streets at -.64 and block() uses an origin of -.65.
// Sink the underside of each plinth just below the pavement in either frame.
export const pavementBottom = -1.063;
export const plinthBottom = pavementBottom + .65;

export function siteWriter(ground: ShanghaiPolygon[]) {
  function site(key: string, axis: Axis) {
    const at = siteAxis(axis);
    let n = 0;
    function wall(h: number, shape: Plan) {
      const points = shape.map(([u,v]) => at(u,v));
      ground.push({id: key + '/' + (++n), kind: 'building', height: h, points: [...points, points[0]]});
    }
    const block = (a: number, b: number, c: number, d: number, h: number) =>
      wall(h, [[a,b],[c,b],[c,d],[a,d]]);
    const box = (u: number, v: number, w: number, d: number, h: number) =>
      block(u-w/2,v-d/2,u+w/2,v+d/2,h);
    return { wall, block, box };
  }
  return site;
}
export type SiteWriter=ReturnType<typeof siteWriter>;
