import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, front, length, localFace, onFace, panel, planPoint, ribbon,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';

export type Mat = THREE.Material;
export type Metropole = ReturnType<typeof metropoleKit>;
export const sides = [-1, 1] as const;
export const line = localFace(0, 0, 0);
export const street = .21, riser = .145, lobby = street + 9 * riser;
// Both the structural slab and the decorative floor stop at this landing.
export const landingZ = -1.191;
export const second = 5.43, pitch = 2.86;
export const eaves = second + 7 * pitch, terrace = second + 9 * pitch;
export const wingEaves = eaves-pitch;
export const gallery = second + 11 * pitch, cornice = 42.93;
export const top = street + 49.97;
export const portal = .52;
export const cornerWindow = {x:1.462, width:1.082, sill:.742, height:1.55};
export const radius = 14.02;
export const arc = (x: number): Point => [x, radius - Math.sqrt(radius ** 2 - x ** 2)];
export const cap: Plan = [
  [-3.74, .508], [3.74, .508], [7.32, -3.072], [7.32, -8.34],
  [4.62, -11.04], [-4.62, -11.04], [-7.32, -8.34], [-7.32, -3.072],
];
export const setback: Plan = [
  arc(-8.57), arc(-5.75), arc(-3.74), arc(3.74), arc(5.75), arc(8.57),
  [12.31, -1.82], [12.31, -6.96], [6.58, -11.72], [-6.58, -11.72], [-12.31, -6.96], [-12.31,-1.82],
];
export const course = (a: Point, b: Point) => ({ f: front(b,a), span: length(a,b) });
export const at = (f: Face, x: number, z: number, yaw = 0) => {
  const p = planPoint(f,x,z), q = planPoint(f,x+1,z);
  return localFace(...p, Math.atan2(q[1]-p[1],q[0]-p[0])+yaw);
};
export const indices = (n: number) => Array.from({ length:n }, (_,i)=>i);
export const arch = (x: number, bottom: number, w: number, y: number, rise: number, n = 14): Plan =>
  [[x-w/2,bottom], [x+w/2,bottom], ...indices(n+1).map((i): Point =>
    [x+Math.cos(i*Math.PI/n)*w/2, y-rise+Math.sin(i*Math.PI/n)*rise])];

