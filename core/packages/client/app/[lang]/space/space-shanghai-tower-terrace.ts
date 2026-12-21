import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { between, corners, length, wall, type Plan } from './space-shanghai-block';
import { lift, railing } from './space-shanghai-walkway';
import { tree } from './space-shanghai-planting';
import { exteriorFinish } from './space-shanghai-finishes';
import type { PodiumKit } from './space-shanghai-tower-podium-kit';
import { up, tau } from './space-shanghai-tower-layout';
import { screen } from './space-shanghai-tower-conference';
import { Members } from './space-shanghai-tower-members';
import plan from './space-shanghai-tower-terrace.json';
import plant from './space-shanghai-tower-plant.json';

function canopy(k:PodiumKit) {
  const {g,posts,rim,steel}=k;
  // Sweep from the rolled north lip back to the tower. Each cutting plane
  // stops at a different depth on the triangular tower's rotating skin.
  const roof=plan.roof as Vec3[][];
  const bronze=new Members(g,k.bronze);
  const uv=(p:Vec3)=>new THREE.Vector3(...p);
  for(const [i,row] of roof.entries()){
    if(i===0||i===roof.length-1){
      for(let j=1;j<row.length;j++){
        const a=row[j-1],b=row[j];
        const left=i===0?a:b, right=i===0?b:a;
        rim.quad(left,lift(left,-.28),lift(right,-.28),right);
      }
    }
    if(!i)continue;
    const prev=roof[i-1];
    let length=0;
    for(let j=1;j<row.length;j++){
      const a=prev[j-1],b=prev[j],c=row[j],d=row[j-1];
      const u=length;
      length+=uv(d).distanceTo(uv(c));
      rim.quad(a,b,c,d,a[0],u,c[0],length);
      bronze.quad(lift(d,-.28),lift(c,-.28),lift(b,-.28),lift(a,-.28),d[0],u,a[0],length);
      if(j===1) rim.quad(d,lift(d,-.28),lift(a,-.28),a);
      if(j===row.length-1) rim.quad(b,lift(b,-.28),lift(c,-.28),c);
    }
    // Joints follow developed length on the dome, independently of the
    // denser samples at each end of the rolled edge.
    const arc=new THREE.CurvePath<THREE.Vector3>();
    for(let j=1;j<row.length;j++)arc.add(new THREE.LineCurve3(uv(row[j-1]),uv(row[j])));
    if(i%2===0) posts.chain(row.map(([x,y,z])=>[x,y+.013,z-.014]),.017);
    if(i>=2){
      const prior=new THREE.CurvePath<THREE.Vector3>();
      for(let j=1;j<prev.length;j++)prior.add(new THREE.LineCurve3(uv(prev[j-1]),uv(prev[j])));
      for(let d=1.416;d<Math.min(arc.getLength(),prior.getLength());d+=1.416){
        const a=prior.getPoint(d/prior.getLength()),b=arc.getPoint(d/arc.getLength());
        posts.strut([a.x,a.y+.013,a.z-.012],[b.x,b.y+.013,b.z-.012],.014);
      }
    }
  }
  bronze.flush();
  for (const j of [0,roof[0].length-1]){
    const line=roof.map(row=>row[j]);
    steel.chain(line,.102);
    k.lamps.chain(line.map(p=>lift(p,-.185)),.094);
  }
  const ring=plan.body as Plan;
  // Front and rear lips sit directly above their corresponding wall.
  const tie=ring.map(([x,z],i)=>{
    const row=roof[i<125?5+i:254-i];
    const j=row.findIndex(p=>p[2]>=z);
    // Carry the wall vertically into the inside of the roll. Pulling its
    // head out to the lip would close the hotel overhang like a wedge.
    const y=j<0 ? row[row.length-1][1] : j===0 ? row[0][1] :
      THREE.MathUtils.lerp(row[j-1][1],row[j][1],(z-row[j-1][2])/(row[j][2]-row[j-1][2]));
    const setback=i>=118&&i<125 ? .53 : .087;
    return [x-(i>=118&&i<125?.34:0),Math.max(22.326,y-setback),z] as Vec3;
  });
  wall(g,ring,22.191,tie.map(p=>p[1]),k.limestone,tie.map(([x,,z])=>[x,z]));
  // Side returns on the two short roof edges, below the copper fascia.
  for (const [i,limit,step] of [[0,5,1],[130,129,-1]]){
    const trim=roof[i].map(([x,y,z]):Vec3=>[x,y-.13,z]);
    const rear=roof[limit].map(([x,y,z]):Vec3=>[x,Math.min(y-.35,step>0?32.69:31.89),z]);
    for(let j=1;j<trim.length;j++){
      const a=trim[j-1],b=trim[j],c=rear[j],d=rear[j-1];
      rim.quad(a,b,c,d);rim.quad(d,c,b,a);
    }
  }
  const back=plan.hall as Plan;
  wall(g,back,22.211,32.61,k.seal);
  k.slab(plan.eave,k.gold);
  for(const q of plan.ends)k.slab(q,k.limestone);
}

