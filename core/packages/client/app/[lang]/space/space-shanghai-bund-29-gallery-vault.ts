import * as THREE from 'three';
import { move, pair, seq } from './space-bund-indochine-kit';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import { eastEnd, half, level, soffit, westEnd, type Gallery } from './space-shanghai-bund-29-gallery-kit';

// All 13 weather caps, nine external longitudinals and the lead flashings
// remain on the old building. These dimensions coincide with roofLight().
const start=11.855, end=28.81, span=end-start, mid=(start+end)/2;
const spring=20.144-level;
const edge=3.546, near=12.072, far=28.593;
const arc:Point[]=seq(17).map(i=>{
  const a=(i-8)*.092;
  return [5.522*Math.sin(a),spring+5.522*(Math.cos(a)-Math.cos(.736))];
});
const path=(points:Point[])=>new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));

function steelwork(k:Gallery, f:Face) {
  const {g,m,box,place}=k;
  const curve=(d:number,drop=0)=>arc.map(([x,y])=>f(x,y-drop,d));
  ribbon(g,curve(start),curve(end),m.glass);
  for(const [i,[x,y]] of arc.entries()) {
    if(i%2)continue;
    box(f,x,y-.053,mid,.044,.081,span-.061,m.metal);
  }
  const flange=path([...arc.map(([x,y]):Point=>[x,y-.012]),
    ...arc.slice().reverse().map(([x,y]):Point=>[x,y-.172])]);
  for(const i of seq(13)) {
    const d=start+i*span/12;
    place(f,new THREE.ExtrudeGeometry(flange,{depth:.053,bevelEnabled:false}),[0,0,d-.0265],m.metal);
    if(i>0 && i<12) {
      for(const s of pair) {
        box(f,s*3.49,spring-.021,d,.112,.294,.123,m.metal);
        box(f,s*3.472,spring-.18,d,.15,.046,.21,m.steel);
        place(f,new THREE.CylinderGeometry(.037,.037,.05,8).rotateX(Math.PI/2),
          [s*3.49,spring+.048,d+.066],m.steel);
      }
    }
    if(i===12 || i%2)continue;
    // Six alternating bays of partly drawn cloth. The three inner straps
    // run in the arch tracks just below the double glazing.
    const a=d+.06,b=d+span/12-.086;
    ribbon(g,curve(a,.114),curve(b,.114),m.shade);
    for(const v of [a+.015,a+(b-a)*.47,b-.012]) {
      ribbon(g,curve(v-.009,.129),curve(v+.009,.129),m.steel);
    }
  }
  for(const s of pair) {
    const d=s<0?start:end;
    place(f,new THREE.ShapeGeometry(path(arc)),[0,0,d],m.glass);
    const cross=move(f,0,d,s<0?0:Math.PI);
    box(cross,0,spring+.731,.046,5.259,.066,.092,m.metal);
    box(cross,0,spring+.703,.043,.071,1.41,.104,m.metal);
    box(cross,0,spring+.037,.104,7.163,.074,.075,m.steel);
    // The six end stiles already exist on the restored bank.
    for(const x of [-1.012,1.012]) {
      for(const y of [spring+.229,spring+1.096]) {
        box(cross,x,y,.133,.099,.064,.031,m.steel);
      }
    }
  }
}

function returns(k:Gallery,f:Face) {
  const {g,m,box,place}=k;
  const width=half+.105;
  const h=spring-soffit;
  for(const s of pair) {
    box(f,s*(width+edge)/2,soffit+h*.5,mid,width-edge,h,far-near+.084,m.white);
    // Side soffit shadows run behind the moulded rolls.
    box(f,s*(width+edge)/2,soffit-.094,mid,width-edge,.19,far-near+.064,m.white);
    const d=s<0?near:far, outer=s<0?eastEnd-.083:westEnd+.083;
    box(f,0,soffit+.206,(d+outer)/2,width*2,.412,Math.abs(d-outer),m.white);
    const endWall=move(f,0,d,s<0?0:Math.PI);
    box(endWall,0,soffit+h*.5,-.197,edge*2+.107,h,.394,m.white);
    if(s>0) {
      box(endWall,0,soffit+.392,.003,6.565,.145,.012,m.metal);
      for(const j of seq(4)) {
        k.strip(endWall,0,soffit+.334+j*.038,.018,6.565,.017,.032,m.steel,'x');
        box(endWall,-2.491+1.661*j,soffit+.393,.025,.033,.164,.038,m.white);
      }
    }
    for(const x of [-2.52,-.841,.841,2.52]) {
      // Frosted wall cups below the end windows.
      box(endWall,x,spring-.673,.039,.067,.107,.101,m.gilt);
      k.profile(endWall,[[.018,0],[.061,.035],[.085,.143],[.068,.212],[.018,.23]],
        [x,spring-.671,.101],m.shadeLight,9);
      const u=x+.116;
      place(f,new THREE.CylinderGeometry(.098,.098,.027,12),[u,soffit-.006,d+s*.871],m.metal);
      place(f,new THREE.CylinderGeometry(.079,.076,.019,12),[u,soffit-.022,d+s*.871],m.shadeLight);
    }
  }
  // One closed ring per change of section gives four true mitres.
  const outline=(rise:number,p:number)=>{
    const y=rise-.453;
    const x=edge-p,a=near+p,b=far-p;
    return [f(-x,y,a),f(x,y,a),f(x,y,b),f(-x,y,b),f(-x,y,a)];
  };
  const section:Point[]=[
    [5.74,-.007],[5.746,.062],[5.781,.094],[5.824,.094],[5.84,.07],
    [5.865,.07],[5.884,.119],[5.921,.134],[5.987,.152],[6.025,.188],
    [6.063,.223],[6.088,.224],[6.106,.258],[6.14,.258],[6.145,.194],
    [6.168,.198],[6.194,.26],[6.233,.278],[6.268,.278],[6.29,.32],
    [6.35,.32],[6.368,.293],[6.379,-.003],
  ];
  for(const [i,current] of section.entries()) {
    if(i)ribbon(g,outline(...current),outline(...section[i-1]),m.white);
  }
}

export function glassVault(k:Gallery,f:Face) {
  returns(k,f);
  steelwork(k,f);
}
