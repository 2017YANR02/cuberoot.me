import * as THREE from 'three';
import { ribbon, type Face } from './space-shanghai-block';
import { pair, seq } from './space-bund-indochine-kit';
import { axis, type HallKit } from './space-shanghai-bund-29-hall-kit';

// Three suspension rods and a caged shallow bowl, with the small outer
// lamps on projecting ears. The five original west bowls remain in situ.
function luminaire(k: HallKit, f: Face, x: number, z: number, west = false) {
  const { g, m, place, box } = k;
  const y = west ? 6.9 : 6.965;
  const soffit = Math.abs(x)<3 ? 7.6285 : 7.5805;
  const radius = west ? .373 : .313;
  const end = (a:number, r:number, h:number) => f(x+r*Math.sin(a),h,z+r*Math.cos(a));
  place(f,new THREE.CylinderGeometry(.087,.055,.076,8),[x,soffit-.036,z],m.brass);
  if (!west) {
    place(f,new THREE.CylinderGeometry(radius,.041,.197,8),[x,y-.13,z],m.opal);
    place(f,new THREE.CylinderGeometry(radius+.022,radius+.015,.087,8),[x,y,z],m.bronze);
    place(f,new THREE.CylinderGeometry(.042,.026,.067,6),[x,y-.243,z],m.brass);
  }
  for (const i of seq(3)) {
    const angle=i*2*Math.PI/3;
    g.beam(end(angle,.026,soffit-.024),end(angle,radius*.861,y+.009),.012,m.bronze);
  }
  for (const i of seq(4)) {
    const angle=i*Math.PI/2;
    g.beam(f(x,y-(west ? .31 : .242),z),end(angle,radius+.016,y-.004),.015,m.bronze);
    const u=x+(radius+.059)*Math.sin(angle),d=z+(radius+.059)*Math.cos(angle);
    box(f,u,y-.012,d,i%2?.161:.108,.091,i%2?.108:.161,m.bronze);
    box(f,u,y-.068,d,.066,.024,.066,m.opal);
  }
}

// Dentils on all four edges of the coffer. The back and top of each
// tooth sit inside the stepped moulding, leaving four exposed faces.
function dentils(k: HallKit, f: Face, x: number, z: number, w: number, d: number) {
  const { g,m }=k;
  const vertices:number[]=[], uv:number[]=[];
  const add=(u:number,y:number,v:number)=>{
    vertices.push(...f(u,y,v));uv.push(u+y,v-y);
  };
  for (const s of pair) for (const across of [true,false]) {
    const n=across?9:8;
    const du=across?w:d,dv=across?d:w;
    // Local +b points towards the centre of the coffer.
    const a=across?s:0,b=across?0:s;
    const at=(u:number,y:number,v:number)=>add(x+a*u-b*v,y,z+b*u+a*v);
    for (const i of seq(n)) {
      const u=((i+.5)/n-.5)*(du-.23);
      const p=-dv/2+.016, q=p+.114, h=7.462, top=7.548;
      const left=u-.052, right=u+.052;
      at(left,h,p);at(right,h,p);at(left,h,q); at(left,h,q);at(right,h,p);at(right,h,q);
      at(left,h,q);at(right,h,q);at(left,top,q); at(left,top,q);at(right,h,q);at(right,top,q);
      for (const sign of pair) {
        const edge=sign>0?right:left,lo=sign>0?p:q,hi=sign>0?q:p;
        at(edge,h,lo);at(edge,top,lo);at(edge,h,hi); at(edge,h,hi);at(edge,top,lo);at(edge,top,hi);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  g.add(geo,m.flutes);
}

function coffer(k: HallKit, f: Face, x: number, z: number) {
  const { box, m }=k;
  const w=2.545,d=2.293;
  for (const s of pair) {
    // The 8 existing transverse beams have projecting bottom arrises.
    // Return the mouldings before those arrises rather than boxing them in.
    box(f,x+s*w/2,7.513,z,.121,.148,d+.048,m.cream);
    box(f,x+s*(w/2-.037),7.552,z,.156,.075,d+.031,m.flutes);
    box(f,x,7.508,z+s*d/2,w-.12,.153,.089,m.cream);
    box(f,x,7.549,z+s*(d/2-.025),w-.111,.072,.142,m.flutes);
  }
  dentils(k,f,x,z,w-.035,d-.015);
  luminaire(k,f,x,z);
}

// Keep the existing backlit cylinder and spherical ends. This is the
// continuous plaster roll at its springing, on the public side only.
function cornice(k: HallKit, f: Face) {
  const { g,m }=k;
  const rim=(r:number,h:number)=>{
    const half=(s:number)=>seq(19).map(i=>f(s*r*Math.cos(i*Math.PI/18),h,
      axis+s*(5.371+r*Math.sin(i*Math.PI/18))));
    const arc=[...half(1),...half(-1)];
    return [...arc,arc[0]];
  };
  const profile = [
    [2.936,8.035],[2.929,7.857],[2.862,7.824],[2.848,7.772],
    [2.878,7.735],[2.939,7.717],[2.942,7.649],[3.001,7.599],
    [3.053,7.61],[3.087,7.566],[3.177,7.552],[3.231,7.536],
    [3.267,7.569],[3.269,7.857],
  ];
  const curves = profile.map(([r,y])=>rim(r,y));
  for (const i of seq(curves.length-1)) {
    ribbon(g,curves[i],curves[i+1],i===4?m.brass:i%3===0?m.cream:m.flutes);
  }
}

export function ceiling(k: HallKit, f: Face) {
  const { box, m }=k;
  cornice(k,f);
  for (const side of pair) {
    for (const i of seq(7)) {
      const z=axis+(i-3)*2.754;
      for (const u of [5.793,8.565]) coffer(k,f,side*u,z);
    }
    box(f,side*7.181,7.469,axis,.192,.25,22.949,m.cream);
    box(f,side*7.181,7.319,axis,.238,.061,22.965,m.flutes);
    for (const i of seq(8)) {
      const z=axis+(i-3.5)*2.754;
      for (const u of [-.078,-.026,.026,.078])
        box(f,3.876*side+u,7.413,z,.012,.016,1.491,m.bronze);
      for (const a of pair) box(f,3.876*side,7.416,z+a*.77,.269,.022,.048,m.flutes);
    }
  }
  for (const u of [-6.071,-1.904,0,1.904,6.071]) {
    luminaire(k,f,u,-27.374,true);
    luminaire(k,f,u,-6.087);
  }
}
