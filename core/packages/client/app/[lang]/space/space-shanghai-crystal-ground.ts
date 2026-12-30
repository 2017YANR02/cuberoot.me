import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { inside } from './space-shanghai-sightlines';
import courts from './space-shanghai-crystal-ground.json';

type Pave = (points:ShanghaiPolygon['points'], surface:(x:number,z:number)=>number) => void;

// Full-resolution forecourt top faces and basal rings from the three
// Crystal Plaza batches. Never infer a trunk from leaves or a floor from
// a simplified streaming mesh. Coordinates are world metres, Y up.
export function paveCrystalForecourt(polygons:readonly ShanghaiPolygon[], pave:Pave,
  indexLand:(p:ShanghaiPolygon)=>void) {
  for (const {id,anchor,patches,trunks} of courts) {
    const lot=polygons.find(p=>p.id===id && p.kind==='building' && inside(p,anchor[0],anchor[1]));
    if (!lot) continue;
    const trees=trunks.map((ring,i):ShanghaiPolygon=>({
      id:id+'/trunk/'+i,kind:'building',points:ring.map(([x,z])=>[x,z]),
    }));
    trees.forEach(indexLand);
    for (const {points,faces,rim} of patches) {
      const xs=points.map(p=>p[0]), zs=points.map(p=>p[2]);
      const left=Math.min(...xs)-1, right=Math.max(...xs)+1;
      const near=Math.min(...zs)-1, far=Math.max(...zs)+1;
      const planes=faces.map(([i,j,k])=>{
        const [x,y,z]=points[i], [bx,by,bz]=points[j], [cx,cy,cz]=points[k];
        const dx=bx-x, dz=bz-z, ex=cx-x, ez=cz-z;
        return {x,y,z,dx,dz,ex,ez,dy:by-y,ey:cy-y,inv:1/(dx*ez-dz*ex)};
      });
      pave([[left,near],[right,far]],(x,z)=>{
        if (x<left || x>right || z<near || z>far) return -Infinity;
        // Deck priority must never turn the lobby or a tree into a path.
        if (inside(lot,x,z) || trees.some(tree=>inside(tree,x,z))) return -Infinity;
        let top=-Infinity;
        for (const p of planes) {
          const dx=x-p.x, dz=z-p.z;
          const u=(dx*p.ez-dz*p.ex)*p.inv, v=(dz*p.dx-dx*p.dz)*p.inv;
          if (u>=-1e-7 && v>=-1e-7 && u+v<=1.0000001) top=Math.max(top,p.y+u*p.dy+v*p.ey);
        }
        if (top!==-Infinity) return top;
        // Visible root/1 is at -0.9985 around the curb. Join it to the
        // unsurveyed -0.73 terrain over the outer metre, clear of roads.
        let distance2=1;
        for (const [i,j] of rim) {
          const [ax,,az]=points[i], [bx,,bz]=points[j];
          const dx=bx-ax, dz=bz-az;
          const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
          distance2=Math.min(distance2,(x-ax-t*dx)**2+(z-az-t*dz)**2);
        }
        return distance2<1 ? -.9985+.2685*Math.sqrt(distance2) : -Infinity;
      });
    }
  }
}
