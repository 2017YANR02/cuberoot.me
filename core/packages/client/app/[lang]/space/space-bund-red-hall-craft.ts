import * as THREE from 'three';
import { block, localFace, onFace, panel, removeCollinearCaps, type Face, type Lot, type Point } from './space-shanghai-block';
import { plantMaterial } from './space-shanghai-planting';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { redHallFinish, redHallHeading } from './space-bund-red-hall-finish';

export const face = localFace(0,0,0);
export const north = localFace(0,-11.8,Math.PI);
export const south = localFace(0,11.8,0);
export const each = (n:number) => Array.from({length:n},(_,i)=>i);
export const both = [-1,1];
export const terrace = 4.39;
export const stoop = 5.90;
export const pitch = 3.261;
export const spring = [9.012,13.284,17.354];
export const levels = [stoop,10.593,14.812,19.162];

export type Mat = THREE.Material;
export type Studio = ReturnType<typeof stoneYard>;

export function arc(x:number,y:number,rx:number,ry:number,n=14,start=0,end=Math.PI):Point[] {
  return each(n+1).map(i=>{
    const a=start+(end-start)*i/n;
    return [x-rx*Math.cos(a), y+ry*Math.sin(a)];
  });
}

export function at(base:Face,x:number,d=0):Face {
  return (u,y,z=0)=>base(x+u,y,z+d);
}

export function rect(x:number,lo:number,hi:number,w:number):Point[] {
  return [[x-w/2,lo],[x-w/2,hi],[x+w/2,hi],[x+w/2,lo]];
}

export function lightOpening(x:number,bottom:number,top:number,width:number,rise=0):Point[] {
  if(!rise)return rect(x,bottom,top,width);
  return [[x-width*.5,bottom],...arc(x,top-rise,width*.5,rise,rise>.4?14:8),[x+width*.5,bottom]];
}

// Build in the red building's long-axis frame. The ground and stairs
// share the same measured frame with the next parcel to the east.
export function stoneYard(lots:Lot,material:MaterialFactory) {
  const {g,finish,group} = block('Huangpu 106',[-1026.15,823.5],lots,material);
  g.group.position.y=0;
  function paint(role:Parameters<typeof redHallFinish>[1],name:string,color:number,
    metal=.034,rough=.793,light=.025) {
    return redHallFinish(finish(name,color,metal,rough,light),role);
  }
  const m={
    brick:paint('brick','water struck brick',0xc0715b),
    red:paint('brick','rubbed brick',0xcb7961,.02,.826,.036),
    depth:paint('brick','arcade shadow',0x874633,.02,.84,.029),
    light:paint('stone','limestone arris',0xe1d1bf,.02,.802,.062),
    carve:paint('stone','stone carving',0xbda78c,.035,.772,.031),
    ochre:paint('stone','warm sandstone',0xa28c73,.034,.876,.033),
    white:paint('ashlar','granite plinth',0xdcd1c3,.034,.794,.063),
    grey:paint('ashlar','grey building',0xb6b4ac,.027,.808,.027),
    greyEdge:paint('stone','fluted piers',0xcac6bd,.048,.762,.079),
    shadow:finish('umbrage',0x342d2a,.033,.844,.024),
    gutter:finish('rainwater heads',0x423834,.533,.547,.036),
    rail:finish('cast iron',0x373432,.417,.426,.048),
    copper:paint('copper','patinated mansard',0x566067,.466,.532,.036),
    rib:paint('copper','standing seams',0x70787a,.432,.451,.059),
    frame:paint('oak','dark teak',0x49312a,.093,.592,.046),
    oak:paint('oak','shutter leaves',0x764938,.063,.641,.084),
    brass:finish('aged bronze',0xb38a51,.603,.398,.172),
    window:[
      paint('sash','quiet panes',0x34414b,.282,.294,.034),
      paint('sash','silk curtains',0x675a50,.231,.326,.294),
      paint('sash','warm windows',0x554c45,.167,.373,.755),
      paint('sash','sky glazing',0x475661,.342,.332,.051),
    ],
    paving:paint('paving','limestone flags',0xb9b0a8,.037,.797,.077),
    trim:paint('paving','plaza inlay',0x8d8379,.036,.876,.069),
    path:paint('paving','courtyard',0xd5c9b9,.019,.841,.075),
    gold:finish('baffled luminaires',0xffd9a1,.129,.364,2.382),
    hedge:paint('shrub','dark hedges',0x485c2e,.023,.874,.061),
    buds:paint('shrub','boxwood tips',0x859433,.029,.731,.094),
    leaf:plantMaterial(finish('zelkova crowns',0x606d3a,.016,.897,.008)),
    silver:paint('shrub','silverleaf',0x738455,.032,.846,.076),
    bloom:finish('white flowers',0xf5ead5,.011,.861,.163),
    plaque:finish('number plates',0xdbaa65,.486,.476,.296),
    bark:finish('garden stems',0x553e31,.063,.961,.037),
  };
  const box=(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat)=>
    panel(g,f,[w,h,d],[x,y,z],mat);
  const rod=(f:Face,a:Vec3,b:Vec3,w:number,mat:Mat,d=w,round=false)=>
    g.beam(f(...a),f(...b),w,mat,d,round);
  const bead=(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,n=7)=>
    g.add(new THREE.SphereGeometry(.5,n,5).scale(w,h,d),mat,f(x,y,z));
  const drum=(f:Face,x:number,y:number,z:number,r:number,h:number,mat:Mat,rTop=r,n=10)=>
    g.add(new THREE.CylinderGeometry(rTop,r,h,n),mat,f(x,y,z));
  const ring=(f:Face,x:number,y:number,z:number,r:number,w:number,mat:Mat,n=16,stretch=1)=>
    onFace(g,f,new THREE.TorusGeometry(r,w,5,n).scale(1,stretch,1).translate(x,y,z),mat);
  function skin(f:Face,outline:Point[],back:number,front:number,mat:Mat,holes:Point[][]=[]) {
    const vectors=(points:Point[])=>points.map(([x,y])=>new THREE.Vector2(x,y));
    const shape=new THREE.Shape(vectors(outline));
    for(const hole of holes) shape.holes.push(new THREE.Path(vectors(hole)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:front-back,bevelEnabled:false});
    removeCollinearCaps(geo);
    onFace(g,f,geo.translate(0,0,back),mat);
  }
  // Edges of the moulding use the same ellipse as the cut-out below.
  function arch(f:Face,x:number,y:number,z:number,rx:number,ry:number,w:number,d:number,
    mat:Mat,n=14,start=0,end=Math.PI) {
    skin(f,[...arc(x,y,rx,ry,n,start,end),...arc(x,y,rx+w,ry+w,n,start,end).reverse()],z,z+d,mat);
  }
  function gutter(f:Face,x:number,bottom:number,top:number,z:number) {
    const h=top-bottom;
    drum(f,x,(top+bottom)/2,z,.074,h,m.gutter);
    for(const i of each(Math.floor(h/2.24))) {
      const y=bottom+.604+i*2.24;
      drum(f,x,y,z,.093,.072,m.gutter);
      box(f,x,y,z-.113,.209,.061,.173,m.rail);
    }
    drum(f,x,top-.104,z,.091,.24,m.gutter,.183,8);
    box(f,x,top+.079,z,.386,.156,.309,m.gutter);
  }
  function done() {
    const result=group();
    for(const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.rotateY(-redHallHeading);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,box,rod,bead,drum,ring,skin,arch,gutter,done};
}
