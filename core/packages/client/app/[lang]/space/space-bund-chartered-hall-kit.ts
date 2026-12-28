import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { charteredHallFinish, hallHeading, type HallSurface } from './space-bund-chartered-hall-finish';
import type { Vec3 } from './space-state';

// Local X follows the facade south, Z leads west away from the river. All
// fittings use height above the common sill, including the landing on 2F.
export const slab = 3.16;
export const soffit = 6.18;
export const firstPier = 10.56;
export const span = 4.42;
export const foyerWall = 2.984;
export const vitrineBack = .12;
export const sides = [-1, 1] as const;
export const tau = Math.PI * 2;
export const series = (n:number) => Array.from({ length:n }, (_, i) => i);
export const across = (z:number, towardStreet = false) => localFace(0, z, towardStreet ? Math.PI : 0);
export const along = (x:number) => localFace(x, 0, Math.sign(x) * Math.PI / 2);
export type Surface = THREE.Material;

export function hallKit(lots:Lot, material:MaterialFactory, font:Font) {
  const { g, finish, group } = block('Bund 18 Hall', [-1311.8, 1445.75], lots, material);
  g.group.position.y = 0;
  const sources:Source[] = [];
  const paint = (name:string, color:number, role:HallSurface, metal=.03, rough=.68) =>
    charteredHallFinish(finish(name, color, metal, rough, .001), role);
  const m = {
    lime:paint('plaster',0xf0e4d2,'plaster'),
    shade:paint('coffer recess',0xc9b59a,'plaster'),
    relief:paint('carved frieze',0xefe3cb,'relief'),
    marble:paint('veined piers',0xdbcab5,'marble',.08,.32),
    rose:paint('Ionic columns',0xc19e8b,'rose',.12,.246),
    ebony:paint('black marble',0x323030,'marble',.17,.24),
    mosaic:paint('tessellated paving',0xead6ba,'mosaic',.079,.26),
    checker:paint('patisserie tiles',0xe04029,'checker',.12,.205),
    dressing:paint('gold smalti',0xd39036,'smalti',.52,.262),
    black:paint('black joinery',0x262227,'enamel',.18,.285),
    iron:paint('railing',0x272422,'metal',.48,.35),
    wood:paint('handrails',0x854129,'wood',.113,.271),
    metal:paint('lamp brass',0xe7b86e,'metal',.69,.23),
    ruby:paint('Venetian glass',0xb41027,'ruby',.38,.154),
    flame:paint('lamp filaments',0xffecc7,'wick',.018,.31),
    silk:paint('lamp shades',0xfde5c6,'shade',.023,.58),
    scarlet:paint('scarlet lacquer',0xb91c23,'enamel',.136,.291),
    cloth:paint('velvet',0x9d2228,'cloth',.02,.866),
    wool:paint('carpet',0x371c25,'rug',.025,.873),
    brass:paint('antique bronze',0x9d7745,'metal',.51,.31),
    pastry:paint('viennoiserie',0xe5a14f,'cloth',.033,.611),
    frost:paint('screen glass',0xd3c5b5,'screen',.157,.47),
    glass:regentGlass(finish('clear glass',0xc8d2d1,.11,.166,.001)),
  };
  const light = (x:number,y:number,z:number,power:number) => sources.push({x,y,z,power});
  const box = (x:number,y:number,z:number,w:number,h:number,d:number,mat:Surface,step=Infinity) => {
    const divisions=(size:number)=>Math.max(1,Math.ceil(size/step));
    g.add(new THREE.BoxGeometry(w,h,d,divisions(w),divisions(h),divisions(d)),mat,[x,y,z]);
  };
  const panel = (f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Surface) =>
    onFace(g,f,new THREE.BoxGeometry(w,h,d).translate(x,y,z),mat);
  const sheet = (f:Face,x:number,y:number,z:number,w:number,h:number,mat:Surface,step=Infinity) =>
    onFace(g,f,new THREE.PlaneGeometry(w,h,Math.max(1,Math.ceil(w/step)),Math.max(1,Math.ceil(h/step)))
      .translate(x,y,z),mat);
  const deck = (x0:number,x1:number,z0:number,z1:number,y:number,mat:Surface,ceiling=false,step=.34) =>
    g.add(new THREE.PlaneGeometry(x1-x0,z1-z0,Math.ceil((x1-x0)/step),Math.ceil((z1-z0)/step))
      .rotateX((ceiling ? 1 : -1)*Math.PI/2),mat,[(x0+x1)/2,y,(z0+z1)/2]);
  const round = (x:number,y:number,z:number,r:number,h:number,mat:Surface,top=r,n=12) =>
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,[x,y,z]);
  const turned = (x:number,y:number,z:number,profile:Point[],mat:Surface,n=16) =>
    g.add(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),n),mat,[x,y,z]);
  const tube = (path:Vec3[],r:number,mat:Surface,sections=8,facets=4) => {
    const curve=new THREE.CatmullRomCurve3(path.map(v=>new THREE.Vector3(...v)));
    // Keep the supplied angular samples on tight volutes. Redistributing by
    // arc length spends nearly every subdivision on the long straight stem.
    curve.getUtoTmapping=t=>t;
    g.add(new THREE.TubeGeometry(curve,sections,r,facets),mat);
  };
  const disc = (x:number,y:number,z:number,r:number,mat:Surface,up=true,n=12) =>
    g.add(new THREE.CircleGeometry(r,n).rotateX((up?-1:1)*Math.PI/2),mat,[x,y,z]);
  const spot = (x:number,y:number,z:number,r=.077,up=false,power=.39) => {
    const dy = up ? .004 : -.004;
    disc(x,y+dy,z,r*1.27,m.brass,up,8);
    disc(x,y+2*dy,z,r,m.flame,up,8);
    light(x,y+dy*36,z,power);
  };
  // Flat enamel inscriptions retain the font's own spacing and counters.
  // Give the small lettering enough surface area to survive the Blender weld.
  const inscription = (f:Face,s:string,x:number,y:number,z:number,w:number,h:number,mat:Surface) => {
    for(const c of s) if(!font.data.glyphs[c])throw new Error('Missing Bund 18 letter '+c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(s,1),3);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1);
    const p=geo.attributes.position,index=geo.index!.array,keep:number[]=[];
    for(let j=0;j<index.length;j+=3) {
      const a=index[j],b=index[j+1],c=index[j+2];
      const twiceArea=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-
        (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if(Math.abs(twiceArea)>1e-8)keep.push(a,b,c);
    }
    geo.setIndex(keep);
    onFace(g,f,geo.translate(x,y,z),mat);
  };
  function ready() {
    const result=group(), meshes=result.children as THREE.Mesh<THREE.BufferGeometry,Surface>[];
    for(const {geometry} of meshes) {
      const uv=geometry.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,1,0);
    }
    bakeInterior(result,sources);
    for(const {geometry} of meshes) {
      geometry.rotateY(-hallHeading).translate(0,.02,0);
      geometry.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,box,panel,sheet,deck,round,turned,tube,disc,light,spot,inscription,ready};
}
export type HallKit = ReturnType<typeof hallKit>;
