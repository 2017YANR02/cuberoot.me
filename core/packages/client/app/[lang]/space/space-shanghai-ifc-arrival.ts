import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, front, localFace, scaled, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { arrivalKit, box, collar, core, floor, origin, pair, shift, type Arrival } from './space-shanghai-ifc-arrival-kit';
import { banks } from './space-shanghai-ifc-arrival-lifts';
import { orchid, painting, waiting } from './space-shanghai-ifc-arrival-art';
import { arrivalDoors } from './space-shanghai-ifc-arrival-doors';

// Shanghai IFC phase two, Century Avenue. The office core, faceted stone
// leaves, honey portal, hanging coffers and orchid follow the photographs
// of SHKP, ifc Residence and Pacifici. Dimensions are sight estimates fitted
// to the existing perimeter of way 423304682. No additional external mass.
export function ifcArrival(lots: Lot, material: MaterialFactory, font: Font) {
  const kit=arrivalKit(lots,material,font);
  lining(kit);
  ceiling(kit,localFace(0,-15.03,0),-18.61,13.64,18,1);
  ceiling(kit,localFace(-15.03,0,Math.PI/2),-core,12.42,14,-1);
  columns(kit);
  arrivalDoors(kit);
  banks(kit);
  waiting(kit);
  orchid(kit);
  return kit.complete();
}

const eastEnd=22.662, westEnd=18.431;

// Clip real slabs to the glass line. In particular, the diagonal taxi
// entrance must not sit above a rectangular patch protruding into the road.
function clip(line: Plan, l: number, r: number, b: number, t: number) {
  let rows: Plan=[[l,b],[l,t],[r,t],[r,b]];
  for (let i=0;i<line.length && rows.length;i++) {
    const a=line[i], q=line[(i+1)%line.length];
    const side=(v: Point)=>(v[0]-a[0])*(q[1]-a[1])-(v[1]-a[1])*(q[0]-a[0]);
    const next: Plan=[];
    for(let j=0;j<rows.length;j++) {
      const u=rows[j], v=rows[(j+1)%rows.length], du=side(u), dv=side(v);
      if(du>=0) next.push(u);
      if((du>0 && dv<0) || (du<0 && dv>0)) next.push(between(u,v,du/(du-dv)));
    }
    rows=next;
  }
  return rows;
}

function plane(m: Members, shape: Plan, y: number, down=false) {
  const p=down ? shape.slice().reverse() : shape;
  for(let i=2; i<p.length; i++) {
    const [x,z]=p[0], [a,b]=p[i-1], [c,d]=p[i];
    if (Math.abs((a-x)*(d-z) - (b-z)*(c-x)) < .000001) continue;
    m.triangle([x,y,z],[a,y,b],[c,y,d],x,z,a,b,c,d);
  }
}

function lining(k: Arrival) {
  const { m,glassLine }=k;
  for(const [left,right,start,end] of [
    [-23,eastEnd,-23.42,-core], [-23,-core,-core,westEnd],
  ]) {
    const polygon=clip(glassLine,left,right,start,end);
    plane(m.stone,polygon,floor-.003);
    plane(m.white,polygon,8.676,true);
    const rows=Math.round((end-start)/1.288), cols=Math.round((right-left)/1.264);
    const dx=(right-left)/cols, dz=(end-start)/rows;
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
      const x=left+i*dx, z=start+j*dz;
      const cut=clip(glassLine,x+.002,x+dx-.002,z+.002,z+dz-.002);
      plane((i+2*j)%5<2?m.grain:m.polish,cut,floor);
    }
  }
  box(m.shadow,origin,(-core+eastEnd)/2,.214,-core-.213,eastEnd+core,.011,.441);
  box(m.shadow,origin,-core-.217,.214,(-core+westEnd)/2,.421,.011,westEnd+core);
  box(m.brass,origin,(-core+eastEnd)/2,.216,-core-.441,eastEnd+core,.008,.021);
  box(m.brass,origin,-core-.451,.216,(-core+westEnd)/2,.021,.008,westEnd+core);

  function returnWall(f: Face, width: number) {
    box(m.stone,f,0,4.593,-.184,width,8.822,.349);
    box(m.smoke,f,0,.331,.013,width,.237,.051);
    const n=Math.ceil(width/1.27);
    for(let i=0;i<n;i++) for(let j=0;j<5;j++) {
      box(m.cream,f,width*((i+.5)/n-.5),1.269+j*1.664,.017,width/n-.01,1.654,.066);
    }
  }
  returnWall(localFace((eastEnd+core)/2,-core,Math.PI),eastEnd-core+.035);
  returnWall(localFace(-core,(westEnd+core)/2,Math.PI/2),westEnd-core+.011);
  const art=localFace(eastEnd,-13.539,Math.PI/2);
  returnWall(art,4.224);
  painting(k,art);
  returnWall(localFace(-16.768,westEnd,Math.PI),10.656);
  // Scribe the blind ends to the angled returns on the old shell. A small
  // setback keeps the concealed stone clear of the outside glass surface.
  const rebate=scaled(glassLine,.9998);
  for (const points of [
    clip(rebate,eastEnd-.007,24,-16,-core),
    clip(rebate,-22.46,-22.06,18.394,18.741),
  ]) k.g.extrude({points},.169,8.744,m.stone.material);
}

