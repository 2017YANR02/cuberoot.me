import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, localFace, onFace, panel, ribbon, type Face, type Lot, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { paving } from './space-shanghai-plaza';
import { wireNet } from './space-shanghai-tennis';
import type { Vec3 } from './space-state';

// The drawings refer to plant north (chimney) and south (turbine hall).
// The survey axes run obliquely to the city's. Keep dimensions in the
// plant frame, then bake its single yaw into the merged geometry.
export const GROUND = .21;
export const LEVELS = [GROUND, GROUND + 8, GROUND + 15, GROUND + 24];
export const PLANT_LEVELS = [...LEVELS, GROUND + 31.2, GROUND + 38.4];
export const ESCAPE_DOOR = 18.005;

export function powerArtKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Power Station of Art', [-495.15, 5603.95], lots, material);
  const { finish, outline, g } = site;
  const footprint = outline(298132744);
  const north = footprint.reduce((a,b) => a[1] < b[1] ? a : b);
  const east = footprint.reduce((a,b) => a[0] > b[0] ? a : b);
  const west = footprint.reduce((a,b) => a[0] < b[0] ? a : b);
  const angle = Math.atan2(east[1]-north[1], east[0]-north[0]);
  const c = Math.cos(angle), s = Math.sin(angle);
  const toPlant = ([x,z]:Point):Point => [c*x+s*z, -s*x+c*z];
  const circle = outline(298132743).map(toPlant);
  const shaft = circle.reduce<Point>(([u,v],[x,z]) => [u+x/circle.length, v+z/circle.length], [0,0]);
  const court = outline(835404105).map(toPlant);
  const half = length(north,east)/2, depth = length(north,west)/2;
  const pitch = half*2/17;
  const portals = [0,-pitch,pitch,0];
  const mat = {
    paving: paving(finish, 'granite forecourt'),
    floor: exteriorFinish(finish('ground concrete', 0xa49f97, .1,.47,.084), 'tarmac'),
    column: exteriorFinish(finish('in situ columns', 0xb4afa5,.044,.811,.102), 'dash'),
    screen: exteriorFinish(finish('zinc rainscreen', 0x6b7276,.31,.54,.069), 'aluminium'),
    edge: finish('standing seams', 0x61696d,.19,.628,.064),
    enamel: finish('porcelain steel', 0xe9e8e1,.21,.395,.273),
    plaster: finish('gallery walls', 0xdeddd5,.02,.79,.202),
    frame: finish('gunmetal trusses', 0x4b5257,.52,.45,.072),
    silver: finish('brushed aluminium', 0xbac1bf,.57,.31,.138),
    dark: finish('black iron', 0x222930,.37,.49,.056),
    clear: architecturalGlass(finish('entrance glazing', 0x71939f,.34,.134,.012)),
    high: curtain(finish('smoked high glass', 0x274753,.35,.216,.016),'atrium'),
    mesh: wireNet(finish('perforated metal', 0xd4d8d6,.31,.41,.14)),
    louvre: exteriorFinish(finish('ventilation grilles', 0x59646a,.46,.429,.041), 'louvre'),
    timber: exteriorFinish(finish('terrace planking', 0x967355,.05,.686,.098), 'timber'),
    rust: finish('oxide stairwork', 0x914833,.37,.57,.122),
    orange: finish('crane enamel', 0xd74a1c,.35,.446,.258),
    lamp: finish('suspended battens', 0xffebce,.067,.247,1.42),
    amber: finish('tread nosings', 0xe7ac54,.26,.52,.46),
    red: finish('obstruction lamps', 0xff3317,.04,.302,2.83),
    shaft: exteriorFinish(finish('chimney concrete', 0xc2b7ad,.04,.804,.172), 'dash'),
    flue: exteriorFinish(finish('chimney lining', 0x59514b,.03,.91,.076), 'dash'),
    trees: finish('privet', 0x58633d,.017,.86,.031),
    maple: finish('reading room maple', 0xcdab84,.022,.713,.169),
    fabric: finish('banner cloth', 0xf7f2e8,.04,.76,.457),
    blue: finish('indigo print', 0x253659,.042,.76,.108),
  };
  // The slab top is the shared walk height. Separate adjacent pours by a
  // millimetre so there are no coincident end caps after the glTF weld.
  function slab(x0:number,x1:number,z0:number,z1:number,y:number,m:THREE.Material,t=.34) {
    g.box([x1-x0-.001,t,z1-z0-.001], [(x0+x1)/2,y-t/2,(z0+z1)/2], m);
  }
  const group = () => {
    const result = site.group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(-angle);
      if (child.material === mat.mesh || child.material === mat.high) child.castShadow = false;
    }
    return result;
  };
  return { g, group, mat, font, half, depth, pitch, shaft, court, slab, portals };
}
export type Museum = ReturnType<typeof powerArtKit>;