// The mapped eastern parcel shares the hotel's eight-storey Fuzhou Road
// facade. Keep both rear notches, especially the one around the light well.
export function metropoleKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Metropolo Xin Cheng Hotel, The Bund Shanghai', [-1532.936,1802.2683], lots, material);
  const {g,finish} = site;
  const base = site.outline(232498681), eastWing = site.outline(380340032);
  const bearing = Math.atan2(base[13][1]-base[4][1],base[13][0]-base[4][0]);
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const local = ([x,z]: Point): Point => [x*c+z*s,z*c-x*s];
  const west = local(base[3]), east = local(eastWing[0]);
  const westTip = local(base[4]), eastTip = local(base[13]);
  const rear = [west,local(base[2]),local(base[1]),...eastWing.slice(3).map(local),east];
  const fore: Plan = [westTip,arc(-8.57),arc(-7.43),arc(-5.75),arc(-3.74),
    arc(3.74),arc(5.75),arc(7.43),arc(8.57),eastTip];
  const outline = [...fore,...rear.slice().reverse()];
  const jiangxi = course(west,westTip), fuzhou = course(eastTip,east);
  const seam=planPoint(fuzhou.f,length(eastTip,local(base[0]))-fuzhou.span/2,0);

  const inside = (name: string, role: PeaceInteriorRole, colour: number, rough=.54, metal=.035) =>
    peaceInteriorFinish(finish(name,colour,metal,rough,.07),role);
  const m = {
    stone: heritageFinish(finish('Rose grey washed stone',0xbda99a,.025,.73,.049),'ashlar'),
    granite: heritageFinish(finish('Honed street granite',0xcebca9,.038,.59,.064),'ashlar'),
    fin: heritageFinish(finish('Fluted tower piers',0xcbb6a3,.04,.67,.109),'column'),
    ornament: heritageFinish(finish('Relief and water tables',0xd6c3ae,.027,.62,.086),'trim'),
    paving: heritageFinish(finish('Footway flags',0xaba29b,.034,.71,.022),'paving'),
    roof: heritageFinish(finish('Roof and vents',0x79716a,.23,.73,.019),'granite'),
    black: heritageFinish(finish('Basalt steps',0x45444b,.071,.47,.043),'granite'),
    steel: heritageFinish(finish('Blackened steel',0x352d2c,.38,.412,.018),'bronze'),
    sash: heritageFinish(finish('Dark bronze casements',0x564338,.44,.34,.022),'bronze'),
    cool: heritageFinish(finish('Shaded drapes',0x37343a,.31,.26,.011),'window'),
    silk: heritageFinish(finish('Silk blinds',0x5c473a,.19,.31,.051),'window'),
    lit: heritageFinish(finish('Guest lights',0x795747,.21,.31,.492),'window'),
    window: heritageFinish(finish('Tall street windows',0x684335,.18,.245,.41),'display'),
    glass: regentGlass(finish('Clear glass',0xabc6d4,.093,.16,.004)),
    letters: finish('Enamel channel letters',0xfff4da,.24,.32,2.13),
    brass: inside('Brushed brass','brass',0xd7ad71,.29,.64),
    cream: inside('Plaster','plaster',0xf4e8d5),
    ivory: inside('Calacatta','marble',0xf6efde,.29),
    nero: inside('Nero inlay','nero',0x282127,.27,.15),
    wood: inside('Walnut panelling','walnut',0x664033,.38),
    linen: inside('Ivory linen','silk',0xfffcf6,.79),
    taupe: inside('Sand upholstery','silk',0xb69a7a,.78),
    plum: inside('Mulberry velvet','silk',0x602943,.78),
    blue: inside('Midnight blue silk','silk',0x324058,.69),
    wick: inside('Cut crystal','wick',0xffdf9d,.235),
    glow: inside('Alabaster','opal',0xffdfaf,.35),
    leaf: inside('Boxwood','plaster',0x496438,.85),
    rose: inside('Red roses','silk',0xac3940,.76),
  };
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g,f,[w,h,d],[x,y,z],mat);
  const plane = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(x,y,z),mat);
  // Use the heritage shader's signed-metre light coordinates on a pier
  // washed from the base. The narrow end of the cone is at the fitting.
  function uplight(f: Face, x: number, bottom: number, z: number, w: number, h: number, mat: Mat, reach=3.8) {
    const geo=new THREE.PlaneGeometry(w,h).translate(x,bottom+h/2,z);
    const {position:p,uv}=geo.attributes;
    const spread=reach>8?.296:1;
    for (let j=0;j<p.count;j++) uv.setXY(j,256+(p.getX(j)-x)*spread,256+(bottom-p.getY(j))*3.8/reach);
    onFace(g,f,geo,mat);
  }
  const cyl = (f: Face, x: number, y: number, z: number, rt: number, rb: number, h: number, mat: Mat, n=12) =>
    g.add(new THREE.CylinderGeometry(rt,rb,h,n),mat,f(x,y,z));
  const oval = (f: Face, x: number, y: number, z: number, a: number, b: number, d: number, mat: Mat, n=10) =>
    onFace(g,f,new THREE.SphereGeometry(1,n,Math.ceil(n*.55)).scale(a,b,d).translate(x,y,z),mat);
  const bar = (f: Face, a: Vec3, b: Vec3, w: number, mat: Mat, round=false) =>
    g.beam(f(...a),f(...b),w,mat,w,round);
  const outline2D = (points: Plan) => points.map(([x,y])=>new THREE.Vector2(x,y));
  function relief(f: Face, points: Plan, z: number, d: number, mat: Mat, holes: Plan[] = []) {
    const shape = new THREE.Shape(outline2D(points));
    shape.holes = holes.map(h=>new THREE.Path(outline2D(h)));
    const geom = d ? new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}) : new THREE.ShapeGeometry(shape);
    onFace(g,f,geom.translate(0,0,z),mat);
  }
  function reveal(f: Face, points: Plan, frontZ: number, backZ: number, mat: Mat) {
    const edge = [...points,points[0]];
    ribbon(g,edge.map(([x,y])=>f(x,y,backZ)),edge.map(([x,y])=>f(x,y,frontZ)),mat);
  }
  // A continuous flat strap works even on the small tracery within a
  // skylight. The long dimension is in the picture plane of this elevation.
  function strap(f: Face, a: Point, b: Point, z: number, w: number, mat: Mat) {
    const dx=b[0]-a[0], dy=b[1]-a[1];
    onFace(g,f,new THREE.PlaneGeometry(Math.hypot(dx,dy)+w*.32,w)
      .rotateZ(Math.atan2(dy,dx)).translate((a[0]+b[0])/2,(a[1]+b[1])/2,z),mat);
  }
  function label(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    for (const c of text) if (!font.data.glyphs[c]) throw new Error('Missing Metropole sign glyph '+c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(text,1),3);
    // Collinear samples on the straight strokes of J and I have no
    // visible area. Reject them in the glyph plane, before placement.
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!, size = bounds.getSize(new THREE.Vector3());
    const p=geo.attributes.position, ix=geo.index!.array, keep:number[]=[];
    const scale=w*h/(size.x*size.y);
    for (let j=0;j<ix.length;j+=3) {
      const a=ix[j], b=ix[j+1], d=ix[j+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(d)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(d)-p.getX(a));
      if (Math.abs(area)>1e-7 && Math.abs(area)*scale>1e-8) keep.push(a,b,d);
    }
    geo.setIndex(keep);
    geo.translate(-(bounds.min.x+bounds.max.x)/2,-(bounds.min.y+bounds.max.y)/2,0);
    onFace(g,f,geo.scale(w/size.x,h/size.y,1).translate(x,y,z),mat);
  }
  function deck(points: Plan, y: number, mat: Mat, down=false) {
    const geo=new THREE.ShapeGeometry(shanghaiShape({points})).rotateX(-Math.PI/2);
    if (down) {
      const ix=geo.index!.array;
      for (let i=0;i<ix.length;i+=3) [ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
      geo.computeVertexNormals();
    }
    g.add(geo,mat,[0,y,0]);
  }
  const lamps: Vec3[] = [];
  const lights = (f: Face, x: number, y: number, z: number) => lamps.push(f(x,y,z));
  // Short-range occlusion baked on the local floor grid. The footprints
  // are registered with the furniture, including angled chairs and plinths.
  const pads: {centre:Vec3, c:number, s:number, a:number, b:number}[]=[];
  function contact(f: Face,x: number,y: number,z: number,w: number,d: number) {
    const centre=f(x,y,z), p=f(x+1,y,z);
    pads.push({centre,c:p[0]-centre[0],s:p[2]-centre[2],a:w/2,b:d/2});
  }
  function floorShade(x: number,y: number,z: number) {
    let dist=.94;
    for (const {centre:[u,h,v],c,s,a,b} of pads) {
      if (Math.abs(y-h)>.06) continue;
      const dx=x-u, dz=z-v;
      const e=Math.max(0,Math.abs(c*dx+s*dz)-a);
      const f=Math.max(0,Math.abs(c*dz-s*dx)-b);
      dist=Math.min(dist,e*e+f*f);
    }
    return .471*Math.exp(-dist*8.64);
  }
  // The shared hotel shaders read ambient exposure and nearby lamp spill
  // from UVMap. Use only the lamps actually furnished on the same floor.
  function group() {
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const {position:p,normal:n,uv} = mesh.geometry.attributes;
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) {
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
          const base=y>28?terrace:lobby;
          const facing=n.getY(i), foot=Math.min(1,Math.abs(y-base)/.32);
          const shade=facing>.97&&Math.abs(y-base)<.061?floorShade(x,y,z):0;
          const ambient=.694+.063*facing-.212*(1-foot)*(1-Math.abs(facing))-shade;
          let spill=0;
          for (const [a,b,d] of lamps) {
            const h=b-y;
            if (Math.abs(h)>4) continue;
            const u=a-x, v=d-z, dist=u*u+v*v+h*h;
            if (dist>22) continue;
            const dot=n.getX(i)*u+facing*h+n.getZ(i)*v;
            spill+=(.081+.22*Math.max(0,dot))/(.37+dist);
          }
          uv.setXY(i,ambient,Math.min(.68,spill));
        }
      }
      mesh.geometry.rotateY(-bearing);
    }
    return group;
  }
  return { g,m,font,group,deck,box,plane,cyl,oval,bar,relief,reveal,strap,label,lights,contact,uplight,
    rear,fore,outline,jiangxi,fuzhou,seam,west,east,westTip,eastTip };
}
