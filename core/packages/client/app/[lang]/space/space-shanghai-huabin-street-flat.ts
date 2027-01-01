import { ShapeUtils, Vector2 } from 'three';
import { corners, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// Cut differently coloured inlays directly out of the same walking plane.
// Clean the collinear vertices before indexing the triangulation.
export function streetPlane(p:Plot,k:string,height:number,outline:Plan,...holes:Plan[]) {
  const up=([x,z]:Point):Vec3=>[x,height,z];
  const vec=(line:Plan)=>line.map(a=>new Vector2(...a));
  const boundary=corners(outline),cuts=holes.map(corners);
  const points=[...boundary,...cuts.flat()];
  for(const [a,b,c] of ShapeUtils.triangulateShape(vec(boundary),cuts.map(vec))){
    p.tri(k,up(points[a]),up(points[c]),up(points[b]));
  }
}
