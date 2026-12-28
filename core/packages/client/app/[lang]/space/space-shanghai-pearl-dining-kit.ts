import * as THREE from 'three';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const turn = Math.PI * 2;
export const coreAxis = -.145;
export const level = 267;
export const localFloor = 42.7;
export const at = (radius: number, a: number, y: number): Vec3 =>
  [radius * Math.cos(a), y, radius * Math.sin(a)];
export type Finish = THREE.Material;
type Role = Parameters<typeof regentFinish>[1];

// The shell and room use one rotation about the fixed lift cores. Metres in
// the profiles below are relative to the dining floor, not the street.
export function diningRoom(lots: Lot, material: MaterialFactory, exterior: boolean) {
  const site = block(exterior ? 'Pearl dining facade' : 'Pearl revolving room', [-365,1280], lots, material);
  site.g.group.position.y += level - localFloor;
  const surface = (role: Role, name: string, color: number, light: number, rough = .52, metal = 0) =>
    regentFinish(site.finish(name, color, metal, rough, light), role);
  const m = {
    black: surface('solid','Black lacquer',0x27242a,.16,.22,.18),
    frame: site.finish('Manganese bronze',0x503a40,.54,.26,.25),
    chrome: surface('metal','Brushed stainless',0xb3b7b9,.3,.21,.66),
    brass: surface('metal','Anodised trim',0xba9060,.34,.28,.54),
    ivory: surface('solid','Acoustic ceiling',0xf0e8df,.4,.78),
    shade: surface('solid','Anthracite recess',0x383139,.17,.68),
    marble: surface('calacatta','Midnight marble',0x4d4540,.28,.24,.08),
    timber: surface('oak','Parquet',0xb18258,.33,.38),
    wood: surface('walnut','Cherry veneer',0x9c5633,.32,.32),
    ash: surface('walnut','Black ash',0x473332,.24,.33),
    carpet: surface('rug','Heather carpet',0x938b82,.31,.9),
    leather: surface('cloth','Mushroom leather',0x9e8c76,.31,.61),
    wine: surface('velvet','Mulberry linen',0x742c45,.35,.93),
    mat: surface('linen','Flax placemats',0xd9cbb8,.33,.81),
    china: surface('solid','White porcelain',0xfff8ee,.41,.19),
    gold: surface('solid','Warm pastry',0xdb9759,.35,.66),
    red: surface('solid','Vermilion glaze',0xb73530,.37,.43),
    green: surface('solid','Celadon',0xa1ad65,.32,.55),
    glass: regentGlass(site.finish('Low iron glass',0xc3d5d5,.07,.14,.002)),
    rose: regentGlass(site.finish('Rose observation glass',0xbe748f,.24,.21,.04)),
    lamp: surface('shade','Opal glass',0xffe5c0,.88,.33),
    glow: surface('wick','Warm downlights',0xffdda8,1.2,.31),
    gem: surface('crystal','Cut glass',0xd5cfe1,.48,.18,.37),
    lantern: surface('shade','Ruby glass',0xe04331,.76,.28),
    led: site.finish('Pink edge diodes',0xe173ae,.21,.27,1.65),
  };
  const buffers = new Map<Finish, number[]>();
  let tx=0, ty=localFloor, tz=0, cos=1, sin=0;
  function place(x:number, y:number, z:number, a:number, make:()=>void) {
    const ox=tx, oy=ty, oz=tz, c=cos, s=sin;
    tx+=x*c-z*s; ty+=y; tz+=x*s+z*c;
    cos=c*Math.cos(a)-s*Math.sin(a);
    sin=s*Math.cos(a)+c*Math.sin(a);
    make();
    tx=ox; ty=oy; tz=oz; cos=c; sin=s;
  }
  function station(a:number, r:number, make:()=>void) {
    place(r*Math.cos(a),0,r*Math.sin(a),a,make);
  }
  function triangle(mat:Finish, a:Vec3, b:Vec3, c:Vec3) {
    let p=buffers.get(mat);
    if (!p) { p=[]; buffers.set(mat,p); }
    for (const [x,y,z] of [a,b,c]) p.push(tx+x*cos-z*sin, ty+y, tz+x*sin+z*cos);
  }
  function quad(mat:Finish,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
    triangle(mat,a,b,c); triangle(mat,a,c,d);
  }
  // The contour of a horizontal section runs from +X towards +Z.
  function sides(mat:Finish, a:Vec3[], b:Vec3[], closed=true) {
    for(let i=0;i<a.length-(closed?0:1);i++) {
      const j=(i+1)%a.length;
      quad(mat,a[i],b[i],b[j],a[j]);
    }
  }
  function cap(mat:Finish, p:Vec3[], down=false) {
    for(let i=1;i+1<p.length;i++)
      triangle(mat,p[0],p[down?i:i+1],p[down?i+1:i]);
  }
  function rect(x:number,y:number,z:number,w:number,d:number):Vec3[] {
    return [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
  }
  function box(mat:Finish,x:number,y:number,z:number,w:number,h:number,d:number,ends=3) {
    const a=rect(x,y-h/2,z,w,d), b=rect(x,y+h/2,z,w,d);
    sides(mat,a,b);
    if(ends&1)cap(mat,b);
    if(ends&2)cap(mat,a,true);
  }
  function circle(x:number,y:number,z:number,rx:number,rz:number,n:number):Vec3[] {
    return Array.from({length:n},(_,j)=>[x+Math.cos(turn*j/n)*rx,y,z+Math.sin(turn*j/n)*rz]);
  }
  function cylinder(mat:Finish,x:number,y:number,z:number,rx:number,rz:number,h:number,n=12,ends=3,taper=1) {
    const a=circle(x,y-h/2,z,rx,rz,n), b=circle(x,y+h/2,z,rx*taper,rz*taper,n);
    sides(mat,a,b);
    if(ends&1)cap(mat,b);
    if(ends&2)cap(mat,a,true);
  }
  function ring(mat:Finish,ri:number,ro:number,y:number,n=72,down=false,a0=0,a1=turn,yo=y) {
    for(let i=0;i<n;i++) {
      const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n;
      const l=at(ri,a,y), r=at(ri,b,y), s=at(ro,b,yo), t=at(ro,a,yo);
      if(down)quad(mat,t,s,r,l); else quad(mat,l,r,s,t);
    }
  }
  function skin(mat:Finish,r:number,y0:number,y1:number,n=72,inside=false,a0=0,a1=turn,rt=r) {
    for(let i=0;i<n;i++) {
      const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n;
      const p=at(r,a,y0),q=at(rt,a,y1),s=at(rt,b,y1),t=at(r,b,y0);
      if(inside)quad(mat,t,s,q,p); else quad(mat,p,q,s,t);
    }
  }
  function arc(mat:Finish,ri:number,ro:number,y0:number,y1:number,n=72,a0=0,a1=turn) {
    ring(mat,ri,ro,y1,n,false,a0,a1);
    ring(mat,ri,ro,y0,n,true,a0,a1);
    skin(mat,ri,y0,y1,n,true,a0,a1);
    skin(mat,ro,y0,y1,n,false,a0,a1);
    if(a1-a0<turn-.0001) {
      quad(mat,at(ri,a0,y0),at(ri,a0,y1),at(ro,a0,y1),at(ro,a0,y0));
      quad(mat,at(ro,a1,y0),at(ro,a1,y1),at(ri,a1,y1),at(ri,a1,y0));
    }
  }
  // Narrow members terminate inside a joint, so their end caps are hidden.
  function bar(mat:Finish,a:Vec3,b:Vec3,w:number,depth=w) {
    const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
    const u=new THREE.Vector3(Math.abs(axis.y)>.98?1:0,Math.abs(axis.y)>.98?0:1,0).cross(axis).normalize();
    const v=axis.clone().cross(u).multiplyScalar(-depth/2);
    u.multiplyScalar(w/2);
    const section=(p:Vec3):Vec3[]=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      [p[0]+i*u.x+j*v.x,p[1]+i*u.y+j*v.y,p[2]+i*u.z+j*v.z]);
    sides(mat,section(a),section(b));
  }
  function finish() {
    for(const [mat,positions] of buffers) {
      const geometry=new THREE.BufferGeometry();
      const p=new THREE.Float32BufferAttribute(positions,3);
      geometry.setAttribute('position',p);
      geometry.computeVertexNormals();
      const uv=new THREE.BufferAttribute(new Float32Array(2*p.count),2);
      const normal=geometry.getAttribute('normal');
      const textured=mat.userData.spaceShaderKey?.startsWith('bund-regent-') && !mat.transparent;
      for(let i=0;i<p.count;i++) {
        const x=p.getX(i), y=p.getY(i)-localFloor, z=p.getZ(i), r=Math.hypot(x,z);
        if (!textured) {
          // Horizontal station and profile height remain available on the glazing.
          uv.setXY(i,Math.atan2(z,x)/turn+.5,(y+.2)/4.6);
          continue;
        }
        const up=normal.getY(i);
        const edge=Math.min(1,Math.max(0,(r-11)/9));
        const ambient=.73+.21*edge+.05*up-.19*Math.exp(-Math.abs(y)*5)*(1-Math.abs(up));
        // Soft bounce from the actual inner servery and paired annular coves.
        const food=Math.exp(-((r-12.05)**2)*.64-((y-.92)**2)*1.67);
        const rim=Math.exp(-((r-15.27)**2)*1.2);
        const spot=Math.exp(-((r-18.22)**2)*.47);
        const fill=(.061+.082*edge+.19*food+.064*spot+.087*rim)*(.80+.20*up);
        uv.setXY(i,ambient,fill);
      }
      geometry.setAttribute('uv',uv);
      site.g.add(geometry,mat);
      buffers.delete(mat);
    }
    return site.group();
  }
  return { m,place,station,triangle,quad,sides,cap,rect,box,circle,cylinder,ring,skin,arc,bar,finish };
}
export type Dining = ReturnType<typeof diningRoom>;