function ceiling({m}: Arrival, f: Face, start: number, end: number, n: number, inward: number) {
  const span=end-start, u=(start+end)*.5, pitch=span/n;
  box(m.joint,f,u,8.551,0,span-.019,.236,7.165);
  for(const side of pair) {
    box(m.oak,f,u,8.393,3.282*side,span-.02,.234,.596);
    box(m.joint,f,u,8.328,3.563*side,span-.015,.177,.073);
    box(m.warm,f,u,8.534,3.589*side,span-.14,.039,.067);
  }
  for(let j=0;j<n;j++) {
    const x=start+pitch*(j+.5);
    for(let i=0;i<4;i++) {
      box(m.oak,f,x,8.426,(i-1.5)*1.476,pitch-.058,.118,1.421);
    }
    for(const side of pair) {
      const u=x+side*.379;
      collar(m.nickel,f,u,8.261,3.087*inward,.095,.052,10);
      collar(m.black,f,u,8.225,3.087*inward,.077,.024,10);
      collar(m.light,f,u,8.209,3.087*inward,.044,.016,10);
    }
    if (j%2) continue;
    // Four cherry rows, interrupted by alternating long black grilles
    // and pendants. The opal centre hangs below a real metal reflector.
    box(m.smoke,f,x,8.344,0,.278,.12,3.116);
    box(m.black,f,x,8.263,0,.234,.062,3.048);
    for (const side of pair) {
      for(let i=0;i<4;i++) box(m.nickel,f,x,8.231,side*(.819+i*.193),.193,.019,.048);
      box(m.brass,f,x,8.277,.707*side,.124,.15,.043);
    }
    if (j%4===0) box(m.light,f,x,8.202,0,.208,.106,1.391);
    else for(const s of pair) collar(m.warm,f,x,8.221,.917*s,.078,.031,10);
  }
}

function columns({m,base,sign}: Arrival) {
  for(const edge of [3,6]) {
    const facade=front(base[edge+1],base[edge]);
    for(const s of pair) {
      const besideArt = edge===3 && s===-1;
      const u=s*(besideArt ? 6.936 : edge===3 ? 8.276 : 8.34);
      const f=shift(facade,u,besideArt ? -3.037 : edge===3 ? -3.367 : -3.405);
      // A stone sleeve, octagonal in plan, with four dark circular vents
      // let into the inclined face on either side of the drum.
      const r=1.252, short=.693;
      box(m.stone,f,0,4.427,0,1.88,8.43,1.88);
      const cut: Plan=[
        [-short,-r],[short,-r],[r,-short],[r,short],[short,r],[-short,r],[-r,short],[-r,-short],
      ];
      for(let j=0;j<8;j++) {
        const [x,z]=cut[j], [a,b]=cut[(j+1)%8];
        const span=Math.hypot(a-x,b-z);
        const leaf=shift(f,(a+x)/2,(b+z)/2,Math.atan2(z-b,x-a));
        box(m.shadow,leaf,0,.256,-.061,span-.007,.089,.123);
        for(let i=0;i<6;i++) box(m.cream,leaf,0,.996+1.4*i,-.06,span-.004,1.396,.119);
        if((j===1 && s<0) || (j===7 && s>0)) {
          for(const y of [4.649,5.409,6.169,6.929]) {
            m.brass.strut(leaf(0,y,-.011),leaf(0,y,.024),.287,14);
            m.black.strut(leaf(0,y,.016),leaf(0,y,.04),.214,12);
            for(const d of [-.043,0,.043]) box(m.smoke,leaf,0,y+d,.043,.153,.017,.023);
          }
        }
        if(edge===3 && s>0 && j===4) {
          sign(leaf,0,2.53,.011,'8',.34,.461,m.smoke,.036);
        }
      }
    }
  }
}
