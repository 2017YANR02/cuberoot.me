import * as THREE from 'three';
import { localFace, panel, planPoint, ribbon, type Point } from './space-shanghai-block';
import { ESCAPE_DOOR, GROUND, guard, LEVELS, PLANT_LEVELS, type Museum } from './space-shanghai-power-art-kit';
import { escalator } from './space-shanghai-tower-fittings';
import { lift, member, stairFlight } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// Plan coordinates at the first and last tread. The broad stair and the
// first escalators share a landing. The upper pair crosses back obliquely
// overhead, as the old coal conveyors did.
function pair(k:Museum, start:Point, end:Point, level:number, enclosed=false) {
  const { g, mat } = k;
  const a = LEVELS[level], b = LEVELS[level+1];
  const dx=end[0]-start[0], dz=end[1]-start[1];
  const span = Math.hypot(dx,dz), f=localFace(...start,Math.atan2(dz,dx));
  const steps = Math.ceil((b-a)/.18);
  // The escalators meet the galleries obliquely. Cut the top landing on
  // the same transverse as the last tread of BOTH lanes, so the outer one
  // is never buried by a rectangular floor before it reaches the platform.
  if (level===0) {
    const back=-k.half+.214, front=-13.105;
    const top=planPoint(f,span,1.944), bottom=planPoint(f,span,-1.944);
    g.extrude({points:[[back,10.241],[front,10.241],[front,top[1]],top,bottom,
      [front,bottom[1]],[front,k.depth-.3],[back,k.depth-.3]]},b-.443,.443,mat.floor);
    for (const [z0,z1] of [[10.245,top[1]],[bottom[1],21.96],[33.811,34.38]])
      guard(k,[front-.071,b,z0],[front-.071,b,z1]);
    guard(k,[bottom[0],b,bottom[1]],[front-.051,b,bottom[1]]);
  }
  if (level===1) {
    const top=planPoint(f,span,-2.12), bottom=planPoint(f,span,2.12);
    g.extrude({points:[[top[0],10.242],[14.17,10.242],[14.17,19.61],[bottom[0],19.61],bottom,top]},b-.47,.47,mat.floor);
    guard(k,[bottom[0]+.027,b,19.548],[14.13,b,19.548]);
    guard(k,[14.104,b,19.48],[14.104,b,10.28]);
    guard(k,[top[0]+.063,b,10.37],[top[0]+.063,b,top[1]]);
    for (const [u,v] of [[[bottom[0],19.52],[14.14,19.52]], [[14.102,19.47],[14.102,10.26]]] as [Point,Point][])
      member(g,mat.enamel,[u[0],b-.313,u[1]],[v[0],b-.313,v[1]],.122,.591);
  }
  const stations=(v:number,rise:number):Vec3[]=>[
    f(-.88,a+rise,v), f(0,a+rise,v), f(span,b+rise,v), f(span+.88,b+rise,v),
  ];
  for (const v of [-.844,.844]) {
    const axis=stations(v,0), left=stations(v+.731,.95), right=stations(v-.731,.95);
    escalator({g,bronze:mat.silver,trim:mat.frame,seal:mat.dark,light:mat.lamp,glass:mat.clear},[axis,left,right],steps);
    for (const top of [false,true]) {
      const sign=top?1:-1, u=top?span:0, y=top?b:a;
      panel(g,f,[.922,.024,1.306],[u+sign*.453,y+.013,v],mat.silver);
      for (let i=0;i<7;i++)
        panel(g,f,[.013,.01,1.223],[u+sign*(.053+.104*i),y+.027,v],mat.edge);
      for (const side of [-1,1]) {
        const edge=v+side*.731;
        const rim=(i:number)=>f(u+sign*(.88+.36*Math.sin(Math.PI*i/6)),y+.59+.36*Math.cos(Math.PI*i/6),edge);
        for (let j=0;j<6;j++) member(g,mat.dark,rim(j),rim(j+1),.094,.064);
        panel(g,f,[.983,.278,.193],[u+sign*.606,y+.154,edge],mat.silver);
        panel(g,f,[.047,.102,.108],[u+sign*1.102,y+.152,edge],side===sign?mat.amber:mat.lamp);
      }
    }
    const yaw=-Math.atan2(dz,dx);
    for (let i=0;i<steps;i++) {
      const strip=new THREE.PlaneGeometry(.036,1.299).rotateX(-Math.PI/2).rotateY(yaw);
      g.add(strip,mat.amber,f((i+.108)*span/steps,a+(i+.69)*(b-a)/steps+.044,v));
    }
  }
  if (!enclosed) return;
  // Deep white pans, punched infill and visible diagonal stiffeners.
  for(const side of [-1,1]) {
    const v=side*1.734;
    const line=(h:number)=>stations(v,h);
    const hi=line(.065), low=line(-.95);
    ribbon(g,side>0?hi:low, side>0?low:hi,mat.enamel);
    for(const h of [.045,1.071]) {
      const p=line(h);
      for (let i=1;i<p.length;i++) member(g,mat.enamel,p[i-1],p[i],.134,.127);
    }
    ribbon(g,line(.066),line(1.062),mat.mesh);
    const count=Math.ceil(span/1.14);
    const at=(i:number,h:number)=>f(span*i/count,a+(b-a)*i/count+h,v);
    for (let i=0;i<count;i++) {
      member(g,mat.enamel,at(i,.016),at(i,1.074),.108,.115);
      member(g,mat.enamel,at(i,.04),at(i+1,1.045),.108,.128);
    }
    for (const u of [0,span]) {
      const y=u===0?a:b;
      panel(g,f,[.886,1.08,.13],[u+(u===0?-.44:.44),y+.54,v],mat.enamel);
    }
  }
  ribbon(g,stations(1.734,-.95),stations(-1.734,-.95),mat.enamel);
  // Flush spots in the inclined soffit over the turbine hall.
  const tilt=Math.atan2(b-a,span), yaw=-Math.atan2(dz,dx);
  for (let i=1;i<13;i++) {
    const center=f(span*i/13,a+(b-a)*i/13-.958,0);
    const trim=new THREE.RingGeometry(.067,.092,9);
    const light=new THREE.CircleGeometry(.067,9);
    g.add(trim.rotateX(Math.PI/2).rotateZ(tilt).rotateY(yaw),mat.edge,center);
    g.add(light.rotateX(Math.PI/2).rotateZ(tilt).rotateY(yaw),mat.lamp,center);
  }
}

