import * as THREE from 'three';

// These are the original shell axes, opposite the detail site's axes.
// Coordinates refer to the mapped courtyard, not to a generic bank plan.
export function openBund12Shell(group:THREE.Group, wall:THREE.Material, pane:THREE.Material, bars:THREE.Material) {
  for (const object of group.children) {
    if (!(object instanceof THREE.Mesh)) continue;
    const mat=object.material;
    if (mat!==wall && mat!==pane && mat!==bars) continue;
    const geo=object.geometry as THREE.BufferGeometry;
    const p=geo.getAttribute('position');
    const keep:number[]=[];
    // CityGeometry has flattened each part into consecutive triangles.
    // Edit only its five east courtyard returns and the central door.
    for (let i=0; i<p.count; i+=3) {
      const x0=p.getX(i), x1=p.getX(i+1), x2=p.getX(i+2);
      const width=Math.max(Math.abs(x0),Math.abs(x1),Math.abs(x2));
      const low=Math.min(p.getY(i),p.getY(i+1),p.getY(i+2));
      const high=Math.max(p.getY(i),p.getY(i+1),p.getY(i+2));
      const near=Math.min(p.getZ(i),p.getZ(i+1),p.getZ(i+2));
      const far=Math.max(p.getZ(i),p.getZ(i+1),p.getZ(i+2));
      if (mat===wall && near>13.65 && far<19.6 && width<26.48 && low<-.64 && high>29.39) {
        for (let j=i; j<i+3; j++) if (p.getY(j)<0) p.setY(j,9.345);
      }
      if (width<1.71 && near>.41 && far<.61) {
        if (mat===bars && high<3.805 && (low<3.75 || (near<.441 && far>.539 && Math.abs(high-3.8)<.0001))) continue;
        if (mat===pane && low<3.79) {
          // Collapse the two rectangular jambs to their spring points.
          // Preserve the fan and any triangles spanning its curved edge.
          for (let j=i; j<i+3; j++) if (p.getY(j)<3.79) p.setY(j,3.8);
          let collapsed=false;
          for (let j=0;j<3;j++) {
            const a=i+j, b=i+(j+1)%3;
            if (Math.abs(p.getX(a)-p.getX(b))+Math.abs(p.getY(a)-p.getY(b))<.00001) collapsed=true;
          }
          if (collapsed) continue;
        }
      }
      keep.push(i,i+1,i+2);
    }
    if (keep.length!==p.count) geo.setIndex(keep);
  }
  return group;
}

// The two old bronze leaves turn around their *own* cast hinges. The
// 27 mm toe allowance and shallow top rebate clear the threshold and lintel.
export function swingBund12Door(part:THREE.BufferGeometry, side:number) {
  const pivot=1.498*side;
  return part.translate(-pivot,-.272,.102).scale(1,.981,1)
    .rotateY(side*1.436).translate(pivot,.299,-.102);
}
