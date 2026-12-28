import * as THREE from 'three';
import type { Face, Plan, Point } from './space-shanghai-block';
import { arc, floor, galleryLength, horizontal, pair, series, type House, type Mat } from './space-bund-fenghua-kit';

// An interpretation in coloured triangles of the 4 x 25 m garden mural
// photographed in 2022. The warm opening reflects into a dark pool. Draw
// adjoining facets on one surface, with no image or texture dependency.
function garden(h: House) {
  const {g,gallery:f,m,skin,strip}=h;
  const z=-galleryLength+.006;
  const paint=new Map<Mat,number[]>();
  const tri=(a:Point,b:Point,c:Point,mat:Mat)=>{
    let batch=paint.get(mat);
    if (!batch) paint.set(mat,batch=[]);
    for (const [x,y] of [a,b,c]) batch.push(...f(x,y+floor,z));
  };
  const noise=(x:number,y:number)=>{
    const v=Math.sin(54.36*x + 137.91*y)*8937.538;
    return v-Math.floor(v);
  };
  const sample=(x:number,y:number)=>{
    const n=noise(x,y), wave=.37*Math.cos(2.62*x+1.413*y)+.25*Math.sin(5.5*x-2.1*y);
    const v=y+wave+(n-.5)*1.21;
    if (v>18.6+2.8*Math.abs(x)) return m.azure;
    if (v>15.6+x) return n>.65?m.azure:m.blue;
    if (v>12.71-x) return n>.81?m.leaf:n>.22?m.green:m.blue;
    if (v>10.35+.771*x) return n>.77?m.cream:n>.46?m.ochre:m.leaf;
    const edge=Math.abs(x+.088*Math.cos(4*y))+.125*(n-.5);
    if (v<2.6) return n>.91 ? m.blue:m.green;
    if (v<4.9) return edge<.53 ? n>.35?m.stone:m.trim : n>.74?m.leaf:m.green;
    if (edge<.596 && v<7.929) return n>.4?m.trim:m.cream;
    if (edge<.632 && v<9.277) return n>.49?m.blue:m.azure;
    if (v>8.6 && edge<1.13) return n>.73?m.green:m.ink;
    return n>.933?m.ochre:n>.752?m.leaf:n>.28?m.green:m.ink;
  };
  const nx=18,ny=56;
  const lattice: Point[][]=series(ny+1).map(j=>series(nx+1).map((i):Point=>[
    -2+4*(i+(i&&i<nx ? .462*(noise(i,j)-.5):0))/nx,
    25*(j+(j&&j<ny ? .46*(noise(j,i+1)-.5):0))/ny,
  ]));
  for (let j=0;j<ny;j++) for (let i=0;i<nx;i++) {
    const [a,b]=lattice[j].slice(i,i+2), [d,c]=lattice[j+1].slice(i,i+2);
    tri(a,b,c,sample(b[0],b[1]));
    tri(c,d,a,sample(d[0],d[1]));
  }
  for (const [mat,xyz] of paint) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    const uv:number[]=[];
    for (let i=0;i<xyz.length;i+=3) uv.push(xyz[i],xyz[i+1]);
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    g.add(geo,mat);
  }
  for (const s of pair) {
    for (const i of series(5)) {
      const x=s*(.688+.253*i);
      strip(f,[[x,3.92],[x+.06,6.14],[x-.061,8.31],[x+s*.115,10.392]],
        z+.013*i+.008,i===0 ? .104 : .035,m.ink);
    }
    skin(f,[[0,23.73],[s*.147,24.069],[s*.646,24.172],[s*.286,23.97],
      [s*.212,23.782],[s*.057,23.642],[s*.054,23.334]],z+.012,m.white);
  }
  strip(f,arc(0,8.033,.706,1.403,15),z+.028,.135,m.ink);
  strip(f,arc(0,8.033,.591,1.273,15),z+.023,.052,m.stone);
  for (const i of series(42)) {
    const x=1.639*(2*noise(i,2)-1), y=1.298+3.446*noise(i,8), span=.041+.281*noise(i,1);
    skin(f,[[x-span,y],[x+.098,y+.039],[x+span,y],[x-.082,y-.023]],
      z+.054+i*.0016,i%4===0?m.ochre:i%4===1?m.cream:m.blue);
  }
}

function mosaic(h: House, floorFace: Face, centre: number, length: number) {
  const {pane,skin,m}=h;
  const z=floor+.004, half=length/2;
  for (const [r,t,w] of [[1.59,0,.027],[1.316,.268,.025],[1.233,.35,.016]]) {
    for (const s of pair) {
      pane(floorFace,s*r,centre,z,w,length-t*2,m.ink);
      pane(floorFace,0,centre+s*(half-t),z,2*r+w,w,m.ink);
    }
  }
  const blossom=(x: number, y: number, r: number, small = false)=>{
    const petals: Plan=series(small?8:24).map(i=>{
      const a=i*Math.PI/(small ? 4 : 12);
      const radius=small ? (i%2 ? .31 : 1) : i%6===0 ? .266 : i%2 ? .747 : 1;
      return [x+r*radius*Math.cos(a),y+r*radius*Math.sin(a)];
    });
    skin(floorFace,petals,z+.0008,m.ink);
  };
  for (const i of series(5)) {
    const y=centre+(i-2)*(length-.996)/6;
    if (i%2===0) for (const s of pair) blossom(.537*s,y,.184);
    else blossom(0,y,.199);
  }
  for (const s of pair) {
    const n=Math.round(length/.39);
    for (const i of series(n)) blossom(1.446*s,centre+(i+.5-n/2)*(length-.118)/n,.113,true);
    for (const i of series(7)) blossom((i-3)*.373,centre+s*(half-.133),.092,true);
  }
}

export function artwork(h: House) {
  garden(h);
  const ground=horizontal(h.gallery);
  for (const d of [4.179,12.179,20.179,28.179,36.179]) mosaic(h,ground,d,5.65);
  const lobby=horizontal(h.axis);
  for (const d of [4.827,21.462]) mosaic(h,lobby,d,5.567);
  for (const s of pair) {
    h.pane(ground,1.934*s,19.975,floor+.003,.108,39.905,h.m.ink);
    h.pane(lobby,3.035*s,15.169,floor+.003,.096,27.834,h.m.ink);
  }
}
