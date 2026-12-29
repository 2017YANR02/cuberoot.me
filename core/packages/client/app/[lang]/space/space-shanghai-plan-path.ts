import type { Plan, Point } from './space-shanghai-block';

// Miter adjacent edges so steps and coping stones share a seam at bends.
export function offsetPoint(pts:Plan,i:number,d:number):Point {
  const p=pts[i];
  const right=(j:number):Point=>{
    const a=pts[j],b=pts[j+1],w=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return [(a[1]-b[1])/w,(b[0]-a[0])/w];
  };
  const a=right(Math.max(0,i-1)),b=right(Math.min(i,pts.length-2));
  const t=d/(1+a[0]*b[0]+a[1]*b[1]);
  return [p[0]+t*(a[0]+b[0]),p[1]+t*(a[1]+b[1])];
}
