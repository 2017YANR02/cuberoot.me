import * as THREE from 'three';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { bundBank, bundCanopyZone, bundDeckY, bundFinanceNorth, bundOpenings, bundTunnelSteps, bundWestX } from './space-bund-promenade-grade';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
export type Planting = {
  roots: Mat; boxwood: Mat; leaf: Mat; shoot: Mat; bark: Mat; crown: Mat; rose: Mat; blush: Mat;
};

// All panels share the stationing of the promenade. Follow every change of
// direction, including those within one 15 m panel. Positive depth faces
// the low square. The strip visible from above is inside the parapet.
export function westEdge([x,z]: Point, from: number, to: number, y: number) {
  const line = [from, ...bundBank.map(p => p[1]).filter(v => from < v && v < to), to];
  const station = [0];
  for (let i=1;i<line.length;i++) {
    const a=line[i-1], b=line[i];
    station.push(station[i-1]+Math.hypot(b-a,bundWestX(b)-bundWestX(a)));
  }
  const face: Face = (s,h,d=0) => {
    let i=1;
    while (i<line.length-1 && s>station[i]) i++;
    const q=(s-station[i-1])/(station[i]-station[i-1]);
    const v=line[i-1]+(line[i]-line[i-1])*q;
    return [bundWestX(v)-x-d,y+h,v-z];
  };
  return { face, station, span: station[station.length-1] };
}

