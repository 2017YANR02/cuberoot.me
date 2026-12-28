import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, wordmark, type Face, type Lot } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { Members } from './space-shanghai-tower-members';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { deck } from './space-shanghai-north-shipping-gallery-window';

export type Gallery = ReturnType<typeof gallery>;
export const pi = Math.PI;
export const both = [-1, 1] as const;
export const seq = (n: number) => Array.from({ length:n }, (_,i) => i);
const straight: Face = (x, y, z = 0) => [x, y, z];

export function gallery(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Ocean Plaza Shipping Exhibit', [-690.3,501.6], lots, material);
  const { g, finish } = site;
  const [ne,,,nw] = site.outline(446937832);
  const heading = Math.atan2(ne[1]-nw[1], ne[0]-nw[0]);
  const surface = (name: string, hex: number, role: Parameters<typeof regentFinish>[1] = 'solid',
    light = .34, metal = .02, rough = .45) =>
    new Members(g, regentFinish(finish(name,hex,metal,rough,light),role));
  const m = {
    glass: new Members(g, regentGlass(finish('Bay and balustrade',0xa5c8d0,.08,.123,.001))),
    blue: surface('Intermodal blue',0x21559c,'lacquer',.41,.07,.31),
    cloud: surface('Cloud porcelain',0xc6d0db,'solid',.391,.022,.34),
    pale: surface('Ivory wall',0xe3ddce,'solid',.402),
    tile: surface('Pale stone',0xd5cecd,'calacatta',.362,.07,.27),
    rose: surface('Rose wave',0xad8299,'solid',.415,.05,.345),
    cyan: surface('Turquoise wave',0x108e9d,'solid',.38,.1,.345),
    teal: surface('Seagreen instruments',0x519897,'lacquer',.397,.07,.328),
    chair: surface('Cognac recliners',0xad805f,'linen',.367),
    dark: surface('Acoustic baffles',0x212633,'cloth',.197,.007,.79),
    ink: surface('Black enamel',0x111927,'solid',.278,.125,.33),
    gun: surface('Gunmetal',0x415163,'metal',.302,.311,.397),
    alloy: surface('Brushed aluminium',0xa2afbe,'metal',.351,.451,.346),
    gold: surface('Safety yellow',0xe8b244,'solid',.448,.07,.34),
    red: surface('Signal red',0xb93d39,'lacquer',.52),
    amber: surface('Copper consoles',0xbc7943,'metal',.401,.185,.316),
    abyss: surface('Indigo horizon',0x112d55,'solid',.716,.06,.334),
    sea: surface('Blue sea',0x165591,'solid',.883,.045,.39),
    dawn: surface('Sky panel',0x68a6d1,'solid',.783,.021,.411),
    line: surface('Luminous chart',0x60def5,'shade',1.04),
    white: surface('Cold white',0xd9edff,'shade',1.23),
    warm: surface('Gallery lights',0xffefd4,'wick',1.34),
    violet: surface('Violet cove',0xbcb8f7,'shade',1.17),
    linen: surface('Indigo drapery',0x253055,'velvet',.308),
  };
  m.linen.material.side = THREE.DoubleSide;
  const sources: Source[] = [];
  const light = ([x,y,z]: Vec3, power:number) => sources.push({ x,y,z,power });
  function box(mat: Members, at: Vec3, size: Vec3, frame: Face = straight) {
    const [x,y,z] = at, [w,h,d] = size;
    const corners = (level: number) => [
      frame(x-w/2,level,z-d/2), frame(x+w/2,level,z-d/2),
      frame(x+w/2,level,z+d/2), frame(x-w/2,level,z+d/2),
    ];
    const a = corners(y-h/2), b = corners(y+h/2);
    mat.quad(a[0],a[1],a[2],a[3]);
    mat.quad(b[0],b[3],b[2],b[1]);
    for (const i of [0,1,2,3]) {
      const j = (i+1)%4;
      mat.quad(a[i],b[i],b[j],a[j]);
    }
  }
  // A shared vertex lattice lets screen walls, chairs and sails carry
  // smooth highlights and allows the indirect light bake on large panels.
  function patch(mat: Members, across: number, down: number, point: (u:number,v:number)=>Vec3) {
    const n = (across+1)*(down+1);
    const pos = new Float32Array(n*3), uv = new Float32Array(n*2), indices: number[] = [];
    for (let row=0,i=0; row<=down; ++row) for (let col=0; col<=across; ++col,++i) {
      const u=col/across, v=row/down;
      pos.set(point(u,v),3*i);
      uv.set([u,v],2*i);
      if (row && col) indices.push(i-across-2,i-across-1,i,i-across-2,i,i-1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    geo.computeVertexNormals();
    g.add(geo,mat.material);
  }
  function drum(mat: Members, at: Vec3, r:number, height:number, n=12, top=r) {
    g.add(new THREE.CylinderGeometry(top,r,height,n),mat.material,at);
  }
  function cushion(mat:Members, at:Vec3, size:Vec3, radius:number, lean=0) {
    g.add(new RoundedBoxGeometry(...size,1,radius).rotateX(lean),mat.material,at);
  }
  const text = (mat: Members, f: Face, value:string, at:Vec3, w:number, h:number, depth=.006) =>
    wordmark(g,f,font,value,at,w,h,mat.material,{depth,spacing:.071,weight:0,curveSegments:1});
  function build() {
    for (const batch of Object.values(m)) batch.flush();
    const group = site.group();
    const children = group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[];
    for (const { geometry, material } of children) {
      if (material.transparent) continue;
      const uv = geometry.attributes.uv;
      for (let i=0;i<uv.count;++i) uv.setXY(i,1,0);
    }
    bakeInterior(group,sources);
    const shaderFloor = 42.7;
    group.position.y += deck - shaderFloor;
    for (const o of children) o.geometry.rotateY(-heading).translate(0,shaderFloor,0);
    return group;
  }
  return { m, box, drum, patch, cushion, text, light, build };
}
