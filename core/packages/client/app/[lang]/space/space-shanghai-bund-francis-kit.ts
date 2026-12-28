import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, counterclockwise, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiang Ming (2026) gives 52.755 x 27.25 m and 15.1 m between the first
// and third piers. The remaining bays follow the survey in figure 3.15 of
// the Shanghai church architecture study. South is the entrance end.
export const pi = Math.PI;
export const signs = [-1, 1] as const;
export const half = 13.625, south = 26.3775, north = -south, back = 11.31;
export const pavement = .21, floor = .37, choir = floor + 4.96, sanctuary = floor + .45;
export const walls = .64, nave = 4.7, pier = 5.83, aisle = 6.96;
export const piers = [-18.34, -10.74, 1.68, 9.23, 16.78] as const;
export const crossing = (piers[1] + piers[2]) * .5, branch = 5.08;
export const transom = 5.31, spring = 9.04, rise = 3.9, ridge = 15.52, eave = 9.48;
export const front = localFace(0, south, 0);
export const plane = localFace(0, 0, 0);
export const indexes = (n:number) => Array.from({ length:n }, (_,i) => i);
export type Workshop = ReturnType<typeof francisKit>;

// Coordinates in a façade are right, up, out. The front view looks north.
export const rect = (x:number, w:number, y:number, h:number):Plan =>
  [[x-w/2,y],[x+w/2,y],[x+w/2,y+h],[x-w/2,y+h]];
export const arc = (x:number, y:number, r:number, h=r, count=16):Plan =>
  indexes(count+1).map(i => [x-r*Math.cos(pi*i/count),y+h*Math.sin(pi*i/count)]);
export const ring = (x:number, y:number, r:number, count=20, ry=r):Plan =>
  indexes(count).map(i => [x+r*Math.cos(2*pi*i/count),y+ry*Math.sin(2*pi*i/count)]);
export function cubic(a:Point,b:Point,c:Point,d:Point,n=8): Plan {
  return indexes(n+1).map(i => {
    const t=i/n, k=1-t;
    const at = (j:number) => k*k*k*a[j]+3*k*k*t*b[j]+3*k*t*t*c[j]+t*t*t*d[j];
    return [at(0),at(1)];
  });
}

