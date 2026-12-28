import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { towerCentre } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import well from './space-shanghai-tower-well.json';

// The outer doorway starts at bay 1 and ends at bay 6 in the northwest
// lightwell. All vertical dimensions below are metres from the B1 finish.
export const b1 = -7.35;
export const rise = 6;
export const portal = well.retail.slice(1, 7) as Point[];
export const startZ = (portal[0][1] + portal[portal.length - 1][1]) * .5;
const startX = -72;
const radius = 10.1;
export const halfWidth = 4.16;
export const roof = 4.83;

// The visitor route and its seven-bend display follow the same section.
// The two hairpins are a fit within the surveyed podium and lift-core gap.
// Compact straight and curved spans meet at a common tangent at every joint.
const first = 36, second = first + Math.PI * radius;
const third = second + 15, fourth = third + Math.PI * radius;
export const stations = { first, second, third, fourth, last: fourth + 19 };
export const landing:Point = [-32, startZ + 4 * radius];
export const base = (x:number, h:number, z:number):Vec3 => [x, b1 + h, z];

export function along(s:number, h:number, t = 0):Vec3 {
  if (s <= first) return base(startX + s, h, startZ + t);
  if (s < second) {
    const a = (s - first) / radius;
    return base(-36 + (radius - t) * Math.sin(a), h, startZ + radius - (radius - t) * Math.cos(a));
  }
  if (s <= third) return base(-36 - (s - second), h, startZ + 2 * radius - t);
  if (s < fourth) {
    const a = (s - third) / radius;
    return base(-51 - (radius + t) * Math.sin(a), h, startZ + 3 * radius - (radius + t) * Math.cos(a));
  }
  return base(-51 + s - fourth, h, landing[1] + t);
}

// Positive depth always projects into the occupied part of the gallery.
// Compensate for the difference in radius between either wall and the axis.
export function exhibit(s:number, side = -1, inset = .115):Face {
  const bend = s > first && s < second ? -1 : s > third && s < fourth ? 1 : 0;
  const scale = radius / (radius + bend * side * (halfWidth - inset));
  return (u, h, d = 0) => along(s - side * u * scale, h, side * (halfWidth - inset - d));
}

// Picture frames lie on a chord of the curved wall. Apply a single
// transform to the whole assembly so its graphics never sink behind the
// plane between the two ends of a wide backing panel.
export function displayFace(s:number, inset:number, width:number):Face {
  const arc=exhibit(s,-1,inset);
  const [x,,z]=arc(width/2,0), [a,,b]=arc(-width/2,0);
  const axis=front([x,z],[a,b]);
  const scale=Math.hypot(x-a,z-b)/width;
  return (u,h,d=0)=>axis(u*scale,b1+h,d);
}

export function surface(x:number, z:number, angle:number, level=0):Face {
  const f = localFace(x, z, angle);
  return (u, h, d) => f(u, h + b1 + level, d);
}

export function galleryKit(lots:Lot, material:MaterialFactory, font:Font) {
  const site = block('Top of Shanghai visitor galleries', towerCentre, lots, material);
  const {g, finish} = site;
  const m = {
    floor:finish('polished charcoal terrazzo',0x37373f,.31,.229,.10),
    ink:finish('black steel trim',0x1b1c23,.36,.40,.056),
    felt:finish('anthracite exhibit lining',0x39323a,.14,.62,.118),
    stone:finish('exposed concrete',0xb1a99e,.065,.70,.15),
    white:finish('scalloped wall plaster',0xe4e0df,.074,.549,.26),
    silver:finish('satin steel',0xabb5bf,.63,.265,.136),
    gold:finish('anodised brass',0xc49553,.57,.324,.19),
    case:regentGlass(finish('case and balustrade glass',0xc7e8ef,.17,.098,.001)),
    light:finish('white cove lighting',0xffecd5,.061,.37,1.75),
    milk:finish('opal LED diffuser',0xeaf1ff,.051,.47,.83),
    blue:finish('aqua enamel',0x3cbdde,.111,.30,.69),
    indigo:finish('cobalt enamel',0x305693,.16,.32,.43),
    red:finish('persimmon enamel',0xe6654b,.13,.34,.63),
    pink:finish('peach enamel',0xf9b598,.104,.29,.64),
    yellow:finish('amber enamel',0xffbb2c,.105,.32,.78),
    jade:finish('jade enamel',0x63b96c,.109,.34,.66),
    alabaster:finish('carved travertine',0xe1c7a5,.052,.684,.184),
    brick:finish('moulded fired clay',0x95513e,.091,.59,.15),
    mortar:finish('jointed grey brick',0x50494a,.092,.58,.13),
    bark:finish('burnished walnut',0x80533c,.143,.353,.183),
  };
  const q = Object.fromEntries(Object.entries(m).map(([key,v]) => [key,new Members(g,v)])) as Record<keyof typeof m, Members>;
  const build = () => {
    for (const batch of Object.values(q)) batch.flush();
    return site.group();
  };
  return {g, m, q, lots, font, build};
}
export type Gallery = ReturnType<typeof galleryKit>;
export type Finish = keyof Gallery['m'];

export function plate(batch:Members, f:Face, l:number, b:number, r:number, t:number, depth:number) {
  batch.quad(f(l,b,depth),f(r,b,depth),f(r,t,depth),f(l,t,depth),0,0,r-l,t-b);
}

export function legend(k:Gallery, f:Face, text:string, u:number, h:number, d:number, width:number, height:number, ink:Finish='milk') {
  // Flat lettering is printed on glass or an electronic indicator. Keep its
  // real outline without extruding and beveling hundreds of small glyphs.
  if (![...text].every(c => k.font.data.glyphs[c])) throw new Error('Missing gallery glyph in '+text);
  const mark=new THREE.ShapeGeometry(k.font.generateShapes(text,1),3);
  mark.computeBoundingBox();
  const centre=mark.boundingBox!.getCenter(new THREE.Vector3());
  const size=mark.boundingBox!.getSize(new THREE.Vector3());
  mark.translate(-centre.x,-centre.y,0).scale(width/size.x,height/size.y,1).translate(u,h,d);
  // The font triangulator occasionally leaves three consecutive samples on
  // one vertical stem. Check after projection onto the curved header, when
  // metre coordinates have been rounded to actual Float32 vertex positions.
  const p=mark.getAttribute('position'), index=mark.getIndex()!;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...f(p.getX(i),p.getY(i),p.getZ(i)));
  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  const faces:number[]=[];
  for(let i=0;i<index.count;i+=3) {
    const x=index.getX(i), y=index.getX(i+1), z=index.getX(i+2);
    a.fromBufferAttribute(p,x);
    b.fromBufferAttribute(p,y).sub(a);
    c.fromBufferAttribute(p,z).sub(a);
    if(b.cross(c).lengthSq()>4e-16)faces.push(x,y,z);
  }
  mark.setIndex(faces);
  mark.computeVertexNormals();
  k.g.add(mark,k.m[ink]);
}