function staircase(k:Museum, a:Vec3, b:Vec3, width:number, external=false) {
  const { g, mat }=k, [x,y,z]=a, [u,v,w]=b;
  const f=localFace(x,z,Math.atan2(w-z,u-x));
  const span=Math.hypot(u-x,w-z);
  const count=Math.ceil((v-y)/.174);
  if (external) {
    // One folded steel sheet per escape flight avoids separate boxes
    // for more than four hundred adjoining treads and risers.
    const side=(d:number) => {
      const line:Vec3[]=[f(0,y,d)];
      for (let i=0;i<count;i++) {
        const h=y+(i+1)*(v-y)/count;
        line.push(f(i*span/count,h,d),f((i+1)*span/count,h,d));
      }
      return line;
    };
    ribbon(g,side(-width/2),side(width/2),mat.frame,(distance,t)=>[distance,width*t]);
  } else {
    const rows:number[]=[];
    for (let i=0;i<=count;i++) {
      for (const offset of [-width/2,width/2]) {
        const [px,,pz]=f(i*span/count,0,offset);
        rows.push(px,pz);
      }
      rows.push(y+Math.min(i+1,count)*(v-y)/count);
    }
    stairFlight(g,mat.floor,mat.silver,.21,rows);
  }
  const structure=external?mat.rust:mat.enamel;
  member(g,structure,lift(a,-.224),lift(b,-.224),width-.021,.322);
  for (const side of [-1,1]) {
    const edge=side*(width/2-.064);
    const low=f(0,y+.103,edge), high=f(span,v+.103,edge);
    member(g,structure,lift(low,-.196),lift(high,-.196),.157,.535);
    if (external) guard(k,low,high,structure,mat.mesh);
    else {
      const angle = Math.atan2(w-z,u-x);
      const sideWall = new THREE.Shape([
        new THREE.Vector2(0,y-.19),new THREE.Vector2(span,v-.19),
        new THREE.Vector2(span,v+1.035),new THREE.Vector2(0,y+1.035),
      ]);
      const wall = new THREE.ExtrudeGeometry(sideWall,{depth:.157,steps:1,bevelEnabled:false});
      g.add(wall.translate(0,0,edge-.0785).rotateY(-angle),structure,[x,0,z]);
      member(g,mat.silver,lift(low,.99),lift(high,.99),.055,.055,true);
      member(g,mat.lamp,lift(low,.841),lift(high,.841),.018,.024);
    }
  }
}

