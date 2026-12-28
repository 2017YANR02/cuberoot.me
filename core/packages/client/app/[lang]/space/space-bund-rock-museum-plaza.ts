import * as THREE from 'three';
import type { Face, Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { pair, range, rect, street, type Kit } from './space-bund-rock-museum-kit';

// The east boundary follows the restored Ampire / Yuanmingyuan Apartments
// line and meets the pedestrian street's paving at the same elevation.
const boundary:Plan = [
  [-1492.2,1124.7],[-1482.3,1125.03],[-1481.38,1127.15],[-1476.7,1162.1],[-1476.7,1169.5],
  [-1500.28,1169.4],[-1500.63,1150.07],[-1534.93,1154.8],[-1538.39,1154.944],
  [-1541.788,1152.6],[-1541.813,1129.9],[-1539.4,1127.67],[-1535.255,1127.67],
  [-1535.255,1121.366],[-1531.196,1120.961],[-1530.284,1129.12],
];
const basin: Point = [-1492.75,1133.43];

function reflectingBowl(k: Kit) {
  const {g,m,project} = k;
  // The bowl and drain grating are circular in world space, independent
  // of the slightly skewed cadastral survey of the old building.
  const [x,z]=project(basin), [e,v]=project([basin[0]+1,basin[1]]), [b,t]=project([basin[0],basin[1]+1]);
  const basis=new THREE.Matrix4().set(e-x,0,b-x,x, 0,1,0,0, v-z,0,t-z,z, 0,0,0,1);
  const disk = (r:number, inner:number, y:number, mat:THREE.Material, n=88) => {
    const geo=inner>0 ? new THREE.RingGeometry(inner,r,n) : new THREE.CircleGeometry(r,n);
    g.add(geo.rotateX(-Math.PI/2).translate(0,y,0).applyMatrix4(basis),mat);
  };
  disk(2.997,0,.004,m.black);
  for (const j of range(10)) disk(2.687+.034*j,2.668+.034*j,.009,m.zinc);
  disk(3.032,2.987,.011,m.basin);
  for(const j of range(44)) {
    const a=j*Math.PI/22;
    const fin=new THREE.BoxGeometry(.309,.007,.014).translate(2.829,.008,0).rotateY(a);
    g.add(fin.applyMatrix4(basis),m.black);
  }
  const section:Plan = [[2.34,-.041],[2.502,.03],[2.641,.106],[2.695,.198],
    [2.71,.23],[2.798,.443],[2.815,.504],[2.807,.512],[2.789,.508],[2.778,.452]];
  g.add(new THREE.LatheGeometry(section.map(([u,v])=>new THREE.Vector2(u,v)),88).applyMatrix4(basis),m.basin);
  disk(2.797,0,.497,m.water);
  // Two short rows of bubblers just break the surface in the 2025 views.
  for(const s of pair) for(const i of range(6)) {
    const a=i*1.76+s, u=x+(i-2.5)*.317, v=z+1.22*s;
    for(const j of range(4)) {
      const angle=a+2.03*j, offset=.013*j;
      const h=.031+.009*Math.sin(a)-.005*j;
      const sparkle = new THREE.SphereGeometry(.017,6,4).scale(1.004,h/.017,1.13);
      g.add(sparkle,j===2?m.ivory:m.basin,[u+offset*Math.cos(angle),.502,v+offset*Math.sin(angle)]);
    }
    for(const r of [.068,.123+.015*Math.sin(a)]) {
      const ripple = new THREE.RingGeometry(r,r+.009,15).rotateX(-Math.PI/2);
      g.add(ripple,m.glass,[u,.501,v]);
    }
  }
}

function pavementCovers(k:Kit) {
  const {box,m}=k;
  // Inlaid utility cover in the block paving by the two red standpipes.
  box(street,3.419,.001,1.938,1.154,.013,.813,m.trim);
  box(street,3.419,.006,1.938,1.103,.009,.754,m.zinc);
  for(const s of pair) {
    const x=3.419+s*.271;
    box(street,x,.011,1.938,.524,.011,.714,m.slab);
    for(const j of range(7)) box(street,x,.017,1.938+(j-3)*.09,.491,.003,.009,m.paving);
    for(const a of pair) box(street,x,.019,1.938+a*.23,.083,.006,.019,m.zinc);
  }
}

function pole(k:Kit, [x,z]:Point, foot:number, lamp=false) {
  const {g,m,cyl}=k;
  const h=lamp?3.386:2.629;
  cyl([x,foot+h/2,z],.048,h,m.black,.039);
  cyl([x,foot+.086,z],.107,.182,m.zinc,.078);
  const y=foot+h-.21;
  cyl([x,y-.074,z],.073,.104,m.black);
  for(const s of pair) {
    const shade=lamp?m.zinc:m.chalk;
    g.beam([x,y-.076,z],[x+.121*s,y+.019,z],.047,m.black);
    g.beam([x+.116*s,y+.013,z+.061],[x+.19*s,y-.019,z-.19],.119,shade,.098);
    g.beam([x+.186*s,y-.018,z-.185],[x+.191*s,y-.023,z-.213],.093,lamp?m.light:m.ink,.077);
  }
}

function serviceEdges(k:Kit) {
  const {g,m,cyl,project}=k;
  // Both short runs stay to one side of the alley. The walking line from
  // Huqiu Road to the square remains on the common pavement datum.
  const south=(d:number,u:number):Point=>project([-1500.5-.9908*d-.1354*u,1150.1+.1354*d-.9908*u]);
  const end:Face=(u,y,t=0)=>{
    const [x,z]=south(-t,u);
    return [x,y,z];
  };
  for(const [d0,d1,n] of [[.273,7.439,4],[7.439,10.352,2],[10.352,15.579,4]]) {
    const fronts=[1.679,1.318,.961,.613];
    const flight:Plan=[[.014,-.026],[fronts[0],-.026]];
    for(const j of range(n)) {
      const edge=fronts[j], top=(j+1)*.163;
      flight.push([edge,top],[j===n-1?.014:fronts[j+1],top]);
      k.box(end,edge-.026,top-.011,-(d0+d1)/2,.067,.031,d1-d0-.009,m.trim);
    }
    k.cut(end,flight,-d1+.002,d1-d0-.002,m.slab);
  }
  pole(k,south(8.946,.714),.326);

  // Along the opposite wall the hydrant and exposed service pipe sit on
  // a single raised flag, behind the northern camera mast.
  const north=(d:number,u:number):Point=>project([-1492.2-.9934*d+.1147*u,1124.7+.1147*d+.9934*u]);
  const at=(d:number,y:number,u=.98):Vec3=>{
    const [x,z]=north(d,u);
    return [x,y,z];
  };
  const tile:Plan=[north(10.241,.043),north(17.97,.043),north(17.97,1.429),north(10.241,1.429)];
  g.extrude({points:tile},-.024,.183,m.slab);
  // The low planter in the 2023 courtyard photo is a 0.9m deep trough,
  // kept clear of the service pipe and never allowed to narrow the path.
  const planterCenter=north(15.819,.707);
  g.box([1.128,.318,.893],[planterCenter[0],.136,planterCenter[1]],m.slab);
  g.box([1.042,.078,.807],[planterCenter[0],.334,planterCenter[1]],m.ink);
  for(const j of range(9)) {
    const a=(j+.5)/9;
    const x=planterCenter[0]+(a-.5)*.881;
    const z=planterCenter[1]+.028*Math.sin(j*2.41);
    g.add(new THREE.IcosahedronGeometry(.092+(j%3)*.017,1).scale(.34,.48,.27),m.hedge,[x,.491,z]);
  }
  const pipe=(d:number,e:number,w:number,mat:THREE.Material)=>g.beam(at(d,.838),at(e,.838),w,mat,w,true);
  pipe(10.578,11.136,.196,m.brass);
  pipe(11.121,17.473,.178,m.black);
  cyl(at(10.649,.488),.096,.674,m.brass);
  cyl(at(10.649,.204),.155,.093,m.black);
  cyl(at(10.649,.428),.128,.046,m.brass);
  g.add(new THREE.SphereGeometry(.106,12,8),m.brass,at(10.65,.834));
  for(const d of [10.993,11.315,12.357,14.871,16.426]) {
    const metal=d<11?m.brass:m.zinc;
    pipe(d,d+.074,.273,metal);
    if (d>11) cyl(at(d+.041,.48),.029,.652,m.black);
  }
  cyl(at(12.396,.981),.053,.243,m.zinc);
  cyl(at(12.396,1.118),.124,.048,m.zinc);
  cyl(at(17.427,.523),.09,.756,m.black);
  pole(k,project([-1502.161,1127.447]),0);
  pole(k,project([-1479.645,1160.644]),0,true);
}

export function museumPlaza(k: Kit) {
  const {g,m,project}=k;
  const edge=boundary.map(project);
  const x0=-5.213, z0=-48.221, width=11.579, run=15.266;
  const centre=rect(x0,z0,x0+width,z0+run);
  // Both passageways continue to the same curb, along the east side of
  // one-way Huqiu Road (way 177592889, 4.5 m). Side faces meet the base.
  g.extrude({points:edge,holes:[centre,rect(-5.965,-31.521,5.965,-.142)]},-.57,.57,m.paving);
  for(const i of range(24)) {
    const z=1129.9+(i+.5)*22.7/24;
    const [x0,y0]=project([-1541.807+(z-1129.9)*.0011,z]);
    const [x1,y1]=project([-1541.653+(z-1129.9)*.0011,z]);
    const dx=(x1-x0)*.504, dz=(y1-y0)*.504;
    const [u,v]=project([-1541.73+(z-1129.9)*.0011,z+.467]);
    const [a,b]=project([-1541.73+(z-1129.9)*.0011,z-.467]);
    g.extrude({points:[[u-dx,v-dz],[u+dx,v+dz],[a+dx,b+dz],[a-dx,b-dz]]},-.224,.235,m.trim);
  }
  const joints=new THREE.PlaneGeometry(width,run).rotateX(-Math.PI/2);
  g.add(joints,m.zinc,[x0+width/2,-.008,z0+run/2]);
  const w=width/11, h=run/17;
  for(const i of range(11)) for(const j of range(17)) {
    const key=(i*11+j*19+i*j*3)%31;
    const mat=key<4?m.floor:key<8?m.chalk:key===9?m.trim:m.slab;
    const tile=new THREE.PlaneGeometry(w-.009,h-.009).rotateX(-Math.PI/2);
    g.add(tile,mat,[x0+(i+.5)*w,0,z0+(j+.5)*h]);
  }
  // Three unequal blocks, directly north of the field of large flags.
  for(const [d,length] of [[35.45,2.834],[40.049,2.264],[44.055,1.626]]) {
    g.box([.549,.393,length],[-5.968,.23,-d],m.zinc);
    g.box([.563,.041,length+.023],[-5.968,.43,-d],m.slab);
    g.box([.415,.077,length-.139],[-5.968,.034,-d],m.ink);
  }
  reflectingBowl(k);
  serviceEdges(k);
  pavementCovers(k);
}