function furnishings(k:PodiumKit) {
  const {g,steel,slab}=k;
  slab(plan.deck,k.mahogany);
  slab(plan.lawn,k.lawn);
  const walk=plan.deck.xz as Plan;
  const rail=[walk[7],walk[8],walk[9],walk[0],walk[1],walk[2]];
  railing(g,k.trim,rail.map(q=>up(q,22.34)),1.25,1.428,k.glass);
  for(const [x,z,w,d,h,height] of plan.trees){
    g.box([w,h,d],[x,22.384+h/2,z],k.limestone);
    g.box([w-.15,.07,d-.15],[x,22.384+h,z],k.lawn);
    tree(g,[x,22.384+h,z],height,.317*height,k.bark,k.leaves);
  }
  for(const [x,y,z] of plan.tables){
    g.add(new THREE.CylinderGeometry(.44,.44,.071,16),k.white,[x,y,z]);
    g.add(new THREE.CylinderGeometry(.052,.104,y-22.327,8),k.trim,[x,(y+22.327)/2,z]);
    for(const d of [-1,1]){
      const u=z+d*.709;
      g.box([.482,.067,.454],[x,22.84,u],k.mahogany);
      g.box([.482,.29,.058],[x,23.124,u+d*.215],k.mahogany);
      for(const v of [-.184,.184]){
        steel.strut([x+v,22.353,u+d*.202],[x+v,23.158,u+d*.221],.032);
        steel.strut([x+v,22.353,u-d*.202],[x+v,22.834,u-d*.191],.032);
      }
    }
  }
  for (const [x,y,z] of plan.umbrellas){
    const hub:Vec3=[x,y+2.932,z];
    steel.strut([x,y,z],hub,.071,6);
    g.add(new THREE.ConeGeometry(1.692,.544,10).translate(0,-.268,0),k.white,hub);
    for(let i=0;i<10;i++){
      const t=tau*i/10;
      const v:Vec3=[x+1.692*Math.sin(t),y+2.393,z+1.692*Math.cos(t)];
      steel.strut(hub,v,.031,4);
    }
  }
  const axis=plan.glass.line.map(p=>[up(p,22.34),up(p,32.737)]);
  screen(k,plan.glass,axis,'hall');
  // Slim oval sun fins with open shadows between the copper strips.
  for(const q of plan.blades) {
    const [lo,hi]=q.y;
    const edge=q.xz as Plan;
    for(const p of [q.p,q.q]) k.rim.strut(up(p,lo),up(p,hi),.049);
    for(let y=lo;y<hi-.052;y+=.146) {
      k.rim.strut(up(q.p,y),up(q.q,y),.148,4,.081);
    }
    for(const y of [lo,hi]) g.extrude({points:edge},y-.053,.076,k.gold);
  }
}

function cooling(k:PodiumKit) {
  const {g,steel,slab,posts}=k;
  const screen=exteriorFinish(k.finish('service louvers',0x8e9794,.531,.411,.093),'louvre');
  slab(plant.body,screen);
  const p=plant.screen;
  g.extrude({points:corners(p.xz as Plan),holes:[corners(plant.void as Plan)]},p.y[0],p.y[1]-p.y[0],k.trim);
  for(const y of [2.635,5.238,7.829,10.49]) steel.chain(p.xz.map(q=>up(q,y)),.153,4,true);
  for (const q of p.xz) steel.strut(up(q,.089),up(q,10.818),.122);
  for(const pair of plant.fans){
    const r=Math.min(1.696,Math.hypot(pair[0][0]-pair[1][0],pair[0][2]-pair[1][2])*.432);
    for(const [x,y,z] of pair){
      g.add(new THREE.CylinderGeometry(r,r*1.046,.447,32),k.seal,[x,y-.153,z]);
      g.add(new THREE.TorusGeometry(r,.071,5,30).rotateX(-Math.PI/2),k.trim,[x,y+.083,z]);
      g.add(new THREE.CylinderGeometry(r*.208,r*.246,.149,12),k.trim,[x,y+.117,z]);
      for (let i=0;i<9;i++){
        const t=tau*i/9;
        const blade=new THREE.BoxGeometry(.753*r,.052,.243*r).rotateX(.285).translate(r*.562,0,.14).rotateY(t);
        g.add(blade,k.trim,[x,y+.152,z]);
      }
      for(let d=-7;d<=7;d++){
        const dx=r*d/7.25,h=Math.sqrt(r*r-dx*dx);
        posts.strut([x+dx,y+.253,z-h],[x+dx,y+.253,z+h],.024);
      }
    }
  }
  for(const q of plant.boxes) {
    const [a,b,c,d]=q.xz as Plan;
    slab(q,k.seal);
    const top=q.y[1]+.026;
    steel.chain(q.xz.map(p=>up(p,top)),.094,4,true);
    const n=Math.ceil(length(a,b)/.138);
    for(let i=1;i<n;i++)steel.strut(up(between(a,b,i/n),top),up(between(d,c,i/n),top),.073);
  }
}
export function terraceRoof(k:PodiumKit){
  canopy(k);
  furnishings(k);
  cooling(k);
}