export function powerArtStairs(k:Museum) {
  const { g, mat, slab, depth } = k;
  const [, first,, terrace] = LEVELS;
  staircase(k,[3.21,GROUND,30.51],[-13.115,first,30.51],6.42);
  pair(k,[3.1,18.8],[-13.64,14.4],0);
  // The wedge between the flights contains the original machinery void.
  g.extrude({points:[[-13.22,16.57],[4.225,21.18],[4.225,27.19],[-13.22,27.19]]},GROUND,4.538,mat.plaster);
  g.box([3.08,3.297,5.186],[-11.568,6.324,24.601],mat.plaster);
  g.box([.095,.19,6.179],[4.239,GROUND+.106,24.172],mat.silver);
  slab(-13.102,-10.03,21.986,27.207,first,mat.floor,.24);
  guard(k,[-13.12,first,21.98],[-10.04,first,21.98]);
  guard(k,[-13.12,first,27.189],[-10.04,first,27.189]);
  pair(k,[-11.12,24.42],[3.54,17.21],1,true);
  pair(k,[14.405,2.09],[33.005,2.09],2);
  guard(k,[17.04,terrace,-.217],[32.934,terrace,-.217]);
  guard(k,[17.04,terrace,4.409],[32.934,terrace,4.409]);
  guard(k,[17.04,terrace,-.153],[17.04,terrace,4.345]);

  // Weathering-steel escape flights and landings on the open north side.
  // The three elevated chimney bridges cross between the stair towers.
  const z=-depth-1.324;
  for (const sign of [-1,1]) {
    const x=sign*(ESCAPE_DOOR+.927+3.938);
    for (let i=0;i<PLANT_LEVELS.length-1;i++) {
      const y=PLANT_LEVELS[i],to=PLANT_LEVELS[i+1];
      const middle=(y+to)/2;
      const left=x-sign*3.938, right=x+sign*3.938;
      staircase(k,[left,y,z],[right,middle,z],1.779,true);
      staircase(k,[right,middle,z-1.96],[left,to,z-1.96],1.779,true);
      for (const [u,h] of [[right+sign*.927,middle],[left-sign*.927,to]]) {
        const reach=h===middle?.977:1.451;
        slab(u-.951,u+.951,z-2.884,z+reach,h,mat.rust,.214);
        guard(k,[u-.89,h,z-2.848],[u+.89,h,z-2.848],mat.rust);
        if (h===middle) guard(k,[u-.89,h,z+.931],[u+.89,h,z+.931],mat.rust);
        const edge=u+(h===middle?sign:-sign)*.89;
        guard(k,[edge,h,z-2.823],[edge,h,z+reach-.069],mat.rust);
      }
    }
    // Keep the bend of each half landing completely clear. Posts belong
    // at the perimeter of the platform, on either side of the two flights.
    for (const post of [sign*(ESCAPE_DOOR-.823),x+sign*4.96]) for (const side of [-2.819,.935])
      g.box([.252,39.351,.252],[post,19.706,z+side],mat.frame);
    const edge=z-2.865;
    for(const u of [10.54,16.931]) g.box([.409,46.891,.417],[sign*u,23.636,edge],mat.frame);
    for(let i=0;i<PLANT_LEVELS.length;i++) {
      const h=PLANT_LEVELS[i], high=PLANT_LEVELS[i+1]??47.363;
      g.box([6.676,.418,.422],[sign*13.73,high-.18,edge],mat.frame);
      for(const s of [-1,1])
        g.beam([sign*13.73+s*3.083,h+.133,edge],[sign*13.73-s*3.083,high-.404,edge],.198,mat.silver);
    }
  }
}
