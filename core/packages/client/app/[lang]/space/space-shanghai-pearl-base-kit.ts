import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, wordmark, type Face, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { wireNet } from './space-shanghai-tennis';
import { Members } from './space-shanghai-tower-members';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';
import type { Vec3 } from './space-state';

// Take every bearing in the same X-east/Z-south plane as createOrientalPearl.
// The top of its existing outer balcony slab fixes the 90 m threshold.
export const TAU = Math.PI * 2, deg = Math.PI / 180, axis = -.145;
export const foyer = 78, deck = 90 + .32 / 2;
const origin: Point = [0, 0];
export const polar = (angle: number, radius: number, y: number, [x,z] = origin): Vec3 =>
  [x + radius * Math.cos(angle), y, z + radius * Math.sin(angle)];
export const core = (n: number): Point => {
  const [x,,z] = polar(axis + n * TAU / 3, 9.1, 0);
  return [x,z];
};
export function faceAt(a: number, r: number, inward = false, center = origin): Face {
  const [x,,z] = polar(a,r,0,center);
  return localFace(x,z,a + (inward ? .5 : -.5) * Math.PI);
}

// A vertical profile sweeps outwards, an inward radial run creates a top
// face. Keep actual arc lengths in UV0 for the filtered wire and floor joints.
export function band(material: Members, profile: Point[], divisions: number, a = 0, b = TAU, center = origin) {
  let v = 0;
  for (let j = 1; j < profile.length; ++j) {
    const [r,y] = profile[j-1], [s,h] = profile[j];
    const t = v + Math.hypot(s-r,h-y);
    let p = polar(a,r,y,center), q = polar(a,s,h,center);
    for (let i = 1; i <= divisions; ++i) {
      const angle = a + (b-a)*i/divisions;
      const u = polar(angle,r,y,center), w = polar(angle,s,h,center);
      material.quad(p,q,w,u, r*(b-a)*(i-1)/divisions,v,r*(b-a)*i/divisions,t);
      p = u; q = w;
    }
    v = t;
  }
}

export function trim(m: Members, inner: number, outer: number, bottom: number, top: number,
  n = 72, a = 0, b = TAU, center = origin) {
  band(m,[[inner,bottom],[outer,bottom],[outer,top],[inner,top],[inner,bottom]],n,a,b,center);
  if (b-a < TAU - .00001) {
    const p = (angle: number, r: number, y: number) => polar(angle,r,y,center);
    m.quad(p(a,inner,bottom),p(a,inner,top),p(a,outer,top),p(a,outer,bottom));
    m.quad(p(b,outer,bottom),p(b,outer,top),p(b,inner,top),p(b,inner,bottom));
  }
}

