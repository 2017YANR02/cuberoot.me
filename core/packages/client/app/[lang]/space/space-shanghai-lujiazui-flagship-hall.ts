import * as THREE from 'three';
import { front, length, type Face, type Plan, ribbon, wall } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { member } from './space-shanghai-walkway';
import { ceiling, circuit, lip, perimeter, retailFloor, retailPoint, salesPlan } from './space-shanghai-lujiazui-flagship-plan';
import type { Store } from './space-shanghai-lujiazui-flagship-kit';
import { overhead } from './space-shanghai-lujiazui-flagship-overhead';
import type { Vec3 } from './space-state';

// The blue stone and the parquet are separate surfaces, with two real seams
// and a flush brass edge. Extend the outside of the loop onto the entrance
// landing without overlapping the central door's recessed mat.
function marbleLoop({g,m}:Store) {
  const samples=8*circuit.length;
  const path=new THREE.CatmullRomCurve3(circuit.map(([u,v])=>new THREE.Vector3(u,0,v)),true);
  const edge=(offset:number):Plan=>{
    const outside=offset>0;
    const result:Plan=[];
    for(let i=outside?2:0;i<(outside?samples-1:samples);i++) {
      const p=path.getPoint(i/samples),d=path.getTangent(i/samples);
      result.push(retailPoint(p.x-d.z*offset,p.z+d.x*offset));
    }
    if(outside) {
      // Offset both axes at the square end so the two trim ribbons also
      // have positive area across the doorway.
      const w=offset-.21,x=offset-25.947;
      result.push([x,8.375+w],[x,8.375-w]);
    }
    return result;
  };
  const profile=(points:Plan,y:number):Vec3[]=>[...points,points[0]].map(([x,z])=>[x,y,z]);
  const outer=edge(1.022),inner=edge(-1.022);
  const floor=new THREE.ShapeGeometry(shanghaiShape({points:outer,holes:[inner]}));
  g.add(floor.rotateX(-Math.PI/2),m.blue,[0,.108,0]);
  wall(g,outer.slice().reverse(),retailFloor,.108,m.brass);
  wall(g,inner,retailFloor,.108,m.brass);
  for(const s of [-1,1]) {
    const trim=(lo:number,hi:number,y:number,mat:THREE.Material)=>
      ribbon(g,profile(edge(lo*s),y),profile(edge(hi*s),y),mat);
    if(s>0) {
      trim(.968,1.003,.111,m.brass);
      trim(.897,.925,.11,m.strip);
    } else {
      trim(1.003,.968,.111,m.brass);
      trim(.925,.897,.11,m.strip);
    }
  }
}

// Abstract, layered skyline frieze, using the high contrast between the
// backlit silhouettes and the blue band seen in the Shanghai shop. No
// character graphics or projected content are used.
function skyline({m,board}:Store,f:Face,w:number,offset:number) {
  const n=Math.max(3,Math.round(w/.791)),pitch=w/n;
  for(let j=0;j<n;j++) {
    const u=(.5+j)*pitch-w/2,k=j+offset;
    const h=.305+.161*((k*7+3)%6)+.179*Math.sin(k*.94);
    board(f,u,4.335+h/2,.045,pitch-.012,h,.08,m.sky);
    if(k%4===0)board(f,u,4.358+h,.058,pitch*.42,.127,.067,m.sky);
    const top=4.292+h*(.54+.21*Math.sin(k*2.654))+.09;
    const x=u-.23*pitch+.059*Math.cos(k*.8);
    const width=pitch*(.695+.109*Math.sin(k));
    board(f,x,(4.059+top)*.5,.11,width,top-4.059,.081,m.indigo);
    if(k%3===2) {
      board(f,x,top+.104,.11,width*.53,.218,.077,m.indigo);
      board(f,x,top+.292,.11,.042,.18,.053,m.indigo);
    }
    for(let n=0;n<=1;n++) {
      if(top-.13-n*.15<4.235)break;
      board(f,x+.068*(n-.5),top-.101-n*.15,.154,width*(n?.393:.55),.029,.009,k%5?m.sky:m.opal);
    }
  }
}

function lining(k:Store) {
  const {g,m,board}=k;
  wall(g,perimeter,.089,ceiling+.033,m.indigo,undefined,false);
  // A continuous kick panel and perimeter panels under the illuminated band.
  for(let j=1;j<perimeter.length;j++) {
    const a=perimeter[j-1],b=perimeter[j],f=front(a,b),w=length(a,b);
    board(f,0,2.09,.019,w-.011,3.941,.033,m.timber);
    board(f,0,.177,.06,w-.02,.148,.1,m.graphite);
    board(f,0,3.973,.101,w-.044,.212,.185,m.timber);
    board(f,0,4.051,.187,w-.085,.031,.057,m.brass);
    board(f,0,4.147,.092,w-.079,.116,.161,m.opal);
    board(f,0,4.274,.034,w-.035,.181,.052,m.sky);
    skyline(k,f,w,j*29);
    board(f,0,6.345,.216,w-.088,.115,.464,m.graphite);
    board(f,0,6.399,.397,w-.153,.044,.14,m.opal);
    board(f,0,6.572,.019,w-.103,.283,.036,m.teal);
  }
  wall(g,lip,5.545,ceiling+.017,m.indigo,undefined,false);
  const arc=lip;
  for(let j=1;j<arc.length;j++) {
    const a=arc[j-1],b=arc[j],f=front(a,b),w=length(a,b);
    board(f,0,5.505,.036,w-.007,.174,.167,m.brass);
    board(f,0,5.661,.081,w-.03,.056,.075,m.opal);
    board(f,0,6.509,.018,w-.035,.088,.096,m.graphite);
  }
  // Close the two end joints where the retained back panel steps in 6 cm.
  for(const p of [lip[0],lip[14]]) {
    const dx=p[0]+2.32,dz=p[1]-8.64,r=Math.hypot(dx,dz);
    const a:Vec3=[p[0]-.051*dx/r,.105,p[1]-.051*dz/r];
    member(g,m.timber,a,[a[0],5.501,a[2]],.159,.153);
  }
}

export function salesRoom(k:Store) {
  const {g,m}=k;
  g.extrude({points:salesPlan},.087,.013,m.maple);
  g.extrude({points:salesPlan},ceiling,.168,m.graphite);
  lining(k);
  marbleLoop(k);
  overhead(k);
}
