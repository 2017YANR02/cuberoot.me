import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { ribbon } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import { deck, doorLimits, eastEnd, samples, spans, stairLimits, stepsEast, street, westEnd } from './space-shanghai-qichang-bridge-line';
import { mix, type Crossing } from './space-shanghai-qichang-bridge-kit';

function boxGirder({g,m,strip}:Crossing) {
  // Red permeable strip on the river side, grey asphalt on the city side.
  // The worn white lane separator lies in plane with both wearing courses.
  strip(samples,[-2.5,0],[-.335,0],m.walk);
  strip(samples,[-.335,0],[-.251,0],m.traffic);
  strip(samples,[-.251,0],[2.5,0],m.cycle);
  const legs=samples.filter(x=>x>=eastEnd);
  strip(legs,[2.5,0],[2.5,-.21],m.base);
  strip(legs,[2.5,-.21],[-2.5,-.21],m.base);
  strip(legs,[-2.5,-.21],[-2.5,0],m.base);
  // A folded red fascia rolls underneath the slab. The amber joint is a
  // separate recessed face, not another strip on top of the same surface.
  for(const side of [-1,1]){
    const edge=(a:number,h:number,b:number,k:number,mat:THREE.Material)=>{
      if(side===1)strip(spans,[a,h],[b,k],mat);
      else strip(spans,[-b,k],[-a,h],mat);
    };
    edge(2.5,0,2.5,-.091,m.edge);
    edge(2.5,-.091,2.473,-.105,m.red);
    edge(2.473,-.105,2.473,-.129,m.amber);
    edge(2.473,-.129,2.5,-.14,m.red);
    edge(2.5,-.14,2.5,-.245,m.edge);
    edge(2.5,-.245,1.17,-.526,m.red);
    edge(1.17,-.526,.98,-.615,m.web);
  }
  strip(spans,[.98,-.615],[-.98,-.615],m.web);
  // At the springings the box is buried. Close only its visible lip.
  for(const [x,sign] of [[westEnd,1],[eastEnd,-1]]){
    ribbon(g,[deck(x,sign*2.5,0),deck(x,sign*2.5,-.21)],
      [deck(x,-sign*2.5,0),deck(x,-sign*2.5,-.21)],m.red);
  }
}

function bearings({g,m}:Crossing) {
  // Leave the entire ground-level passenger crossing between columns clear.
  // The service drives at 1546 and the path at 1488 are also kept free.
  const crossheads=[1388,1406,1425.8,1446,1465.2,1481.8,1502.2,1531.3,
    1552.9,1569.2,1587.7,1606,1626.7,1646.8];
  for(const x of crossheads) {
    const [u,y,z]=deck(x);
    if(y<street+.755)continue;
    const top=y-.615;
    // Each taper bears on its own flared shoe. Select a paired head at
    // the two supports either side of the long ferry opening.
    const shoulder=x===1502.2 || x===1531.3;
    const size=shoulder?.377:.303;
    const sole=top-.36;
    const post=new THREE.CylinderGeometry(size*.91,size,sole+.25,12,1);
    g.add(post,m.red,[u,(sole-.25)/2,z]);
    g.add(new THREE.CylinderGeometry(size*1.27,size*1.4,.245,12),m.base,[u,-.064,z]);
    g.add(new THREE.CylinderGeometry(size*1.15,size*1.15,.051,12),m.web,[u,.079,z]);
    g.add(new THREE.CylinderGeometry(size*1.5,size*.91,.186,12),m.red,[u,sole+.089,z]);
    const w=shoulder?1.79:1.31;
    g.box([.83,.137,w],[u,top-.114,z],m.red);
    for(const off of [-.315,.315])g.box([.5,.055,.42],[u,top-.022,z+off],m.black);
    if(y>1.25) {
      // Zinc inspection cover and fasteners on the removable shoe.
      for(let j=0;j<6;j++){
        const phi=(j+.5)*Math.PI/3;
        const bolt=new THREE.CylinderGeometry(.019,.019,.037,6,1);
        g.add(bolt,m.zinc,[u+size*1.081*Math.cos(phi),.121,z+size*1.081*Math.sin(phi)]);
      }
    }
    if(y>2) {
      g.box([.13,.17,.067],[u+size*.918,.368,z],m.web);
      g.box([.094,.128,.021],[u+size*.918+.036,.368,z],m.zinc);
    }
    if(y>2.12) {
      // The bottom flange sits over the centre line of the bearing.
      for(const s of [-1,1]) {
        member(g,m.web,deck(x+.18,s*.963,-.597),deck(x+.18,s*2.35,-.294),.085,.079);
        member(g,m.web,deck(x-.18,s*.963,-.597),deck(x-.18,s*2.35,-.294),.085,.079);
      }
    }
    if(shoulder){
      for(const s of [-1,1])member(g,m.red,[u,sole-.29,z+s*.26],[u,top-.182,z+s*.753],.26,.196);
    }
  }
  // Tapered abutment cheeks follow the grade at the exposed ends.
  for(const range of [[westEnd,1388],[1646.8,eastEnd]]){
    const xs=spans.filter(x=>x>=range[0]&&x<=range[1]);
    for(const s of [-1,1]){
      const top=xs.map(x=>deck(x,s*1.62,-.417));
      const bottom=top.map(([x,,z]):Vec3=>[x,-.26,z]);
      ribbon(g,s===1?top:bottom,s===1?bottom:top,m.base);
    }
  }
}