export function lowerKit(lots: Lot, material: MaterialFactory, font: Font, exterior = false) {
  const site = block(exterior ? 'Pearl lower shell' : 'Pearl lower interior',[-365,1280],lots,material);
  const { g, finish } = site;
  const regular = (role: string, color: number, metal: number, rough: number, l: number) =>
    new Members(g,finish(role,color,metal,rough,l));
  const luminous = (role: string, color: number, wick = false) =>
    new Members(g,peaceInteriorFinish(finish(role,color,.025,.39,.01),wick ? 'wick' : 'opal'));
  const m = {
    nickel: regular('Satin stainless',0x98abb5,.59,.36,.175),
    silver: regular('Aluminium',0xd2d8d9,.43,.29,.222),
    gunmetal: regular('Oxide frames',0x334550,.44,.39,.138),
    seam: regular('Elastomer',0x161c27,.069,.61,.128),
    red: regular('Vermilion rail',0xbd2e33,.19,.32,.364),
    brass: regular('Champagne edges',0xd0a679,.54,.345,.223),
    panel: new Members(g,exteriorFinish(finish('Enamel returns',0xd6d1c9,.123,.48,.195),'aluminium')),
    stone: new Members(g,exteriorFinish(finish('Pale terrazzo',0xc6c1b4,.036,.56,.204),'terrace')),
    veneer: new Members(g,exteriorFinish(finish('Ash slats',0xaf7653,.04,.556,.225),'timber')),
    acoustic: new Members(g,exteriorFinish(finish('Charcoal baffles',0x222738,.093,.674,.096),'louvre')),
    glass: new Members(g,regentGlass(finish('Clear glazing',0xa1c0ce,.089,.131,.001))),
    net: new Members(g,wireNet(finish('Woven safety screen',0x465762,.32,.47,.218))),
    mirror: regular('Black glass',0x152039,.45,.121,.135),
    belt: regular('Graphite tread',0x424e62,.287,.422,.299),
    lining: regular('Night blue lining',0x131a33,.018,.78,.267),
    field: luminous('Projection ground',0x13254b),
    shade: luminous('Indigo falloff',0x293576),
    violet: luminous('Iris return',0x6453c2),
    aqua: luminous('Aqua return',0x22b5d0),
    coral: luminous('Rose return',0xe0567b),
    cold: luminous('Light guides',0x8de4ff,true),
    glow: luminous('Opal luminaires',0xffecd3),
    warm: luminous('Amber pilots',0xffb56f,true),
  };
  function box(batch: Members, face: Face, size: Vec3, at: Vec3) {
    panel(g,face,size,at,batch.material);
  }
  function downlight(at: Vec3, r = .115, cool = false) {
    const [x,y,z] = at;
    const center: Point = [x,z];
    const light = cool ? m.cold : m.glow;
    band(m.gunmetal,[[r,y-.032],[r,y-.034],[r*1.19,y-.034],[r*1.19,y+.004]],10,0,TAU,center);
    for (let j = 0; j < 10; ++j) {
      light.triangle([x,y-.026,z],polar(j*TAU/10,r,y-.032,center),polar((j+1)*TAU/10,r,y-.032,center));
    }
  }
  // The supports intrude into the 78 m hall. Turn the landing on the east
  // tube just far enough to keep its approach on the clear side of the fork.
  function lift(y: typeof foyer | typeof deck) {
    const angle = axis + (y === foyer ? TAU/4 : TAU/3);
    const face = faceAt(angle,4.59,false,core(0));
    box(m.gunmetal,face,[2.53,2.741,.442],[0,y+1.37,-.16]);
    for (const side of [-1,1]) {
      box(m.nickel,face,[.803,2.251,.042],[side*.41,y+1.14,.078]);
      box(m.silver,face,[.129,2.42,.144],[side*.921,y+1.211,.091]);
      box(m.brass,face,[.023,2.42,.045],[side*1.017,y+1.21,.108]);
      box(m.belt,face,[.014,2.231,.021],[side*.048,y+1.143,.107]);
    }
    box(m.silver,face,[1.728,.116,.127],[0,y+2.348,.09]);
    box(m.gunmetal,face,[.47,.244,.055],[0,y+2.558,.09]);
    wordmark(g,face,font,y === foyer ? '78M' : '90M',[0,y+2.56,.125],.334,.109,m.glow.material,
      { depth:.009, weight:0, curveSegments:2 });
    box(m.silver,face,[.105,.382,.061],[1.135,y+1.112,.08]);
    for (const j of [-1,1]) {
      const pos = face(1.135,y+1.112+j*.077,.118);
      g.add(new THREE.CylinderGeometry(.027,.027,.022,10).rotateX(Math.PI/2).rotateY(Math.PI/2-angle),
        (j===1?m.glow:m.seam).material,pos);
    }
    box(m.nickel,face,[1.811,.022,.192],[0,y+.01,.138]);
  }
  function group() {
    for (const batch of Object.values(m)) batch.flush();
    const result = site.group();
    for (const child of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const key = child.material.userData.spaceShaderKey;
      if (key === 'pudong-netting-v1' || key?.startsWith('bund-peace-interior-')) child.castShadow = false;
      if (!key?.startsWith('bund-peace-interior-')) continue;
      // Luminous trims use the shared interior shader's two UV channels,
      // which carry local openness and lamp return instead of texture data.
      const uv = child.geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; ++i) uv.setXY(i,.89,.051);
    }
    return result;
  }
  return { g,m,box,downlight,lift,group,font };
}

export type LowerKit = ReturnType<typeof lowerKit>;
