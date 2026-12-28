import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './space-state';
import { block, type Lot, type Point, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';

// East bank, north of the children's hospital. Dimensions in the drawings
// are read in metres from the printed 5 m scale. The river is in front (-Z).
export const origin: Point = [1762.325,781.125];
export const yaw = Math.atan2(-.35,17.45);
export const deck = .339, paving = .069;
export const pi = Math.PI;
export const lerp = (a:number,b:number,t:number) => a+t*(b-a);
export const mix = (a:Vec3,b:Vec3,t:number):Vec3 =>
  [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const drop = ([x,y,z]:Vec3,d:number):Vec3 => [x,y-d,z];
type Material = THREE.Material;

export function stationKit(lots:Lot, material:MaterialFactory) {
  const site=block('East Bund river station 3',origin,lots,material);
  const {g,finish}=site, surface=civicFinishes(finish);
  const footprint=site.outline(967274376);
  const c=Math.cos(yaw), s=Math.sin(yaw);
  // Keep the assumed roof envelope tied to this particular map rectangle.
  if (footprint.length!==4 || footprint.some(([u,v]) =>
    Math.abs(Math.abs(u*c+v*s)-8.725)>.16 || Math.abs(Math.abs(v*c-u*s)-5.925)>.16))
    throw new Error('Review the eaves of river station 3 against way 967274376');
  const m={
    fir:finish('Douglas fir glulam',0xe5b37e,.026,.63,.196),
    board:finish('Hanging boards',0xd49a6a,.043,.62,.147),
    shade:finish('Shaded fir',0xb87850,.034,.637,.101),
    wood:finish('Sealed timber decking',0xa2765e,.031,.66,.118),
    ply:finish('Pale beech',0xe1bc8a,.024,.597,.22),
    walnut:finish('Hardwood edges',0x71402c,.053,.54,.115),
    copper:exteriorFinish(finish('Bronzed standing seam',0x704e43,.475,.415,.054),'bronze'),
    lip:finish('Wine coloured fascia',0x733747,.386,.376,.142),
    pavement:surface('warm-grey-paving'),
    porcelain:finish('Grey porcelain',0xd5d2c9,.046,.462,.195),
    chalk:finish('Glazed ivory',0xf7f3e9,.066,.263,.284),
    zinc:finish('Window aluminium',0xc2c4c4,.511,.351,.146),
    metal:finish('Polished stainless steel',0xabb7bc,.794,.208,.152),
    iron:finish('Graphite',0x27272b,.32,.497,.085),
    pane:surface('clear-glass'),
    amber:surface('warm-linear'),
    navy:finish('Deep blue',0x253756,.118,.577,.139),
    red:finish('Red enamel',0xb53931,.183,.413,.153),
    gold:finish('Golden ochre',0xe5a547,.133,.456,.193),
    green:finish('Green folding furniture',0x81c481,.22,.512,.196),
    teal:finish('Petrol cloth',0x276a67,.025,.83,.173),
    grey:finish('Blue grey upholstery',0x97a3a7,.017,.883,.189),
    paper:finish('Book leaves',0xf7e9cc,.011,.842,.224),
    hedge:surface('boxwood'),
    leaf:surface('magnolia-leaves'),
  };

  // Apply the building rotation to geometry, leaving only the block
  // translation on the parent. Smaller furniture can use its own axes.
  let frame=new THREE.Matrix4().makeRotationY(-yaw);
  function at(x:number,y:number,z:number,angle:number,emit:()=>void) {
    const saved=frame;
    frame=frame.clone().multiply(new THREE.Matrix4().makeRotationY(-angle).setPosition(x,y,z));
    emit();
    frame=saved;
  }
  function add(mat:Material, geo:THREE.BufferGeometry, x=0,y=0,z=0) {
    g.add(geo.translate(x,y,z).applyMatrix4(frame),mat);
  }
  function box(mat:Material, x:number,y:number,z:number, w:number,h:number,d:number, edge=0, tilt=0) {
    const geo=edge?new RoundedBoxGeometry(w,h,d,1,Math.min(edge,.47*Math.min(w,h,d))):new THREE.BoxGeometry(w,h,d);
    if (tilt) geo.rotateX(tilt);
    add(mat,geo,x,y,z);
  }
  function disc(mat:Material, x:number,y:number,z:number,r:number,h:number,n=12,top=r) {
    add(mat,new THREE.CylinderGeometry(top,r,h,n),x,y,z);
  }
  function rod(mat:Material, a:Vec3,b:Vec3,diameter:number,segments=7) {
    const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),v=q.clone().sub(p);
    const geo=new THREE.CylinderGeometry(diameter/2,diameter/2,v.length(),segments);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));
    add(mat,geo,...p.lerp(q,.5).toArray());
  }
  function patch(mat:Material,a:Vec3,b:Vec3,c:Vec3,d?:Vec3) {
    const geo=new THREE.BufferGeometry();
    const pts=d?[...a,...b,...c,...a,...c,...d]:[...a,...b,...c];
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(d?[0,0,1,0,1,1,0,0,1,1,0,1]:[0,0,1,0,1,1],2));
    geo.computeVertexNormals();
    add(mat,geo);
  }
  // Upward-facing quadrilateral, then edge faces and optional soffit.
  function slab(mat:Material,a:Vec3,b:Vec3,c:Vec3,d:Vec3,depth:number,cap=true) {
    if ((b[0]-a[0])*(d[2]-a[2])>(b[2]-a[2])*(d[0]-a[0])) [b,d]=[d,b];
    const A=drop(a,depth), B=drop(b,depth), C=drop(c,depth), D=drop(d,depth);
    patch(mat,a,b,c,d);
    if (cap) patch(mat,A,D,C,B);
    patch(mat,a,A,B,b);
    patch(mat,b,B,C,c);
    patch(mat,c,C,D,d);
    patch(mat,d,D,A,a);
  }
  // The reference point of a timber or a coping is the centre of its top.
  // Its vertical sides stay plumb even on the pitched roof.
  function beam(mat:Material,a:Vec3,b:Vec3,width:number,height=width) {
    const dx=b[0]-a[0],dz=b[2]-a[2],f=width*.5/Math.hypot(dx,dz);
    const side=([x,y,z]:Vec3,h:number):Vec3=>[x-h*dz*f,y,z+h*dx*f];
    slab(mat,side(a,1),side(b,1),side(b,-1),side(a,-1),height);
  }
  function floor(mat:Material,plan:Plan,top:number,thick:number) {
    const path=new THREE.Shape(plan.map(([x,z])=>new THREE.Vector2(x,-z)));
    const geo=new THREE.ExtrudeGeometry(path,{depth:thick,bevelEnabled:false});
    add(mat,geo.rotateX(-pi/2),0,top-thick,0);
  }
  return {g,m,at,add,box,rod,patch,disc,slab,beam,floor,group:site.group};
}
export type Station = ReturnType<typeof stationKit>;
