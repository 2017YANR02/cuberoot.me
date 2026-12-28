import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { carpet, trim } from './space-shanghai-swfc-lobby-kit';
import { teaService } from './space-shanghai-swfc-lobby-tea';

// A rail of closed cross sections. Using the same first/last indices
// avoids a lighting seam on the rounded cushions and the arm returns.
function loft(sections: Vec3[][], loop: boolean) {
  const n = sections[0].length, last = sections.length-1;
  const indices: number[] = [];
  for (let i=0;i<sections.length;i++) {
    if (!loop && i===last) break;
    const next = (i+1)%sections.length;
    for (let j=0;j<n;j++) {
      const k = (j+1)%n;
      const a=i*n+j, b=i*n+k, c=next*n+k, d=next*n+j;
      indices.push(a,b,c,a,c,d);
    }
  }
  if (!loop) for (let i=1;i<n-1;i++) {
    indices.push(0,i+1,i,last*n,last*n+i,last*n+i+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(sections.flat(2),3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(sections.length*n*2),2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const rounded = (x: number, p: number) => Math.sign(x)*Math.abs(x)**p;

// Soft chamfer, welt and bowed seat. A tiny inset polygon closes each
// end of the upholstery without a zero-radius ring at either pole.
function cushion(w: number, h: number, d: number, sag: number, sections = 16) {
  const stations = [[.82,-.48],[.966,-.402],[1,-.133],[.993,.254],[.899,.485],[.46,.5],[.205,.5]];
  const rows: Vec3[][] = [];
  for (let i=0;i<sections;i++) {
    const a=2*pi*i/sections;
    const u=rounded(Math.sin(a),.464), v=-rounded(Math.cos(a),.461);
    rows.push(stations.map(([r,t]) => [w/2*u*r,h*t-(t>0 ? sag*(1-r*r) : 0),d/2*v*r]));
  }
  // This profile is open at the centre. Emit only its six annular spans
  // and two convex caps so that the centre never intersects the welt.
  const mesh=loft(rows,true), stride=stations.length;
  const index = Array.from(mesh.index!.array).filter((_,i)=>Math.floor(i/6)%stride!==stride-1);
  for (let i=1;i<sections-1;i++) {
    const a=i*stride, b=a+stride, t=stride-1;
    index.push(0,a,b,t,b+t,a+t);
  }
  mesh.setIndex(index);
  mesh.computeVertexNormals();
  return mesh;
}

function armchair(k: Studio, x: number, z: number, heading: number, accent: boolean) {
  const { m, add, place, tone } = k;
  place(x,carpet,z,heading,() => {
    const shell: Vec3[][]=[];
    // The slipcover follows a single horseshoe rail. The high back
    // rolls down into the two arms with a small flare at the front.
    for (let i=0;i<=20;i++) {
      const a = (i/10-1)*2.325;
      const ux=rounded(Math.sin(a),.404), uz=-rounded(Math.cos(a),.432);
      const t=THREE.MathUtils.smoothstep(uz,-.994,-.372);
      const height=.939-.303*t-.023*Math.max(0,uz);
      const at=(radius:number,y:number):Vec3=>[
        ux*(.402-radius)*(.974+.041*y),y,
        uz*(.397-radius)-.039*y*(1-t)+.014
      ];
      shell.push([at(.018,.017),at(.002,.052),at(0,height-.052),at(.016,height-.011),
        at(.049,height),at(.083,height-.013),at(.102,height-.06),at(.106,.092),at(.079,.019)]);
    }
    add(m.boucle,loft(shell,false));
    trim(k,m.wenge,0,.055,-.019,.607,.11,.579);
    // Contrast piping follows the fall of the arms and wraps the back.
    k.strip(m.linen,20,(u,high)=>{
      const p = shell[Math.round((1-u)*20)][1];
      return [p[0]*1.004,p[1]+(high?.016:.005),p[2]*1.004];
    });
    tone(.84,() => add(m.boucle,cushion(.639,.344,.699,0,12),0,.181,.051));
    add(m.silk,cushion(.632,.161,.636,.016),0,.406,.081);
    // A separate eased lumbar cushion rests on the seat and leans into
    // the back. A few deep chairs carry a smaller embroidered pillow.
    add(m.linen,cushion(.592,.168,.413,.015,12).rotateX(1.389),0,.654,-.222);
    if (accent) add(m.grey,cushion(.402,.158,.29,.013,12).rotateX(1.302).rotateZ(-.088),.043,.598,-.116);
  });
}

function settee(k: Studio, x: number, heading: number) {
  const { m, add, place } = k;
  place(x,carpet,4.846,heading,() => {
    const rows:Vec3[][]=[];
    for (let i=0;i<=30;i++) {
      const a=1.538*(i/15-1), t=Math.abs(a)/1.538;
      const at=(r:number,y:number):Vec3=>[rounded(Math.sin(a),.64)*(1.17-r),y,.372-rounded(Math.cos(a),.64)*(.866-r)];
      const high=.908-.277*t**3;
      rows.push([at(.045,.061),at(.008,.095),at(0,high-.083),at(.018,high-.032),at(.082,high),
        at(.138,high-.031),at(.17,high-.091),at(.168,.079)]);
    }
    add(m.grey,loft(rows,false));
    trim(k,m.wenge,0,.074,.019,1.613,.148,.573);
    add(m.boucle,cushion(1.93,.269,.789,0,20),0,.227,.053);
    for (const s of both) place(.445*s,0,.063,s*.216,()=>{
      add(m.silk,cushion(.912,.169,.691,.018),0,.39,.021);
      add(m.linen,cushion(.89,.2,.408,.016).rotateX(1.36),0,.655,-.221);
      add(s<0?m.inkWash:m.ochre,cushion(.352,.176,.362,.013).rotateX(1.257).rotateZ(s*.12),s*.245,.641,-.123);
    });
  });
}

function foldingStool(k: Studio, x: number, z: number, heading: number) {
  const { m, rod, place, strip } = k;
  place(x,carpet,z,heading,() => {
    for (const s of both) {
      for (const t of both) {
        const d = s*(.143+t*.012);
        rod(m.walnut,[-t*.182,.013,d],[t*.187,.419,d],.028,.021,false);
      }
      rod(m.bronze,[s*.184,.414,-.168],[s*.184,.414,.168],.024);
      rod(m.gold,[0,.217,s*.123],[0,.217,s*.172],.017);
      rod(m.wenge,[s*.139,.062,-.148],[s*.139,.062,.148],.021,.018,false);
    }
    for (const s of both) strip(m.ochre,12,(u,top)=>[
      (.5-u)*.386*s,.369+.056*(2*u-1)**2+s*.004,top?.146:-.146
    ]);
  });
}

function teaTable(k: Studio, x: number, full: boolean, index: number) {
  const { m, place, rod, disc, turn } = k;
  place(x,carpet,1.763,0,() => {
    const r=full?.411:.376;
    disc(m.wenge,0,.015,0,.232,.03,.232,1,18);
    for (const s of both) for (const t of both)
      rod(m.wenge,[s*.101,.013,t*.1],[s*.205,.69,t*.172],.045,.04,false);
    turn(m.walnut,0,0,0,[[r-.035,.647],[r-.015,.663],[r,.683],[r,.701],[r-.008,.707]],1,24);
    disc(m.piano,0,.696,0,r-.008,.022,r-.008,1,24);
    disc(m.bronze,0,.661,0,r-.017,.008,r-.017,1,24);
    teaService(k,index,full);
  });
}

export function seating(k: Studio) {
  const stations=[-10.24,-7.58,-4.559,-1.402,1.407,4.569,7.602,10.267];
  stations.forEach((x,i) => {
    teaTable(k,x,i===2||i===4,i);
    for (const s of both) {
      const toe=.19+.081*Math.sin(i*2.51+s);
      armchair(k,x+s*.801,1.809+.088*Math.cos(i+s),s*(pi/2+toe),i%3===0||i===4);
    }
    if (i!==2 && i!==5) foldingStool(k,x-.064,2.645+.051*Math.sin(i),.125*Math.cos(i));
  });
  settee(k,-8.226,pi+.038);
  settee(k,8.225,pi-.093);
}
