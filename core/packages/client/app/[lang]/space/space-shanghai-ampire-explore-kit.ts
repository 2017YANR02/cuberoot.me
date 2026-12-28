import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, panel, ribbon, type Face, type Plan } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export type AmpireRoom = ReturnType<typeof roomKit>;
export type Mat = THREE.Material;
export const pi = Math.PI;
export const sides = [-1, 1];
export const entrance = .3945, gallery = 4.912, upper = 9.426;
export const front = localFace(0, 0, 0);
export const roundCentre = 15.179, roundDepth = -3.18;
export const eastWall = -.554;
export const firstSill = 1.383, firstHead = 3.863;
export const wellFront = -11.37, landing = -15.76;
export const lin = (a: number, b: number, f: number) => a + (b-a)*f;

// Local +X is street north. Keep all profiles in metres, including the
// three landing levels. Only the final vertex buffers rotate to the street.
export function roomKit(site: ReturnType<typeof block>, font: Font) {
  const {g, finish} = site;
  const indoor = (title: string, hex: number, kind: Parameters<typeof regentFinish>[1],
    metal = .025, rough = .64, illumination = .52) =>
    regentFinish(finish(title, hex, metal, rough, illumination),kind);
  const m = {
    plaster: indoor('ivory plaster',0xf4efe4,'solid'),
    chalk: indoor('raised stucco',0xfffaf1,'solid',.022,.46,.63),
    linen: indoor('silk wall covering',0xcebda4,'cloth',.01,.79,.53),
    red: indoor('oxblood stair enamel',0x8b1825,'lacquer',.095,.27,.59),
    vermilion: indoor('carved rosettes',0xac2a30,'lacquer',.071,.29,.62),
    claret: indoor('mahogany cove',0x50111e,'walnut',.053,.45,.45),
    rust: indoor('red stairwell plaster',0xa44938,'solid',.019,.75,.61),
    ink: indoor('ebonised fittings',0x242020,'metal',.32,.35,.48),
    brass: indoor('brass inlay',0xc29048,'metal',.62,.31,.64),
    oak: indoor('oak parquet',0xbe8c5d,'oak',.038,.52,.59),
    maple: indoor('maple drawers',0xc5986d,'walnut',.034,.51,.53),
    dark: indoor('wenge',0x52352d,'walnut',.079,.38,.49),
    hide: indoor('camel upholstery',0xaf7139,'velvet',.022,.63,.58),
    leather: indoor('black leather',0x332d2b,'velvet',.041,.48,.49),
    paper: indoor('catalogue paper',0xeee1c5,'solid',.012,.72,.51),
    blue: indoor('indigo covers',0x254560,'cloth',.01,.7),
    jade: indoor('celadon',0x619186,'lacquer',.109,.26,.64),
    green: indoor('orchid leaves',0x405634,'solid',.023,.63,.45),
    stone: heritageFinish(finish('speckled terrazzo',0xbca887,.061,.49,.19),'granite'),
    grit: heritageFinish(finish('unpainted stone shafts',0x8e8272,.048,.65,.16),'granite'),
    carpet: indoor('woven runner',0x983326,'cloth',.006,.94,.49),
    glow: indoor('opal glass',0xffdfac,'wick',.041,.26,2.34),
    warm: indoor('cove diffusers',0xffedcf,'shade',.027,.41,1.21),
    glass: regentGlass(finish('clear window glass',0x8cabb6,.084,.197,.001)),
  };
  const cast = (geo: THREE.BufferGeometry, mat: Mat, x: number,y: number,z: number) =>
    g.add(geo,mat,[x,y,z]);
  const box = (mat: Mat,x: number,y: number,z: number,w: number,h: number,d: number) =>
    g.box([w,h,d],[x,y,z],mat);
  const part = (f: Face,mat: Mat,x: number,y: number,z: number,w: number,h: number,d: number) =>
    panel(g,f,[w,h,d],[x,y,z],mat);
  const rod = (mat: Mat,a: Vec3,b: Vec3,w: number,round = false,d = w) => g.beam(a,b,w,mat,d,round);
  const flat = (f: Face,mat: Mat,x: number,y: number,z: number,w: number,h: number) =>
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(x,y,z),mat);
  const cylinder = (mat: Mat,x: number,y: number,z: number,r: number,h: number,n = 16,top = r) =>
    cast(new THREE.CylinderGeometry(top,r,h,n),mat,x,y,z);
  const ellipse = (mat: Mat,x: number,y: number,z: number,a: number,b: number,c: number,n = 9) =>
    cast(new THREE.SphereGeometry(1,n,5).scale(a,b,c),mat,x,y,z);
  const turn = (mat: Mat,x: number,y: number,z: number,path: Plan,n = 12) =>
    cast(new THREE.LatheGeometry(path.map(([a,b])=>new THREE.Vector2(a,b)),n),mat,x,y,z);
  const skin = (f: Face,mat: Mat,points: Plan,depth: number,dz = 0) => {
    const face = new THREE.Shape(points.map(([u,h])=>new THREE.Vector2(u,h)));
    const geo = dz ? new THREE.ExtrudeGeometry(face,{depth:dz,bevelEnabled:false}) : new THREE.ShapeGeometry(face);
    onFace(g,f,geo.translate(0,0,depth),mat);
  };
  // Only the three exposed sides of applied mouldings. The back rests
  // against a panel. Closed mitres remove the eight hidden end caps.
  function frame(f: Face,mat: Mat,x: number,y: number,z: number,w: number,h: number,r: number,d: number) {
    const border=(inset:number,sign:number)=>[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
      .map(([a,b])=>f(x+a*(w/2-inset),y+b*(h/2-inset),z+sign*d/2));
    const outside=border(0,1),face=border(r,1);
    ribbon(g,outside,border(0,-1),mat);
    ribbon(g,face,outside,mat);
    ribbon(g,border(r,-1),face,mat);
  }
  // Rounded furniture follows a tenon-sized radius, not a bevel on every
  // shelf and book. The arc tangent points coincide with the straight runs.
  function cushion(f: Face,mat: Mat,x: number,y: number,z: number,w: number,h: number,d: number,r: number) {
    const outline = new THREE.Shape();
    const a=w/2,b=h/2;
    outline.moveTo(-a+r,-b);
    outline.lineTo(a-r,-b); outline.quadraticCurveTo(a,-b,a,-b+r);
    outline.lineTo(a,b-r); outline.quadraticCurveTo(a,b,a-r,b);
    outline.lineTo(-a+r,b); outline.quadraticCurveTo(-a,b,-a,b-r);
    outline.lineTo(-a,-b+r); outline.quadraticCurveTo(-a,-b,-a+r,-b);
    const edge = Math.min(r*.45,d*.21);
    const geo = new THREE.ExtrudeGeometry(outline,{depth:d-2*edge,bevelEnabled:true,bevelSegments:1,
      bevelSize:edge,bevelThickness:edge,curveSegments:2});
    onFace(g,f,geo.translate(x,y,z-d/2+edge),mat);
  }
  // The shared interior finish interprets UV as ambient visibility and
  // reflected lamplight. Derive the latter from the fixed fittings tagged
  // below. This is a colour bake only, with no extra runtime lights.
  const lights: {x:number;y:number;z:number;intensity:number;reach:number}[]=[];
  function bounce(x: number,y: number,z: number,intensity: number,reach = 2.15) {
    lights.push({x,y,z,intensity,reach});
  }
  function finishGroup(angle: number) {
    const group = site.group();
    for (const object of group.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const material = object.material, geo = object.geometry;
      if (material!==m.glass && material!==m.stone && material!==m.grit) {
        const {position:p,normal:n,uv} = geo.attributes;
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ny=n.getY(i);
          const edge=Math.min(Math.abs(y-entrance),Math.abs(y-gallery),Math.abs(y-upper));
          const base=.925-(1-Math.abs(ny))*.215*Math.max(0,1-edge/.26);
          let a=0;
          for (const l of lights) {
            const dy=l.y-y,dx=l.x-x,dz=l.z-z,r2=l.reach*l.reach;
            const d2=dy*dy+dx*dx+dz*dz;
            if (d2>=r2) continue;
            const face=(n.getX(i)*dx+ny*dy+n.getZ(i)*dz)/Math.sqrt(.003+d2);
            a+=l.intensity*Math.max(.035,face)*(1-d2/r2)**2;
          }
          uv.setXY(i,base,a/(1+a));
        }
      }
      geo.rotateY(angle);
    }
    return group;
  }
  return {g,m,font,cast,box,part,rod,flat,cylinder,ellipse,turn,skin,frame,cushion,bounce,finishGroup};
}
