import * as THREE from 'three';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// Emit one continuous buffer per block. Avoid allocating, transforming and
// merging an ExtrudeGeometry for every distant building in the city.
export class Footprints {
  private positions:number[]=[];
  private buildings:number[]=[];

  add(p:ShanghaiPolygon) {
    const building=p.kind==='building';
    const top=building ? p.height!-.65 : -.75;
    const base=building ? p.minHeight!-.65 : -.75;
    const coords=this.positions, start=coords.length;
    const ring=(points:[number,number][])=>points.map(([x,z])=>new THREE.Vector2(x,z));
    const outer=ring(p.points),holes=(p.holes??[]).map(ring);
    // triangulateShape removes the closing vertex of closed rings.
    const faces=THREE.ShapeUtils.triangulateShape(outer,holes);
    const points=holes.length ? outer.concat(...holes) : outer;
    for(const [i,j,k] of faces) {
      const a=points[i],b=points[k],c=points[j];
      coords.push(a.x,top,a.y,b.x,top,b.y,c.x,top,c.y);
      if (building && base>-.65) coords.push(c.x,base,c.y,b.x,base,b.y,a.x,base,a.y);
    }
    if (!building) return;
    const walls=(path:THREE.Vector2[],hole:boolean)=>{
      const flip=THREE.ShapeUtils.isClockWise(path)!==hole;
      for(let i=0;i<path.length;i++){
        const next=(i+1)%path.length;
        const a=path[flip?next:i],b=path[flip?i:next];
        if (a.equals(b)) continue;
        coords.push(a.x,base,a.y, a.x,top,a.y, b.x,top,b.y,
          a.x,base,a.y, b.x,top,b.y, b.x,base,b.y);
      }
    };
    walls(outer,false);
    for(const hole of holes) walls(hole,true);
    const seed=[...p.id].reduce((hash,c)=>(hash*31+c.charCodeAt(0))%9973,0);
    for(let i=start;i<coords.length;i+=3)this.buildings.push(seed,top-base,base);
  }

  geometry(){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(this.positions.length/3*2),2));
    if(this.buildings.length)geometry.setAttribute('buildingData',new THREE.Float32BufferAttribute(this.buildings,3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }
}