// Printed type stays flat. Keep only glyph triangles with meaningful area
// before projecting the ink onto the fabric or the information counter.
export function print(k:Museum, face:Face, label:string, at:Vec3, w:number, h:number, ink=k.mat.dark) {
  const geo=new THREE.ShapeGeometry(k.font.generateShapes(label,1),2);
  geo.computeBoundingBox();
  const center=geo.boundingBox!.getCenter(new THREE.Vector3());
  const size=geo.boundingBox!.getSize(new THREE.Vector3());
  geo.translate(-center.x,-center.y,0).scale(w/size.x,h/size.y,1);
  const pos=geo.getAttribute('position'), ix=geo.index!.array, keep:number[]=[];
  for (let i=0;i<ix.length;i+=3) {
    const a=ix[i],b=ix[i+1],c=ix[i+2],x=pos.getX(a),y=pos.getY(a);
    if (Math.abs((pos.getX(b)-x)*(pos.getY(c)-y)-(pos.getX(c)-x)*(pos.getY(b)-y))>1e-7)
      keep.push(a,b,c);
  }
  geo.setIndex(keep);
  onFace(k.g,face,geo.translate(...at),ink);
}

// X,Y outline extruded along the plant Z axis. This keeps the cut-outs in
// the sloping entrance frieze and the escalator stringers watertight.
export function profile({g}:Museum, outline:Point[], z0:number, z1:number, m:THREE.Material) {
  const shape = new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
  g.add(new THREE.ExtrudeGeometry(shape,{depth:z1-z0,steps:1,bevelEnabled:false}),m,[0,0,z0]);
}

export function glazing(k:Museum, face:Face, left:number,right:number,low:number,high:number,
  panes:number,rows=1, metal=k.mat.frame, out=0) {
  const { g, mat } = k;
  const w=right-left, h=high-low;
  ribbon(g,[face(left,low,out),face(right,low,out)],[face(left,high,out),face(right,high,out)],mat.clear, (u,v)=>[u,h*v]);
  for (let i=1;i<panes;i++)
    panel(g,face,[.085,h,.137],[left+i*w/panes,low+h/2,out],metal);
  for (let i=1;i<rows;i++)
    panel(g,face,[w,.088,.123],[left+w/2,low+i*h/rows,out],metal);
}

// Railing with a top rail, kick plate and a single sheet of punched metal
// or clear glass. Works for the sloping bridges as well as the galleries.
export function guard(k:Museum, a:Vec3, b:Vec3, metal=k.mat.enamel, sheet=k.mat.mesh, height=1.12, bay=2) {
  const { g }=k, dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
  const span=Math.hypot(dx,dz), count=Math.ceil(span/bay);
  const at=(u:number,h:number):Vec3=>[a[0]+dx*u, a[1]+dy*u+h, a[2]+dz*u];
  const face=localFace(a[0],a[2],Math.atan2(dz,dx));
  for (let i=0;i<=count;i++)
    panel(g,face,[.061,height,.07],[.045+(span-.09)*i/count,height/2+a[1]+dy*i/count,0],metal);
  for (const h of [.103,height]) g.beam(at(0,h),at(1,h),.073,metal);
  ribbon(g,[at(0,.116),at(1,.116)],[at(0,height),at(1,height)],sheet,(u,v)=>[u,v*(height-.116)]);
}
