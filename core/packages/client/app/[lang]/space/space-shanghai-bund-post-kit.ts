import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, front, onFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';

// The origin is the western jamb of the oblique corner on North Suzhou Rd.
// X follows the long frontage eastward. The stairs and clock use their own
// common axis, which is also the view through the open doors to Pudong.
export const pavement = .21;
export const threshold = 1.08;
export const trading = 6.08;
export const offices = 11.6;
export const quarters = 16.94;
export const terrace = pavement + 21.16;
export const court: Plan = [[-68,-42],[-11,-42],[-11,-19],[-68,-19]];
// The inset of upper floor plates and the gallery's inner bearing use
// this one setback so later wall changes keep both doors walkable.
export const courtReveal = .148;
export const signs = [-1,1] as const;
export const flat: Face = (x,y,z=0) => [x,y,z];
export const turn = (f: Face, x: number, z: number, angle = 0): Face => {
  const co = Math.cos(angle), si = Math.sin(angle);
  return (u,y,d=0) => f(x+u*co-d*si,y,z+d*co+u*si);
};

type Mat = THREE.Material;

export function postOffice(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,outline,finish,group} = block('Shanghai General Post Office',[-1719.1,784.4],lots,material);
  const points = outline(11629370);
  const angle = Math.atan2(points[6][1]-points[5][1],points[6][0]-points[5][0]);
  const co = Math.cos(angle), si = Math.sin(angle);
  const ring: Plan = points.map(([x,z])=>[x*co+z*si,z*co-x*si]);
  const door = front(ring[0],ring[6]);
  const internal = (name: string, role: PeaceInteriorRole, color: number, metal=.055, rough=.62, glow=.079) =>
    peaceInteriorFinish(finish(name,color,metal,rough,glow),role);
  const m = {
    granite: heritageFinish(finish('hammered granite',0x928374,.043,.81,.049),'granite'),
    stone: heritageFinish(finish('washed render',0xb6a48c,.04,.75,.086),'ashlar'),
    light: heritageFinish(finish('cast surrounds',0xdac9ae,.047,.61,.129),'trim'),
    shaft: heritageFinish(finish('fluted stone',0xbda889,.037,.76,.142),'column'),
    brick: heritageFinish(finish('utility brick',0xab5e43,.06,.79,.047),'brick'),
    aqua: heritageFinish(finish('glazed spandrels',0x3a888c,.414,.278,.094),'bronze'),
    bronze: heritageFinish(finish('statue patina',0x6f9e80,.383,.46,.141),'bronze'),
    copper: heritageFinish(finish('lantern copper',0x347267,.427,.435,.115),'bronze'),
    deck: heritageFinish(finish('roof boardwalk',0x84624a,.063,.631,.044),'deck'),
    metal: heritageFinish(finish('steel casements',0x253134,.468,.34,.024),'bronze'),
    pane: heritageFinish(finish('office sashes',0x374a54,.29,.216,.024),'window'),
    lit: heritageFinish(finish('occupied sashes',0x65594a,.25,.23,.423),'window'),
    glass: regentGlass(finish('clear plate',0xb4d2d5,.09,.108,.008)),
    neon: finish('red tube sign',0xee5137,.117,.36,1.78),
    gilding: finish('gilt lettering',0xf5c16b,.43,.265,.766),
    lamp: internal('lamps','opal',0xfff1cf,.071,.14,.62),
    marble: internal('pale marble','marble',0xeee5d0,.12,.276),
    nero: internal('counter marble','nero',0x242224,.13,.191),
    brass: internal('wheat and rails','brass',0xd5a053,.524,.28,.157),
    teak: internal('teak doors','walnut',0x653121,.084,.39),
    white: internal('coffers','plaster',0xf8f3e4),
    mint: internal('painted fronds','plaster',0x64baa8),
    rose: internal('plaster roses','plaster',0xf6ada1),
    post: internal('postal green','plaster',0x085342,.083,.584),
    red: internal('vermilion','plaster',0xc6251b,.139,.325),
    ochre: internal('museum paper','plaster',0xc6a061),
    cobalt: internal('blue enamel','plaster',0x184783,.19,.284),
    ink: internal('gallery lining','plaster',0x2e302d),
  };
  const lamps: Vec3[] = [];
  const box = (f: Face, x: number,y: number,z: number,w: number,h: number,d: number,mat: Mat) =>
    panel(g,f,[w,h,d],[x,y,z],mat);
  const sheet = (f: Face, x: number,y: number,z: number,w: number,h: number,mat: Mat) =>
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(x,y,z),mat);
  const relief = (f: Face, xy: Plan,z: number,d: number,mat: Mat) => {
    const shape = new THREE.Shape(xy.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo = d ? new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}) : new THREE.ShapeGeometry(shape);
    onFace(g,f,geo.translate(0,0,z),mat);
  };
  const inlay = (points: Plan,y: number,mat: Mat) =>
    g.add(new THREE.ShapeGeometry(shanghaiShape({points})).rotateX(-Math.PI/2),mat,[0,y,0]);
  const disc = (f: Face,x: number,y: number,z: number,r: number,d: number,mat: Mat,n=12) => {
    const geo = d ? new THREE.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2) : new THREE.CircleGeometry(r,n);
    onFace(g,f,geo.translate(x,y,z),mat);
  };
  const bead = (p: Vec3,x: number,y: number,z: number,mat: Mat,n=8) =>
    g.add(new THREE.SphereGeometry(1,n,Math.max(3,n>>1)).scale(x,y,z),mat,p);
  const lathe = (p: Vec3,profile: Plan,mat: Mat,n=12) =>
    g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),n),mat,p);
  const caption = (f: Face, title: string, at: Vec3, w: number,h: number,mat: Mat,d=.034) =>
    wordmark(g,f,font,title,at,w,h,mat,{curveSegments:2,weight:0,depth:d});
  // Printed captions behind museum glass have no extruded sides. Work in
  // font coordinates first so the small counters survive the metre transform.
  const print = (f: Face,text: string,at: Vec3,w: number,h: number,mat: Mat) => {
    if([...text].some(c=>!font.data.glyphs[c])) throw Error('Unknown postal exhibit glyph in '+text);
    const geo=new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    geo.computeBoundingBox();
    const b=geo.boundingBox!,size=b.getSize(new THREE.Vector3());
    geo.translate(-(b.max.x+b.min.x)/2,-(b.max.y+b.min.y)/2,0);
    geo.scale(w/size.x,h/size.y,1);
    const [x,,z]=f(0,0),[u,,v]=f(1,0);
    g.add(geo.rotateY(-Math.atan2(v-z,u-x)),mat,f(...at));
  };
  function build() {
    const result=group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo=mesh.geometry;
      // Interior UVs encode the ambient and local lamp contributions, as
      // in the other historic halls. Keep glazing / masonry UVs untouched.
      if (String(mesh.material.userData.spaceShaderKey).startsWith('bund-peace-interior-')) {
        const {position:p,normal:n,uv}=geo.attributes;
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
          const gallery=z < -42 && x < -9 && y>trading;
          let light=0;
          for(const v of lamps) {
            const dx=v[0]-x,dy=v[1]-y,dz=v[2]-z,dist=dx*dx+dy*dy+dz*dz;
            if (dist>45) continue;
            const cosine=dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i);
            light+=Math.max(0,cosine)*(1-dist/45)/Math.pow(.63+dist,1.5);
          }
          const ambient=(gallery?.65:.89)+.064*n.getY(i)-.127*Math.exp(-3*Math.abs(y-trading));
          uv.setXY(i,ambient,Math.min(.77,light*.67));
        }
      }
      geo.rotateY(-angle);
    }
    return result;
  }
  return {g,ring,door,m,lamps,box,sheet,relief,inlay,disc,bead,lathe,caption,print,build};
}
export type PostOffice = ReturnType<typeof postOffice>;

