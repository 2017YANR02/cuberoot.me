import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './space-state';
import { panel, type Face } from './space-shanghai-block';
import { both, pi, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';

type Material = THREE.Material;

// Keep the rounded upholstery, tile, door and millwork in the same local
// frame as the walls. All pieces go directly to the site's material batches.
export function fittings({g,m}: Waldorf, f: Face) {
  const origin=f(0,0), axis=f(1,0);
  const rotation=-Math.atan2(axis[2]-origin[2],axis[0]-origin[0]);
  const solid = (mat: Material, at: Vec3, geo: THREE.BufferGeometry) =>
    g.add(geo.rotateY(rotation),mat,f(...at));
  function box(mat: Material, at: Vec3, size: Vec3, r = 0, tilt = 0, roll = 0) {
    if (r===0 && !tilt && !roll) return panel(g,f,size,at,mat);
    const geo=r>0?new RoundedBoxGeometry(...size,1,Math.min(r,Math.min(...size)*.475)):new THREE.BoxGeometry(...size);
    solid(mat,at,geo.rotateX(tilt).rotateZ(roll));
  }
  function drum(mat: Material, at: Vec3, r: number, h: number, base = r, n = 12, ratio = 1) {
    solid(mat,at,new THREE.CylinderGeometry(r,base,h,n).scale(1,1,ratio));
  }
  function oval(mat: Material, at: Vec3, size: Vec3, n = 9) {
    solid(mat,at,new THREE.SphereGeometry(1,n,Math.max(4,Math.round(n*.6))).scale(...size));
  }
  function loop(mat: Material, at: Vec3, r: number, thickness: number, vertical = false, n = 20) {
    solid(mat,at,new THREE.TorusGeometry(r,thickness,5,n).rotateX(vertical?0:pi/2));
  }
  function rod(mat: Material, a: Vec3, b: Vec3, width: number, round = false) {
    g.beam(f(...a),f(...b),width,mat,width,round);
  }
  function lamp(x: number, y: number, z: number, height: number, radius: number) {
    const centre: Vec3=[x,y,z];
    solid(m.opal,centre,new THREE.CylinderGeometry(radius,radius,height,10,1,true));
    for(const side of both) {
      drum(m.bronze,[x,y+side*height*.49,z],radius*1.075,height*.057,radius*1.075,9);
      rod(m.gold,[x+side*radius,y-height/2,z],[x+side*radius,y+height/2,z],.017);
    }
  }
  // A shallow upper arc with distinct jambs and a square threshold.
  function arch(mat: Material, x: number, y: number, z: number, width: number, height: number,
    depth: number, opening: number, clear: number, radius: number) {
    const a=width/2,u=opening/2;
    const shape=new THREE.Shape();
    shape.moveTo(-a,0);
    shape.lineTo(-u,0); shape.lineTo(-u,clear-radius);
    shape.quadraticCurveTo(-u,clear,-u+radius,clear);
    shape.lineTo(u-radius,clear);
    shape.quadraticCurveTo(u,clear,u,clear-radius);
    shape.lineTo(u,0); shape.lineTo(a,0);
    shape.lineTo(a,height); shape.lineTo(-a,height); shape.closePath();
    solid(mat,[x,y,z-depth/2],new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:4}));
  }
  function doorLeaf(x: number,y: number,z: number,width: number,h: number,hinge: number) {
    const w=width/2;
    const shape=new THREE.Shape();
    shape.moveTo(-w,0); shape.lineTo(w,0); shape.lineTo(w,h); shape.lineTo(-w,h); shape.closePath();
    for (const [low,high,r] of [[.088,.794,.068],[.914,h-.072,Math.min(.28,w*.55)]]) {
      const p=new THREE.Path(), a=w-.069;
      p.moveTo(-a+r,low); p.lineTo(a-r,low); p.quadraticCurveTo(a,low,a,low+r);
      p.lineTo(a,high-r); p.quadraticCurveTo(a,high,a-r,high);
      p.lineTo(-a+r,high); p.quadraticCurveTo(-a,high,-a,high-r);
      p.lineTo(-a,low+r); p.quadraticCurveTo(-a,low,-a+r,low);
      shape.holes.push(p);
    }
    solid(m.bronze,[x,y,z-.041],new THREE.ExtrudeGeometry(shape,{depth:.082,bevelEnabled:false,curveSegments:3}));
    solid(m.clear,[x,y+h/2,z],new THREE.PlaneGeometry(width-.09,h-.12));
    if(hinge) {
      const u=x+hinge*(w-.105);
      rod(m.gold,[u,y+.82,z+.119],[u,y+1.39,z+.119],.034,true);
      for(const a of [.853,1.36]) rod(m.bronze,[u,y+a,z+.026],[u,y+a,z+.12],.029);
    }
  }
  function pot(x: number, y: number, z: number, scale: number, tall=false) {
    const s=scale;
    drum(m.bronze,[x,y+.268*s,z],.33*s,.54*s,.264*s);
    drum(m.gold,[x,y+.51*s,z],.337*s,.02*s);
    if (tall) {
      rod(m.timber,[x,y+.53*s,z],[x,y+1.66*s,z],s*.065,true);
      for(let j=0;j<6;j++){
        const a=2.4*j, r=s*(.329-.021*j);
        const u=x+Math.cos(a)*r,d=z+Math.sin(a)*r,h=y+s*(1.27+.119*j);
        rod(m.timber,[x,y+1.14*s,z],[u,h,d],.027*s);
        oval(j%3?m.leaves:m.lime,[u,h,d],[s*.287,s*.364,s*.279],6);
      }
      for(const side of both) {
        const tip:Vec3=[x+side*.251*s,y+(2.005+.067*side)*s,z-.195*s];
        rod(m.timber,[x,y+1.58*s,z],tip,.021*s);
        solid(m.leaves,tip,new THREE.IcosahedronGeometry(s*.267).scale(1,.849,1.241));
      }
    } else {
      oval(m.leaves,[x,y+.972*s,z],[s*.36,s*.654,s*.36],10);
    }
  }
  function bouquet(x: number,y: number,z: number,s: number) {
    drum(m.ivory,[x,y+.08*s,z],.086*s,.158*s,.113*s);
    for(let j=0;j<8;j++){
      const a=2.4*j,r=s*(.118-.009*j),b=x+r*Math.cos(a),d=z+r*Math.sin(a);
      const h=y+(.202+j*.011)*s;
      rod(m.leaves,[x,y+.148*s,z],[b,h,d],.012*s);
      oval([m.lime,m.rose,m.ivory,m.lime][j%4],[b,h,d],[.059*s,.052*s,.058*s],6);
    }
  }
  return { solid,box,drum,oval,loop,rod,lamp,arch,doorLeaf,pot,bouquet };
}