// Folded vertical balusters. Open ends terminate under the cap and inside
// the toe rail. Generating one geometry also keeps the worker's memory flat.
function balusters({g,m}:Crossing, parts:Vec3[][]) {
  const pos:number[]=[],uv:number[]=[];
  for(const line of parts){
    const lengths=[0];
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      lengths.push(lengths[i-1]+Math.hypot(b[0]-a[0],b[2]-a[2]));
    }
    const arc=lengths[lengths.length-1],bays=Math.ceil(arc/2.15),pitch=arc/bays/13;
    let i=1;
    for(let k=0;k<=bays*13;k++){
      const s=Math.min(arc,k*pitch);
      while(i<line.length-1 && lengths[i]<s)i++;
      const a=line[i-1],b=line[i], len=lengths[i]-lengths[i-1];
      const [x,y,z]=mix(a,b,(s-lengths[i-1])/len);
      const major=k%13===0,dx=(b[0]-a[0])/len,dz=(b[2]-a[2])/len;
      const w=major?.026:.011,d=major?.034:.018;
      const point=(j:number,t:number)=>{
        const u=j===0||j===3?-w:w,v=j<2?-d:d;
        pos.push(x+dx*u-dz*v,y+(t?1.079:major?.017:.09),z+dz*u+dx*v);
        uv.push(j*.25,t);
      };
      for(let j=0;j<4;j++){
        const next=(j+1)%4;
        point(j,0); point(j,1); point(next,0);
        point(next,0); point(j,1); point(next,1);
      }
    }
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geom.computeVertexNormals();
  g.add(geom,m.pickets);
}

function parapets(k:Crossing) {
  const {section,m}=k, parts:Vec3[][]=[];
  for(const s of [-1,1]) {
    // Channels stop at the actual openings instead of crossing the doors.
    const ranges=s===1 ? [[westEnd,stairLimits[0]],[stairLimits[1],doorLimits[0]],[doorLimits[1],eastEnd]]
      : [[westEnd,stepsEast[0]],[stepsEast[1],eastEnd]];
    for(const [a,b] of ranges) {
      const xs=spans.filter(x=>x>=a&&x<=b);
      const mid=2.43*s;
      section(xs,mid-.06,mid+.06,0,.048,m.red);
      section(xs,mid-.033,mid+.033,.084,.046,m.zinc);
      section(xs,mid-.061,mid+.061,1.068,.066,m.cap);
      const inner=mid-s*.048;
      section(xs,inner-.012,inner+.012,1.047,.021,m.amber);
      parts.push(xs.map(x=>deck(x,mid)));
    }
  }
  balusters(k,parts);
}

function roadMarks({g,m}:Crossing) {
  // Oblique bars appear at the transition from the approach to the
  // terrace. The line is projected onto each consecutive pair of samples.
  const top=(x:number,t:number):Vec3=>{
    const i=samples.findIndex(s=>s>x);
    const a=samples[i-1],b=samples[i];
    return mix(deck(a,t,.009),deck(b,t,.009),(x-a)/(b-a));
  };
  for(const [sx,dir] of [[1499.9,-1],[1529.18,1]]){
    for(let i=0;i<5;i++){
      const x=sx+i*dir*.56;
      ribbon(g,[top(x,-.184),top(x+.239,-.184)],[top(x+.966,2.337),top(x+1.205,2.337)],m.traffic);
    }
  }
  // At the low abutments the anti-slip insert is flush to within 8 mm.
  for(const x of [1380.48,1446.08,1502.13,1531.19,1587.82,1650.59]){
    for(const [a,b,mat] of [[0,.022,m.zinc],[.022,.064,m.black],[.064,.086,m.zinc]] as const) {
      ribbon(g,[top(x+a,-2.353),top(x+b,-2.353)],[top(x+a,2.353),top(x+b,2.353)],mat);
    }
  }
}

export function span(k:Crossing) {
  boxGirder(k);
  bearings(k);
  parapets(k);
  roadMarks(k);
}