export function francisKit(lots:Lot, material:MaterialFactory, font:Font) {
  const site = block('Dongjiadu St Francis Xavier', [95.2,4075.675], lots, material);
  const { g, finish } = site;
  const [nw,sw,se,ne]=site.outline(206159773);
  // Fit the centreline of the map footprint. The 12 m height in the map
  // is a generic fallback. Do not shear the measured building to fit it.
  const angle = Math.atan2(nw[0]+ne[0]-sw[0]-se[0],sw[1]+se[1]-ne[1]-nw[1]);
  function batch(mat:THREE.Material) { return new Members(g, mat); }
  function stone(role:Parameters<typeof heritageFinish>[1], name:string, tint:number,
    light=.095, metal=.039, rough=.69) {
    return batch(heritageFinish(finish(name, tint, metal, rough, light), role));
  }
  function lit(name:string, tint:number, light:number) {
    const mat=finish(name, tint, .027, .685, light);
    galleryLight(mat);
    return batch(mat);
  }
  const m = {
    wall: stone('trim','lime render',0xe3dccc,.18),
    stone: stone('trim','cut mouldings',0xf3ead7,.254),
    sill: stone('granite','warm granite',0xafa394,.129),
    shade: stone('trim','deep reveals',0x807567,.107),
    paving: stone('paving','forecourt flags',0x9e9991),
    iron: stone('bronze','wrought iron',0x302d29,.092,.42,.431),
    bronze: stone('bronze','aged bronze',0x91613d,.253,.54,.412),
    gold: stone('bronze','gilded relief',0xdfae5e,.48,.481,.341),
    wood: stone('wood','walnut pews',0x854732,.31,.069,.426),
    dark: stone('wood','carved joinery',0x4a281f,.27,.068,.442),
    tile: stone('slate','small roof tiles',0x545051,.065,.087,.693),
    copper: stone('bronze','belfry roofs',0x945e4e,.142,.324,.596),
    glass: batch(regentGlass(finish('clear fanlights',0x9ab6c3,.124,.193))),
    lamp: lit('opal glass',0xffe2ae,1.67),
    cream: lit('limewash',0xeee2cf,.331),
    trim: lit('stucco cornices',0xe3e1d5,.361),
    grey: lit('grey architraves',0xaba8a4,.232),
    floor: batch(regentFinish(finish('polished slabs',0xa4a09a,.1,.311,.231),'rose')),
    rug: batch(regentFinish(finish('aisle runner',0x954335,.041,.893,.243),'rug')),
    wine: lit('madder',0x983d32,.33),
    blue: lit('ultramarine',0x384576,.361),
    leaves: lit('laurel',0x526044,.265),
    paper: lit('parchment',0xffe9bf,.432),
    ochre: lit('ochre',0xc78952,.346),
  };
  for (const p of [m.iron,m.gold,m.bronze,m.stone,m.copper,m.tile,m.cream,m.trim,m.grey,m.paper,
    m.ochre,m.wine,m.blue,m.leaves,m.lamp]) p.material.side = THREE.DoubleSide;

  // Draw all short members into the same per-finish buffer. Do not create
  // a BoxGeometry or Object3D for each pew, shutter blade or stone return.
  function box(a:Members,x:number,y:number,z:number,w:number,h:number,d:number,f:Face=plane) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,p=z+d/2,q=z-d/2;
    const lb=f(l,b,p),rb=f(r,b,p),lt=f(l,t,p),rt=f(r,t,p);
    const ab=f(l,b,q),bb=f(r,b,q),at=f(l,t,q),bt=f(r,t,q);
    a.quad(rb,rt,lt,lb); a.quad(ab,at,bt,bb);
    a.quad(lb,lt,at,ab); a.quad(bb,bt,rt,rb);
    a.quad(lt,rt,bt,at); a.quad(ab,bb,rb,lb);
  }

  function stroke(a:Members,f:Face,u:Point,v:Point,w:number,z:number) {
    const x=v[0]-u[0],y=v[1]-u[1],t=.5*w/Math.hypot(x,y),du=y*t,dv=-x*t;
    a.quad(f(u[0]+du,u[1]+dv,z),f(v[0]+du,v[1]+dv,z),f(v[0]-du,v[1]-dv,z),f(u[0]-du,u[1]-dv,z));
  }

  function panel(a:Members,f:Face,path:Plan,z:number,depth:number,holes:Plan[] = []) {
    const outer=counterclockwise(path);
    const voids=holes.map(h=>counterclockwise(h).slice().reverse());
    const outline=outer.concat(...voids);
    const v = (p:Point) => new THREE.Vector2(...p);
    const cap=THREE.ShapeUtils.triangulateShape(outer.map(v),voids.map(h=>h.map(v)));
    for (const [i,j,k] of cap) {
      const u=outline[i],v=outline[j],w=outline[k];
      // Horizontal lintels in an extrusion with multiple openings can
      // leave a collinear cap. Reject it before the float conversion.
      const area=(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);
      if (Math.abs(area)<1e-7) continue;
      a.triangle(f(...u,z+depth),f(...v,z+depth),f(...w,z+depth),...u,...v,...w);
      if (depth) a.triangle(f(...w,z),f(...v,z),f(...u,z),...w,...v,...u);
    }
    if (depth) for (const p of [outer,...voids]) for (let i=0;i<p.length;i++) {
      const u=p[i],v=p[(i+1)%p.length];
      a.quad(f(...u,z),f(...v,z),f(...v,z+depth),f(...u,z+depth));
    }
  }

  // Two corresponding outlines make the nested ogees, the octagonal star
  // borders, and the stone profiles. Their curved edges have no end caps.
  function band(a:Members,f:Face,p:Plan,q:Plan,z:number,depth=0,closed=false) {
    for (let i=0;i<p.length-(closed?0:1);i++) {
      const j=(i+1)%p.length;
      const x=f(...p[i],z+depth), y=f(...p[j],z+depth), u=f(...q[i],z+depth), v=f(...q[j],z+depth);
      a.quad(x,y,v,u);
      if (depth) {
        a.quad(x,f(...p[i],z),f(...p[j],z),y);
        a.quad(v,f(...q[j],z),f(...q[i],z),u);
      }
    }
  }

  function shaft(a:Members,x:number,z:number,profile:Plan,segments=10,flat=false) {
    const p=(r:number,y:number,i:number):Vec3 => {
      const t=(i+(flat?.5:0))*pi*2/segments,k=flat?r/Math.cos(pi/segments):r;
      return [x+k*Math.cos(t),y,z+k*Math.sin(t)];
    };
    for (let j=1;j<profile.length;j++) {
      const [r0,y0]=profile[j-1], [r1,y1]=profile[j];
      for (let i=0;i<segments;i++) {
        const lo=p(r0,y0,i), hi=p(r1,y1,i);
        if(r0===0) a.triangle(lo,hi,p(r1,y1,i+1));
        else if(r1===0) a.triangle(lo,hi,p(r0,y0,i+1));
        else a.quad(lo,hi,p(r1,y1,i+1),p(r0,y0,i+1));
      }
    }
  }

  function complete() {
    for (const a of Object.values(m)) a.flush();
    const group=site.group();
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(-angle);
    return group;
  }
  return { m, box, panel, band, shaft, stroke, g, font, complete };
}
