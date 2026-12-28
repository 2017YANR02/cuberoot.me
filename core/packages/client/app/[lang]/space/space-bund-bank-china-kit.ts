import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, localFace, onFace, wordmark, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { bankChinaFinish, type BankChinaSurface } from './space-bund-bank-china-finish';

export type Mat = THREE.Material;
export type Opening = {
  x: number; y: number; w: number; h: number;
  depth?: number; material?: Mat; kind?: 'clear' | 'plain' | 'coin' | 'sash' | 'slot';
};

export const pair = [-1, 1];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const east = localFace(0, 0, 0);
export const centreZ = -10.03;
export const frontPlane = -.20;
export const shoulderInset = .461;
export const sideProjection = .104;
export const street = -.44;
export const floor = (i: number) => 14.37 + i * 3.31;
export const shift = (f: Face, x: number, y: number, z: number): Face =>
  (u, h, d = 0) => f(x + u, y + h, z + d);

// East elevation in metres, +u to the viewer's right (north), +d towards
// the river. Bake the rotation into the vertices, not the authored group.
export function bankKit(lots: Lot, material: MaterialFactory, font: Font) {
  const frontage = lots.get('way/177995050')!.points;
  const anchor = between(frontage[2], frontage[3], .5);
  const heading = Math.atan2(frontage[2][1]-frontage[3][1], frontage[3][0]-frontage[2][0]);
  const c = Math.cos(heading), s = Math.sin(heading);
  const { g, group, finish, outline } = block('Bank of China Bund', anchor, lots, material);
  g.group.position.y = street;
  const plan = (id: number): Plan => outline(id).map(([x,z]) => [x*c-z*s, x*s+z*c]);
  const world = (x: number, y: number, z: number): Vec3 => [x*c+z*s, y, -x*s+z*c];
  const surface = (label: string, hex: number, role: BankChinaSurface, metal=.023, rough=.806, light=.029) =>
    bankChinaFinish(finish(label,hex,metal,rough,light),role);

  const m = {
    wall: surface('Jinshan ashlar',0xc8b9a6,'jinshan'),
    shade: surface('Jambs and soffits',0x937f6e,'return',.024,.864,.012),
    carving: surface('Carved capitals',0xd1c2ab,'carved'),
    relief: surface('Lintel relief',0xd9ccb6,'carved',.016,.762,.051),
    base: surface('Granite plinth',0xb5a68f,'jinshan',.018,.822),
    treads: surface('Bush hammered granite',0xb6a996,'carved',.049,.712,.041),
    marble: surface('Pale bixie',0xd3ccbd,'carved',.012,.731,.024),
    frieze: surface('West scrollwork',0xc8b397,'frieze'),
    glass: [
      surface('Steel blue sashes',0x324049,'glass',.132,.313,.021),
      surface('Cloud reflection',0x485762,'glass',.15,.275,.025),
      surface('Shaded offices',0x263139,'glass',.123,.315,.017),
      surface('Occupied offices',0x736354,'glass',.123,.382,.322),
    ],
    spandrel: surface('Fluted apron panels',0x404142,'sill',.302,.418,.083),
    coin: surface('Translucent screens',0x36484f,'coin',.113,.41,.018),
    frame: finish('Black steel frames',0x343131,.511,.455,.067),
    bronze: finish('Bronze gates',0x443631,.527,.37,.171),
    patina: finish('Brushed brass',0xb89056,.571,.336,.239),
    blackout: finish('Vestibule shadow',0x1a1d20,.13,.57,.018),
    lamp: finish('Opal waylight',0xffe5ad,.034,.314,1.88),
    lightbox: finish('White porcelain sign',0xede9dd,.017,.416,.84),
    red: finish('Vermilion seals',0xa7142a,.24,.351,.217),
    name: surface('Cast name',0x23312d,'letter',.357,.384,.053),
    tile: surface('Glazed hip tiles',0x47716a,'tile',.199,.341,.096),
    copper: surface('Verdigris ribs',0x415f59,'copper',.328,.469,.107),
    deck: surface('Terrace stone',0x857d70,'deck',.062,.89,.041),
  };

  // Continuous planar strips are batched by material before going to
  // CityGeometry. Unseen backs between a pane and its reveal are absent.
  const batches = new Map<Mat, { points: number[]; uv: number[] }>();
  function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, mat: Mat,
    uv: Point[] = [[0,0],[1,0],[1,1],[0,1]]) {
    let buf = batches.get(mat);
    if (!buf) {
      buf = { points: [], uv: [] };
      batches.set(mat,buf);
    }
    buf.points.push(...a,...b,...c,...a,...c,...d);
    buf.uv.push(...uv[0],...uv[1],...uv[2],...uv[0],...uv[2],...uv[3]);
  }
  const sheet = (f: Face, l: number, r: number, b: number, t: number, d: number, mat: Mat) => {
    if (r-l < 1.e-4 || t-b < 1.e-4) return;
    quad(f(l,b,d),f(r,b,d),f(r,t,d),f(l,t,d),mat);
  };
  const panel = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    sheet(f,x-w/2,x+w/2,y-h/2,y+h/2,z,mat);
  // The orientation of a return follows its adjoining wall depths.
  // A stepped pier can be recessed at one storey and proud at another.
  function jog(f: Face, x: number, b: number, t: number, left: number, right: number, mat: Mat) {
    if (Math.abs(left-right)<1.e-4) return;
    quad(f(x,b,left),f(x,b,right),f(x,t,right),f(x,t,left),mat);
  }
  // Through bars terminate inside a post or frame. Omit those caps and
  // the backs of channels mounted directly onto glazing.
  function bar(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, through = false) {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2, out=z+d/2, back=z-d/2;
    sheet(f,l,r,b,t,out,mat);
    if (w<h) {
      jog(f,l,b,t,back,out,mat);
      jog(f,r,b,t,out,back,mat);
    } else {
      quad(f(l,t,out),f(r,t,out),f(r,t,back),f(l,t,back),mat);
      quad(f(l,b,back),f(r,b,back),f(r,b,out),f(l,b,out),mat);
    }
    if (through) quad(f(r,b,back),f(l,b,back),f(l,t,back),f(r,t,back),mat);
  }
  function sides(f: Face, l: number, r: number, b: number, t: number, back: number, out: number, mat: Mat) {
    if (Math.abs(back-out) < 1.e-4) return;
    quad(f(l,b,back),f(l,b,out),f(l,t,out),f(l,t,back),mat);
    quad(f(r,b,out),f(r,b,back),f(r,t,back),f(r,t,out),mat);
    quad(f(l,t,out),f(r,t,out),f(r,t,back),f(l,t,back),mat);
    quad(f(l,b,back),f(r,b,back),f(r,b,out),f(l,b,out),mat);
  }
  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, back = false) {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2;
    sheet(f,l,r,b,t,z+d/2,mat);
    sides(f,l,r,b,t,z-d/2,z+d/2,mat);
    if (back) quad(f(r,b,z-d/2),f(l,b,z-d/2),f(l,t,z-d/2),f(r,t,z-d/2),mat);
  }

  // Continuous courses turn a corner on the angle bisector. At a
  // square outer corner the slope is 1, at an inset it is negative,
  // and a free end has zero slope and a closed cap.
  function course(f: Face, l: number, r: number, y: number, h: number, inner: number, outer: number,
    mat: Mat, [left,right]: Point, back=false) {
    const a=l-left*outer, b=r+right*outer, c=r+right*inner, d=l-left*inner;
    const t=y+h/2, base=y-h/2;
    quad(f(a,base,outer),f(b,base,outer),f(b,t,outer),f(a,t,outer),mat,
      [[0,0],[b-a,0],[b-a,1],[0,1]]);
    quad(f(a,t,outer),f(b,t,outer),f(c,t,inner),f(d,t,inner),mat);
    quad(f(d,base,inner),f(c,base,inner),f(b,base,outer),f(a,base,outer),mat);
    if (back) quad(f(c,base,inner),f(d,base,inner),f(d,t,inner),f(c,t,inner),mat);
    if (!left) jog(f,l,base,t,inner,outer,mat);
    if (!right) jog(f,r,base,t,outer,inner,mat);
  }

  // Subtract every rectangle from the masonry. The same aperture owns its
  // reveal and glazing, including the long connected office-window slots.
  function wall(f: Face, l: number, r: number, b: number, t: number, z: number,
    holes: Opening[], mat: Mat = m.wall, depth = .26) {
    const cuts=new Set([b,t]);
    for (const {x,y,w,h} of holes) {
      // Reject apertures spanning a change of plane. Extending the cut
      // across a setback would put a second wall on its stone return.
      if (x-w/2<l-1.e-5 || x+w/2>r+1.e-5 || y-h/2<b-1.e-5 || y+h/2>t+1.e-5)
        throw Error('Bank of China opening crosses a setback at '+[x,y]);
      cuts.add(y-h/2).add(y+h/2);
    }
    const rows = Array.from(cuts).sort((a,b)=>a-b);
    const order = holes.slice().sort((a,b)=>a.x-b.x);
    for (let i=1; i<rows.length; i++) {
      const bottom=rows[i-1], top=rows[i], centre=(bottom+top)/2;
      let x=l;
      for (const o of order) {
        if (Math.abs(centre-o.y)>=o.h/2) continue;
        if (o.x-o.w/2<x-1.e-5) throw Error('Overlapping Bank of China openings at '+[o.x,o.y]);
        sheet(f,x,o.x-o.w/2,bottom,top,z,mat);
        x=o.x+o.w/2;
      }
      sheet(f,x,r,bottom,top,z,mat);
    }
    holes.forEach(o => {
      const {x,y,w,h,kind} = o;
      const sill=z-(o.depth ?? depth);
      sides(f,x-w/2,x+w/2,y-h/2,y+h/2,z,sill,m.shade);
      if (kind==='clear' || kind==='slot') return;
      panel(f,x,y,sill,w,h,o.material ?? glass(x,y));
      if (kind==='plain' || kind==='coin') return;
      meetingRail(f,x,y,sill,w,h);
    });
  }
  function meetingRail(f: Face, x: number, y: number, z: number, w: number, h: number) {
    bar(f,x,y+.273*h,z+.012,w-.014,.057,.051,m.frame);
    bar(f,x,y-.1135*h-.012,z+.01,.038,.773*h-.039,.046,m.frame);
  }
  function glass(x: number, y: number): Mat {
    const i=Math.floor(Math.abs(Math.sin(x*5.41+y*13.72))*1691)%23;
    return m.glass[i<2 ? 3 : i<10 ? 0 : i<15 ? 1 : 2];
  }
  function text(f: Face, label: string, at: Vec3, width: number, height: number, mat: Mat, depth=.035, spacing=.035, slant=0) {
    if (height < .11) {
      const geo = new THREE.ShapeGeometry(font.generateShapes(label,1),height<.035 ? 1 : 2).center();
      geo.computeBoundingBox();
      const size=geo.boundingBox!.getSize(new THREE.Vector3());
      geo.scale(width/size.x,height/size.y,1);
      onFace(g,f,geo.translate(...at),mat);
    } else {
      // Sampling the English capitals at odd subdivisions creates
      // collinear bevel caps after the 10 µm export weld.
      const curveSegments = /^[A-Z ]+$/.test(label) ? 2 : 3;
      wordmark(g,f,font,label,at,width,height,mat,{depth,spacing,weight:0,slant,curveSegments});
    }
  }
  function ring(f: Face, x: number, y: number, z: number, r: number, w: number, depth: number, mat: Mat, n=16) {
    const at = (i: number, outer: number, h: number) => {
      const a = i*Math.PI*2/n;
      return f(x+outer*Math.cos(a), y+outer*Math.sin(a), h);
    };
    for (const i of range(n)) {
      const a=at(i,r,z), b=at(i+1,r,z), c=at(i+1,r-w,z), d=at(i,r-w,z);
      quad(a,b,c,d,mat);
      quad(b,a,at(i,r,z-depth),at(i+1,r,z-depth),mat);
      quad(d,c,at(i+1,r-w,z-depth),at(i,r-w,z-depth),mat);
    }
  }
  function cutout(f: Face, points: Plan, z: number, d: number, mat: Mat) {
    const shape = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    onFace(g,f,new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,z),mat);
  }
  function seal(f: Face, x: number, y: number, z: number, diameter: number, depth: number) {
    // A pierced round cash coin and the square aperture of the central
    // character share one outline. The slot remains open from the side.
    const outline=new THREE.Shape(range(48).map(i=>{
      const a=i*Math.PI/24;
      return new THREE.Vector2(.5*Math.cos(a),.5*Math.sin(a));
    }));
    const apex=Math.acos(.059/.391);
    for (const sign of pair) {
      const hole=new THREE.Path();
      for (const i of range(19)) {
        const t=apex*(1-i/9);
        if (i) hole.lineTo(sign*.391*Math.cos(t),.391*Math.sin(t));
        else hole.moveTo(sign*.391*Math.cos(t),.391*Math.sin(t));
      }
      hole.lineTo(sign*.059,-.178);
      hole.lineTo(sign*.151,-.178);
      hole.quadraticCurveTo(sign*.241,-.178,sign*.241,-.085);
      hole.lineTo(sign*.241,.085);
      hole.quadraticCurveTo(sign*.241,.178,sign*.151,.178);
      hole.lineTo(sign*.059,.178);
      outline.holes.push(hole);
    }
    const cut=new THREE.Path();
    cut.moveTo(-.127,-.061);
    cut.lineTo(.127,-.061);
    cut.lineTo(.127,.061);
    cut.lineTo(-.127,.061);
    outline.holes.push(cut);
    const geo=new THREE.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:4});
    onFace(g,f,geo.scale(diameter,diameter,1).translate(x,y,z),m.red);
  }
  function bake(fixed: Set<Mat>) {
    for (const [mat, {points,uv}] of batches) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.computeVertexNormals();
      g.add(geometry,mat);
    }
    const built = group();
    for (const mesh of built.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      if (!fixed.has(mesh.material)) mesh.geometry.rotateY(heading);
      if (mesh.material===m.coin) mesh.castShadow=false;
    }
    return built;
  }
  return { g, font, m, finish, plan, world, quad, sheet, panel, jog, bar, box, course, wall, meetingRail, glass, text, ring, cutout, seal, bake };
}
export type BankKit = ReturnType<typeof bankKit>;