// Index the planted skin before computing normals. Wavy ribbons keep
// their physical UVs as the planting turns a corner or changes width.
export function plantedSkin(g: CityGeometry, m: Mat, n: number, rows: number,
  sample: (u:number,j:number) => [Vec3, number, number]) {
  const xyz: number[]=[], uv: number[]=[], indices: number[]=[];
  for (let i=0;i<=n;i++) for (let j=0;j<=rows;j++) {
    const [point,s,h]=sample(i/n,j);
    xyz.push(...point);
    uv.push(s,h);
    if (i<n && j<rows) {
      const a=i*(rows+1)+j, b=a+rows+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  g.add(mesh,m);
}

// Tiny folded leaves and loose petals sit above the planted skin. Batch
// them here instead of allocating a separate mesh for every leaf blade.
export function sprays(g: CityGeometry) {
  const sheets=new Map<Mat,{ xyz: number[]; normals: number[] }>();
  const p=new THREE.Vector3(), q=p.clone();
  const faceNormal=(a:Vec3,b:Vec3,c:Vec3)=>p.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    .cross(q.set(c[0]-a[0],c[1]-a[1],c[2]-a[2])).normalize();
  function triangle(m: Mat, a: Vec3,b: Vec3,c: Vec3, normals?: [Vec3, Vec3, Vec3]) {
    let sheet=sheets.get(m);
    if (!sheet) { sheet={xyz:[],normals:[]}; sheets.set(m,sheet); }
    sheet.xyz.push(...a,...b,...c);
    if (normals) sheet.normals.push(...normals[0],...normals[1],...normals[2]);
    else {
      const n=faceNormal(a,b,c);
      for (let i=0;i<3;i++) sheet.normals.push(n.x,n.y,n.z);
    }
  }
  // Smooth each tepal across its pink base and white tip but leave a
  // crease where adjacent petals overlap.
  function tepal(centre:Vec3, rim:Vec3[], base:Mat, ivory:Mat) {
    const count=rim.length;
    const normals=rim.map((v,i)=>faceNormal(centre,v,rim[(i+1)%count]).clone());
    const axis=normals.reduce((sum,n)=>sum.add(n),new THREE.Vector3()).normalize().toArray();
    const edge=normals.map((n,i)=>n.clone().add(normals[(i+count-1)%count]).normalize().toArray());
    for (let i=0;i<count;++i) {
      const j=(i+1)%count;
      triangle(i===0||j===0?base:ivory,centre,rim[i],rim[j],[axis,edge[i],edge[j]]);
    }
  }
  function flush() {
    for (const [m,{xyz,normals}] of sheets) {
      const uv: number[]=[];
      for (let i=0;i<xyz.length;i+=9) uv.push(.5,0,0,.87,1,1);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      g.add(geo,m);
    }
    sheets.clear();
  }
  return { triangle, tepal, flush };
}

export type Sprays = ReturnType<typeof sprays>;

export function shrub(g: CityGeometry, m: Mat, centre: Vec3, size: Vec3, turn: number) {
  const tuft=new THREE.IcosahedronGeometry(1,0);
  const p=tuft.getAttribute('position'), n=tuft.getAttribute('normal'), uv=tuft.getAttribute('uv');
  tuft.rotateX(.447*Math.sin(turn)).rotateZ(.615*Math.cos(turn*.743));
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.093*Math.sin(7.12*x-4.38*y+5.26*z+turn);
    p.setXYZ(i,x*r,y*r,z*r);
  }
  tuft.scale(...size).rotateY(turn);
  // Project each face on its dominant plane. A global vertical projection
  // would smear the leaves on the flat top and underside of each crown.
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone();
  for (let i=0;i<p.count;i+=3) {
    a.fromBufferAttribute(p,i);
    const dir=b.fromBufferAttribute(p,i+1).sub(a).cross(c.fromBufferAttribute(p,i+2).sub(a));
    const ax=Math.abs(dir.x),ay=Math.abs(dir.y),az=Math.abs(dir.z);
    for (let j=i;j<i+3;++j) {
      const v=a.fromBufferAttribute(p,j);
      const u=ax>az?v.z:v.x;
      const h=ay<=Math.max(ax,az)?v.y:ax>az?v.x:v.z;
      uv.setXY(j,u+centre[2],h+1.33);
      v.normalize();
      n.setXYZ(j,v.x,v.y,v.z);
    }
  }
  g.add(tuft,m,centre);
}

// The branches taper from a crooked shared trunk. Both inner and outer
// leaves have real volume at pedestrian eye level, including the underside
// seen from the two plazas.
function myrtle(g: CityGeometry, origin: Vec3, height: number, radius: number,
  m: Planting, parts: Sprays, random: () => number) {
  const [x,y,z]=origin, turn=random()*Math.PI*2;
  const round=(a:Vec3,b:Vec3,root:number,tip:number)=>{
    const p=new THREE.Vector3(...a), q=new THREE.Vector3(...b);
    const axis=q.clone().sub(p);
    const stem=new THREE.CylinderGeometry(tip,root,axis.length()+.037,root>.04?6:4,1,true);
    const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
    g.add(stem,m.bark,p.add(q).multiplyScalar(.5).toArray(),rotation);
  };
  const fork: Vec3=[x+.051*Math.sin(turn),y+.705+random()*.327,z-.081*Math.cos(turn)];
  round([x,y+.005,z],fork,.069,.042);
  const inFlower=random()>.43;
  const arms=random()>.4?4:3;
  for (let i=0;i<arms;i++) {
    const a=turn+i*Math.PI*2/arms+random()*.31;
    const dx=Math.cos(a)*radius*.801, dz=Math.sin(a)*radius;
    const base=height+random()*.432-.184;
    const elbow: Vec3=[x+dx*.326+.113*Math.sin(a),y+base*(.63+.095*Math.sin(a*2.61)),z+dz*.287-.125*Math.cos(a)];
    const centre: Vec3=[x+dx*.469,y+base,z+dz*.492];
    round(fork,elbow,.036,.029);
    round(elbow,centre,.032,.014);
    const outer: Vec3=[x+dx*.808,y+base-.018+random()*.299,z+dz*.795];
    const spur: Vec3=[elbow[0]*.704+centre[0]*.296,elbow[1]*.704+centre[1]*.296,elbow[2]*.704+centre[2]*.296];
    round(spur,outer,.018,.009);
    const r=radius*(.421+random()*.183);
    shrub(g,m.crown,centre,[r*.933,r*.718,r*1.084],a);
    shrub(g,m.crown,outer,[r*.617,r*.54,r*.68],a+.749);
    for (let j=0;j<4;j++) {
      const b=a+j*1.52-.438, c=Math.cos(b),s=Math.sin(b);
      const [u,h,v]=outer;
      const peak: Vec3=[u+c*r*.634,h+r*(.218+random()*.225),v+s*r*.604];
      const base: Vec3=[u+c*r*.418,h+r*.123,v+s*r*.352];
      const leaf=random()>.7?m.shoot:m.leaf;
      for (const sign of [-1,1]) {
        parts.triangle(leaf,base,[u+c*r*.551-s*sign*.033,h+r*.248,v+s*r*.532+c*sign*.029],peak);
      }
    }
    if (inFlower && random()>.27) {
      // A small, branching flower panicle rises from the fringe.
      const tip: Vec3=[outer[0]+dx*.091,outer[1]+.563*r,outer[2]+dz*.091];
      for (let k=0;k<8;k++) {
        const angle=a+2.4*k, s=Math.sin(angle), t=Math.cos(angle);
        const h=tip[1]-.021*k;
        const p: Vec3=[tip[0],h-.071,tip[2]];
        parts.triangle(k===1?m.blush:m.rose,p,
          [tip[0]+.065*t,h+.027,tip[2]+.072*s],[tip[0]-.057*s,h-.013,tip[2]+.041*t]);
      }
    }
  }
}

// The financial plaza's north ramp divides the stations. Trim the bed, shrubs
// and their crowns back at actual stairs, leaving no projecting end twigs.
export function promenadeGarden(g: CityGeometry, anchor: Point, sector: 0|1,
  m: Planting, parts: Sprays, random: () => number) {
  const start=sector===0?bundTunnelSteps[1]:bundFinanceNorth[1];
  const end=sector===0?bundFinanceNorth[0]:2000;
  const ranges: Point[]=[];
  let cursor=start;
  for (const [a,b] of bundOpenings) {
    if (b<=start || a>=end) continue;
    if (cursor<a) ranges.push([cursor,a]);
    cursor=b;
  }
  if (cursor<end) ranges.push([cursor,end]);
  for (const [a,b] of ranges) {
    if (b-a<1.5) continue;
    const {face,station,span}=westEdge(anchor,a+.34,b-.34,bundDeckY(a));
    const line=(y:number,d:number)=>station.map(s=>face(s,y,d));
    // A narrow dark soil reveal sits alongside the promenade's boardwalk.
    ribbon(g,line(.012,-.795),line(.012,-.185),m.roots);
    const count=Math.ceil(span/.43);
    const profile=[
      [-.254,.02,0],[-.218,.564,.547],[-.319,.912,.897],
      [-.626,.895,1.22],[-.758,.683,1.46],[-.779,.052,2.094],
    ];
    const crownHeight=(s:number)=>.95+.095*Math.sin(s*1.91)+.061*Math.sin(s*3.667);
    plantedSkin(g,m.boxwood,count,profile.length-1,(u,j)=>{
      const s=u*span, [d,y,arc]=profile[j];
      const edge=u===0||u===1;
      const h=y*crownHeight(s)*(edge?1:.935+.133*random());
      return [face(s,h,d+(edge?0:(random()-.5)*(j===5?.012:.042))),s,arc];
    });
    for (const side of [0,1]) {
      const v=side?span:0, seq=side?profile.slice().reverse():profile;
      const centre=face(v,.285,-.499);
      for (let j=0;j<seq.length;j++) {
        const [d,y]=seq[j], [d1,y1]=seq[(j+1)%seq.length];
        parts.triangle(m.leaf,centre,face(v,y*crownHeight(v),d),face(v,y1*crownHeight(v),d1));
      }
    }
    for (let i=0;i<Math.floor(span*3.44);i++) {
      const s=(i+random())/3.44;
      const d=-.303-random()*.374, h=crownHeight(s)*(.803+.077*random());
      for (const sign of [-1,1]) {
        const shift=sign*(.033+random()*.044), tip=h+.066+random()*.067;
        const base=face(s,h,d), end=face(s+shift,tip,d+sign*.071);
        const mid=face(s+shift*.2,tip-.057,d+sign*.036), edge=face(s+shift,tip-.077,d+sign*.016);
        const color=random()>.68?m.shoot:m.leaf;
        parts.triangle(color,base,edge,mid);
        parts.triangle(color,mid,edge,end);
      }
    }
    // The clipped crape myrtles are closer together above the two floral
    // screens. Their trunks stay entirely within the narrow planting bed.
    for (let s=2.05;s<span-2.05;) {
      const z=face(s,0)[2]+anchor[1];
      const plaza=z<1436 || (z>1628 && z<1822);
      const h=plaza?2.016+random()*.531:1.992+random()*.497;
      const radius=plaza?1.173+random()*.424:.891+random()*.326;
      const at=face(s,.017,-.484+(random()-.5)*.117);
      if (z<bundCanopyZone[0]-2 || z>bundCanopyZone[1]+2) myrtle(g,at,h,radius,m,parts,random);
      // Vary the pitch without making trunk positions depend on foliage detail.
      const offset=Math.sin(z*.726);
      s+=plaza?4.295+.438*offset:10.18+1.975*offset;
    }
  }
}
