import * as THREE from 'three';
import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { sides, steps, type Material, type Roof, type Side } from './space-shanghai-bund-news-roof-kit';

export const soilTop=.468;
export const pots=[
  {x:3.729,z:2.786,scale:1},
  {x:4.004,z:3.54,scale:.694},
] as const;

// Narrow beds follow the skew of the existing stone returns. Each has a
// real inner reveal so the edge stays visible in the view from above.
function trough(k:Roof,f:Face) {
  const {m,g}=k, {box}=k.frame(f);
  const outline=(l:number,w:number,r:number):Plan=>{
    const pts:Plan=[];
    for(const i of steps(4)) {
      const u=(i===0||i===3?1:-1)*(l/2-r),v=(i<2?1:-1)*(w/2-r);
      for(const j of steps(5)) {
        const t=(i+j/4)*Math.PI/2;
        pts.push(planPoint(f,u+r*Math.cos(t),v+r*Math.sin(t)));
      }
    }
    return pts;
  };
  function run(mat:Material,bottom:number,top:number,l:number,w:number,r:number,inner?:Plan) {
    const points=outline(l,w,r);
    g.extrude({points,holes:inner?[inner]:undefined},bottom,top-bottom,mat);
  }
  run(m.iron,0,.067,4.916,.617,.088);
  run(m.bronze,.064,.095,4.989,.674,.109);
  run(m.base,.093,.421,5.026,.689,.145);
  run(m.bronze,.417,.434,5.055,.704,.147);
  const inner=outline(4.927,.574,.10);
  run(m.stone,.431,.51,5.086,.735,.173,inner);
  g.extrude({points:inner},.428,soilTop-.428,m.soil);
  for(const s of sides) {
    // Low inset path markers stop on the stone face, not at eye level.
    box(m.iron,s*1.945,.236,.345,.387,.118,.029);
    box(m.brass,s*1.945,.24,.361,.368,.086,.021);
    box(m.iron,s*1.945,.234,.372,.311,.055,.024);
    box(m.light,s*1.945,.221,.385,.278,.019,.006);
    box(m.bronze,s*1.945,.264,.385,.326,.029,.04);
    for(const u of [.737,1.566])box(m.bronze,s*u,.253,.344,.006,.303,.012);
  }
}

// The plank end section is chamfered, with UVs in metres for the
// existing heritage timber shader. Keep the grain running with the seat.
function plank(span:number,w:number,h:number) {
  const y=h/2,z=w/2,c=.006;
  const contour=new THREE.Shape([[-z+c,-y],[z-c,-y],[z,-y+c],[z,y-c],[z-c,y],
    [-z+c,y],[-z,y-c],[-z,-y+c]].map(([a,b])=>new THREE.Vector2(a,b)));
  const geo=new THREE.ExtrudeGeometry(contour,{depth:span,bevelEnabled:false,steps:1});
  geo.translate(0,0,-span/2).rotateY(Math.PI/2);
  const {position:p,uv,normal:n}=geo.attributes;
  for(let i=0;i<p.count;i++) {
    const end=Math.abs(n.getX(i))>.6,flat=Math.abs(n.getY(i))>.6;
    uv.setXY(i,end?p.getZ(i):p.getX(i),flat?p.getZ(i):p.getY(i));
  }
  return geo;
}
function bench(k:Roof,f:Face) {
  const {m,g,drum}=k, {box,add}=k.frame(f);
  for(const j of steps(5)) {
    const d=.427+.093*j;
    const slat=plank(2.282,.083,.043);
    const uv=slat.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)+j*.467,uv.getY(i)+d);
    add(j===0||j===4?m.teakLight:m.teak,0,.438,d,slat);
    if(j>0 && j<4)for(const s of sides){
      drum(m.brass,...f(s*.949,.46,d),.008,.003,.007,8);
    }
  }
  for(const u of [-.949,0,.949]){
    // Set the cast shoes directly on the original paving.
    box(m.iron,u,.023,.616,.103,.046,.418);
    box(m.iron,u,.206,.49,.066,.364,.052);
    box(m.iron,u,.2,.741,.06,.355,.053);
    box(m.bronze,u,.394,.616,.074,.05,.434);
    k.beam(m.iron,f(u,.145,.738),f(u,.375,.496),.032);
    for(const s of sides) {
      const d=.616+s*.163;
      drum(m.brass,...f(u,.047,d),.015,.011,.012,8);
    }
    if(!u) continue;
    const arm=(d:number,y:number)=>new THREE.Vector3(...f(u,y,d));
    const curve=new THREE.CatmullRomCurve3([arm(.417,.435),arm(.434,.584),arm(.472,.656),
      arm(.565,.674),arm(.721,.641),arm(.767,.578),arm(.77,.44)]);
    g.add(new THREE.TubeGeometry(curve,17,.017,7,false),m.iron);
    for(const d of [.418,.769]) {
      drum(m.brass,...f(u,.467,d),.031,.022,.024,12);
    }
  }
  box(m.iron,0,.372,.62,2.118,.052,.054);
  // A recessed warm strip under the front edge lights the walking surface.
  box(m.bronze,0,.39,.782,1.706,.054,.049);
  box(m.light,0,.362,.787,1.68,.007,.027);
}

function jar(k:Roof,x:number,z:number,s:number) {
  const {m,lathe}=k;
  const course=(mat:Material,pts:Plan)=>lathe(mat,x,z,pts.map(([r,y])=>[r*s,y*s]),24);
  course(m.clay,[[.249,0],[.251,.034],[.228,.043],[.236,.068],[.278,.149],
    [.329,.282],[.354,.401],[.347,.463],[.368,.48],[.363,.502],[.33,.506],
    [.321,.479],[.314,.419]]);
  course(m.bronze,[[.35,.418],[.362,.433],[.358,.449],[.346,.453]]);
  course(m.brass,[[.366,.485],[.371,.488],[.371,.495],[.363,.495]]);
  k.drum(m.soil,x,.45*s,z,.319*s,.024*s,.322*s,24);
}
export function gardenBeds(k:Roof,side:Side) {
  const f=k.planterAt(side);
  trough(k,f);
  bench(k,f);
  for(const {x,z,scale} of pots) jar(k,side*x,z,scale);
}
