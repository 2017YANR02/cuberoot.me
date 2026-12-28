import { ShapeGeometry } from 'three';
import { between, length, localFace, offsetPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { tree } from './space-shanghai-planting';
import type { Vec3 } from './space-state';
import { box, foot, pair, run, type House } from './space-shanghai-huangpu-street-kit';

// Inner edge of the road reserve. Survey offsets are 5.91 m from the Daming
// centreline (177574794 / 469632301) and 3.17 m from Jinshan (144960888).
// At both junctions the curb rounds into the next road before the stop line.
// Neither the lanes nor the bridge approaches are in this site's footprint.
const curb: Plan = [
  [-1229.2,730.56],[-1226.5,717.8],[-1225.8,715.1],[-1224.4,713.42],
  [-1221.2,711.8],[-1216.626,710.026],[-1212.488,709.095],[-1204.742,706.439],
  [-1183.216,695.013],[-1163.64,684.56],[-1161.22,683.63],[-1159.96,683.56],
  [-1158.58,684.21],[-1157.76,685.04],[-1156.84,688.093],[-1156.58,691.216],
  [-1156.866,695.126],[-1156.961,697.695],[-1159.833,716.015],[-1163.43,739.22],
];

function well(k: House, f: Face, x: number, d: number, h: number, radius: number) {
  const {g,m}=k;
  const size=radius*.47;
  const base=foot+.026;
  box(m.dark,f,x,base,d,size*2,.052,size*2);
  for (const s of pair) {
    box(m.stone,f,x+size*s,base+.04,d,.095,.147,2*size+.087);
    box(m.stone,f,x,base+.04,d+size*s,2*size-.087,.147,.095);
  }
  tree(g,f(x,base,d),h,radius,m.wood.material,m.leaf.material);
  for (const a of run(3)) {
    const dx=Math.sin(a*2.094), dz=Math.cos(a*2.094);
    m.wood.strut(f(x+dx*size*.91,base,d+dz*size*.91),f(x+dx*.09,base+1.53,d+dz*.09),.054,6);
  }
}

export function frontageWalk(k: House) {
  const {g,m}=k, exterior=k.plan.slice(k.index(1),k.index(7)+1);
  const edge=curb.map(([x,z]): Point=>[x-g.group.position.x,z-g.group.position.z]);
  const inner=edge.map((_,i)=>offsetPoint(edge,i,.186));
  const path=shanghaiShape({points:[...inner,...exterior.slice().reverse()]});
  g.add(new ShapeGeometry(path).rotateX(-Math.PI/2),m.pave.material,[0,foot,0]);
  const low=(p: Point): Vec3=>[p[0],-.451,p[1]];
  const high=(p: Point): Vec3=>[p[0],foot,p[1]];
  const rim=(p: Point): Vec3=>[p[0],foot+.009,p[1]];
  for (let i=1;i<edge.length;i++) {
    const a=edge[i-1], b=edge[i], u=inner[i-1], v=inner[i];
    m.stone.quad(low(a),rim(a),rim(b),low(b));
    m.stone.quad(rim(a),high(u),high(v),rim(b));
    const n=Math.floor(length(a,b)/1.41);
    for (let j=1;j<n;j++) {
      const outer=between(a,b,j/n), inside=between(u,v,j/n);
      m.charcoal.strut(rim(outer),high(inside),.012);
    }
    if (length(a,b)>10) {
      const c=between(a,b,.49), angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const f=localFace(c[0],c[1],angle);
      box(m.iron,f,0,foot-.014,.283,.635,.047,.412);
      for (const j of run(12)) box(m.zinc,f,(j-5.5)*.051,foot+.014,.284,.031,.012,.382);
    }
  }
  const west=exterior[0], south=exterior[exterior.length-1];
  m.stone.quad(low(west),high(west),high(inner[0]),low(inner[0]));
  m.stone.quad(low(inner[inner.length-1]),high(inner[inner.length-1]),high(south),low(south));
  // Keep both junction sightlines clear. Trees occur on the broad, rounded
  // Daming pavement. The much narrower Jinshan side is accessible end to end.
  well(k,k.edge(1).f,5.43,4.678,8.355,1.902);
  well(k,k.daming.f,48.824,3.271,6.719,1.341);
  const f=k.daming.f, x=53.506, d=4.943;
  m.iron.strut(f(x,foot,d),f(x,6.66,d),.127,8);
  m.iron.strut(f(x,foot,d),f(x,1.209,d),.218,8);
  m.iron.chain([f(x,5.632,d),f(x,6.42,d+.514),f(x,6.674,d+1.052),f(x,6.694,d+1.652)],.085,6);
  box(m.charcoal,f,x,6.693,d+1.439,.337,.172,.814);
  box(m.lamp,f,x,6.593,d+1.478,.261,.052,.635);
}