export function clubChair(k: Waldorf, f: Face, cloth: Material, legs = k.m.bronze) {
  const { m }=k;
  const {box,rod}=fittings(k,f);
  for(const x of both) for(const z of both) rod(legs,[x*.296,.001,z*.29],[x*.251,.364,z*.231],.047);
  box(cloth,[0,.385,0],[.69,.17,.644],.079);
  box(cloth,[0,.622,-.295],[.713,.435,.135],.063,-.125);
  for(const side of both) {
    rod(legs,[side*.319,.42,-.26],[side*.319,.64,-.225],.041);
    rod(legs,[side*.321,.414,.177],[side*.321,.555,.174],.043);
    rod(legs,[side*.324,.644,-.249],[side*.324,.557,.204],.059);
  }
  if (legs===m.bronze) box(m.linen,[0,.541,-.177],[.51,.224,.12],.042,-.21);
}

export function tulipTable(k: Waldorf, f: Face, surface:Material, radius:number, h:number) {
  const {m}=k;
  const {drum}=fittings(k,f);
  drum(m.bronze,[0,.028,0],radius*.46,.055,radius*.508,12);
  drum(m.bronze,[0,h*.21,0],.053,h*.32,radius*.316);
  drum(m.gold,[0,h*.556,0],.041,h*.42,.054);
  drum(m.bronze,[0,h*.84,0],radius*.32,h*.193,.048);
  drum(m.gold,[0,h-.047,0],radius*.982,.016,radius*.967,14);
  drum(surface,[0,h-.02,0],radius,.042,radius,16);
}

export function divan(k: Waldorf, f: Face, width: number, cloth: Material, pillow = k.m.jade) {
  const {m}=k;
  const {box}=fittings(k,f);
  box(m.bronze,[0,.078,0],[width-.226,.151,.598]);
  box(cloth,[0,.229,0],[width,.22,.829],.09);
  box(cloth,[0,.385,.049],[width-.072,.17,.677],.074);
  box(cloth,[0,.59,-.304],[width,.66,.21],.09,-.08);
  for(const side of both) {
    box(cloth,[side*(width/2-.083),.481,-.032],[.168,.287,.672],.069);
    box(side===1?pillow:m.linen,[side*(width/2-.409),.637,-.109],[.408,.383,.144],.065,-.277,-.107*side);
  }
}

export function readingLamp(k: Waldorf, f: Face, height: number) {
  const {drum,rod}=fittings(k,f);
  drum(k.m.bronze,[0,.017,0],.137,.034,.153);
  rod(k.m.gold,[0,.03,0],[0,height-.12,0],.039,true);
  drum(k.m.opal,[0,height-.108,0],.144,.217,.205,16);
  drum(k.m.sill,[0,height-.216,0],.207,.015,.207,16);
}
