import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, localFace, onFace, planPoint, ribbon, type Face, type Lot,
  type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { elevation, grade, type Mat } from './space-bund-yokohama-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export type Hall = ReturnType<typeof hallKit>;
export type { Mat };
export const sides = [-1, 1] as const;
export const middle = 25.887; // Axis of the light court on the original roof.
export const pitch = 7.21;
export const piers = [-1.5,-.5,.5,1.5].map(i=>middle+i*pitch);
export const counters = [middle-pitch,middle,middle+pitch];
export const axis = 5.07;
export const entry = 10.762;
export const rear = 41.012;
export const side = 11.98;
export const wallTop = 7.492;
export const pi = Math.PI;
export const seq = (n:number) => Array.from({length:n},(_,i)=>i);

// The photograph looks along the light court away from the river. The
// hall is drawn in that frame: +Z west into the bank, +X towards No. 23.
// Convert vertices only. As in yokohamaBank, the root is translation-only.
export function hallKit(lots:Lot, material:MaterialFactory, font:Font) {
  const points = lots.get('way/177993356')!.points;
  const a = points[2], b = points[4];
  const anchor = between(a,b,.5);
  if (Math.abs(length(a,b)-27.690432)>.01 || length(anchor,points[3])>.005)
    throw new Error('Check the centre gate alignment of No. 24');
  const { g, group, finish } = block('Bund 24 ICBC banking hall',anchor,lots,material);
  const heading = Math.atan2(a[1]-b[1],a[0]-b[0]);
  const base = localFace(0,0,heading);
  const f:Face = (x,y,d=0) => base(x,grade+y,d);
  const station = (x:number,d:number,angle:number) => {
    const [u,,v]=f(x,0,d);
    const at=localFace(u,v,heading+angle);
    return elevation(g,(x,y,z=0)=>at(x,y+grade,z));
  };
  const surface = (role:Parameters<typeof regentFinish>[1], label:string, color:number,
    light=.36, rough=.45, metal=0) => regentFinish(finish(label,color,metal,rough,light),role);
  const m = {
    stone: surface('calacatta','Clouded white marble',0xeae7e0,.48,.32),
    sand: surface('calacatta','Buff marble',0xd8bb95,.41,.31),
    alabaster: surface('solid','Ivory plaster',0xf6efdd,.46,.69),
    shadow: surface('solid','Ochre recesses',0xb49771,.32,.6),
    ink: surface('calacatta','Dark marble skirtings',0x292729,.24,.22),
    floor: surface('calacatta','Cream paving',0xf7e9d2,.45,.21),
    blue: surface('solid','Blue floor fillets',0x2d4455,.27,.27),
    brass: surface('metal','Gilt leaf and cash desk trim',0xe9b859,.55,.28,.58),
    bronze: surface('metal','Chased bronze',0x976d40,.39,.34,.48),
    black: surface('metal','Oxidised brass',0x373030,.29,.29,.42),
    oak: surface('walnut','Polished teak',0x835539,.38,.35),
    ebony: surface('walnut','Dark counter panelling',0x39271f,.3,.33),
    leather: surface('velvet','Oxblood upholstery',0x662e29,.32,.43),
    clear: regentGlass(finish('Door and desk glass',0xbccac9,.12,.14,.002)),
    frost: surface('frost','Translucent lower windows',0xc9d3cb,.42,.3,.08),
    opal: surface('shade','Milk glass roof panes',0xfff2cb,.61,.41),
    white: surface('shade','Pale opal clerestory',0xe7efea,.48,.38),
    bulb: surface('wick','Lemon globes',0xffe1a0,1.12,.23),
    screen: surface('solid','Ink blue displays',0x344653,.35,.21,.24),
    red: surface('solid','Vermilion enamel',0xb52531,.38,.28),
    paper: surface('solid','Stationery',0xf0ebe0,.47,.67),
    pot: surface('rose','Glazed jardinières',0x92563c,.32,.23,.17),
    darkLeaf: surface('solid','Emerald leaves',0x2c5238,.34,.59),
    leaf: surface('solid','Leaf tips',0x658546,.4,.52),
  };
  m.leaf.side=m.darkLeaf.side=THREE.DoubleSide;
  const section = elevation(g,f);
  const beam = (a:Vec3,b:Vec3,w:number,mat:Mat,depth=w,round=false) =>
    g.beam(f(...a),f(...b),w,mat,depth,round);
  const plane = (x:number,y:number,d:number,w:number,deep:number,mat:Mat,up=true,step=2) => {
    const geo = new THREE.PlaneGeometry(w,deep,Math.ceil(w/step),Math.ceil(deep/step));
    section.pointGeo(geo.rotateX((up?-1:1)*pi/2),x,y,d,mat);
  };
  const slab = (points:Plan,y:number,h:number,mat:Mat,holes:Plan[]=[]) => {
    const plan = (p:Plan) => p.map(([x,d])=>planPoint(f,x,d));
    g.extrude({points:plan(points),holes:holes.map(plan)},grade+y,h,mat);
  };
  const surfaceStrip = (a:Vec3[], b:Vec3[], mat:Mat) =>
    ribbon(g,a.map(p=>f(...p)),b.map(p=>f(...p)),mat);
  const print = (face:Face, label:string, x:number,y:number,z:number,w:number,h:number,mat:Mat) => {
    for(const c of label) if (!font.data.glyphs[c]) throw Error('Missing lettering for No. 24');
    const geo = new THREE.ShapeGeometry(font.generateShapes(label,1),2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    onFace(g,face,geo.center().scale(w/size.x,h/size.y,1).translate(x,y,z),mat);
  };
  function rect(x:number,y:number,d:number,w:number,deep:number,t:number,h:number,mat:Mat) {
    for (const s of sides) {
      section.box(x+s*(w-t)/2,y,d,t,h,deep,mat);
      section.box(x,y,d+s*(deep-t)/2,w-2*t,h,t,mat);
    }
  }

  // UV0 carries the contact term and local warm return used by the existing
  // interiors shader. Analytic pools stay tied to the desk lamps, door and
  // column bases without voxelising fifty metres of the host's light court.
  function complete() {
    const result = group();
    const cos = Math.cos(heading), sin = Math.sin(heading);
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      if (mesh.material.transparent) continue;
      const {position:p,normal:n,uv}=mesh.geometry.attributes;
      for (let i=0;i<p.count;i++) {
        const x = p.getX(i)*cos+p.getZ(i)*sin, u=Math.abs(x);
        const d = -p.getX(i)*sin+p.getZ(i)*cos, y=p.getY(i)-grade;
        const hall=d>entry && d<rear;
        const down = Math.max(0,-n.getY(i)), up=Math.max(0,n.getY(i));
        const leg = Math.abs(d-middle-Math.round((d-middle)/pitch)*pitch);
        const foot = Math.hypot(Math.max(0,Math.abs(u-axis)-.68),Math.max(0,pitch/2-leg-.67));
        const reach = Math.hypot(Math.abs(u-axis)-.17,leg-1.41,y-1.51);
        const rim = Math.max(0,Math.min((hall?side:10.95)-u,d-2.79,50.18-d));
        const corners = .31*Math.exp(-rim*4)+.25*Math.exp(-Math.max(0,y)*5)*(1-up);
        const floorShadow = hall ? .36*Math.exp(-foot*3)+.2*Math.exp(-Math.abs(u-5.25)*2)
          +.22*Math.exp(-u*u*1.6)*Math.exp(-leg*leg*.22) : 0;
        const exposure = .99-corners-up*floorShadow*Math.exp(-Math.abs(y)*3)-.092*down;
        const local = hall ? .25*Math.exp(-reach*reach*1.74) + .105*Math.exp(-Math.pow(u/4.5,2))
          + .13*Math.exp(-Math.pow((u-8.21)/2.4,2))*Math.exp(-Math.pow((y-5.2)/2.3,2))
          : .096+.12*Math.exp(-Math.pow(u/2.8,2));
        uv.setXY(i,Math.max(.29,exposure),local);
      }
    }
    return result;
  }
  return { ...section, g, m, station, plane, slab, surfaceStrip, beam, rect, print, complete };
}
