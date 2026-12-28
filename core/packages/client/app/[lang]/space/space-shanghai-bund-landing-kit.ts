import { DoubleSide } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { heritageFinish } from './space-bund-heritage-finish';
import { promenadeFinish } from './space-bund-promenade-finish';
import { bundWalkFinish } from './space-bund-bundwalk-finish';
import { exteriorFinish } from './space-shanghai-finishes';
import { plantMaterial } from './space-shanghai-planting';
import { bedding } from './space-shanghai-garden';
import { anchor, at, level } from './space-shanghai-bund-landing-plan';

export function landingKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site=block('North Bund Passenger Wharf',anchor,lots,material);
  const {g,finish}=site;
  const batch=(...args:Parameters<typeof finish>)=>new Members(g,finish(...args));
  const m={
    flags:batch('cool flamed granite',0xb8b9b7,.036,.81,.073),
    berth:batch('quayside granite setts',0xbabab8,.035,.802,.049),
    edge:batch('lighter granite border',0xc5c4be,.05,.78,.068),
    band:batch('grey stone ribbons',0x898d90,.055,.73,.072),
    paving:batch('park entrance slabs',0xadaaa2,.03,.79,.065),
    warning:batch('tactile paving',0xbea06c,.025,.72,.11),
    markers:batch('slot drains',0x656967,.42,.52,.061),
    armour:batch('tide marked facing',0x69665c,.091,.79,.08),
    wall:batch('limestone wall',0xb8ac99,.04,.81,.071),
    coping:batch('granite nosing',0xd2cdc0,.047,.64,.096),
    rail:batch('plug in ironwork',0x302e2e,.38,.43,.079),
    web:batch('wave pattern rails',0x343438,.37,.48,.081),
    steel:batch('satin steel fittings',0x9faaa9,.55,.36,.14),
    buff:batch('champagne lighting masts',0x988772,.43,.45,.11),
    timber:batch('oiled teak handrails',0xad623d,.048,.55,.10),
    slats:batch('curved bench slats',0x99502d,.045,.56,.12),
    root:batch('copper planting troughs',0x794f40,.37,.53,.096),
    rubber:batch('rubber fenders and mounts',0x232627,.044,.9,.052),
    yellow:batch('yellow safety enamel',0xf7bb26,.07,.54,.152),
    red:batch('vermilion maritime enamel',0xd93425,.17,.51,.13),
    ivory:batch('white reflective marks',0xefede2,.15,.43,.42),
    light:batch('recessed amber LEDs',0xffc77d,.079,.35,1.87),
    lamp:batch('pier floodlight optics',0xffeed6,.16,.29,5.26),
    leaf:batch('planter foliage',0xcfe19c,.014,.85,.056),
    green:batch('clipped shrubs',0x668233,.02,.836,.047),
    bloom:batch('rose flowers',0xdb3667,.014,.78,.17),
    gold:batch('coreopsis and sunflowers',0xffb623,.02,.7,.14),
  };
  for (const b of [m.flags,m.band,m.edge]) exteriorFinish(b.material,'terrace');
  bundWalkFinish(m.paving.material,'margin');
  bundWalkFinish(m.warning.material,'warning');
  promenadeFinish(m.berth.material,'plaza');
  promenadeFinish(m.markers.material,'drain');
  promenadeFinish(m.armour.material,'revetment');
  heritageFinish(m.coping.material,'granite');
  heritageFinish(m.wall.material,'ashlar');
  heritageFinish(m.root.material,'bronze');
  heritageFinish(m.timber.material,'wood');
  heritageFinish(m.slats.material,'deck');
  plantMaterial(m.leaf.material);
  bedding(m.green.material);
  for(const b of [m.web,m.gold,m.bloom]) b.material.side=DoubleSide;
  const group=()=>{
    for(const b of Object.values(m)) b.flush();
    return site.group();
  };
  return {g,m,font,group};
}
export type Wharf = ReturnType<typeof landingKit>;

// Depth grows inland. UVs on the main fields are continuous across every
// joint. Scale the existing terrace material to 600 by 300 mm paving units.
export function floor(m:Members,a:number,b:number,d:number,e:number,
  h=level(a),k=level(b),us=1,vs=1) {
  m.quad(at(a,e,h),at(a,d,h),at(b,d,k),at(b,e,k),a*us,e*vs,b*us,d*vs);
}

// Same section at the two endpoints, read from bottom to top on the
// river-facing wall, or from the river into the park on a horizontal slab.
export function course(m:Members,a:number,b:number,d:number,h:number,e:number,k:number,
  y=level(a),z=level(b)) {
  m.quad(at(a,e,y+k),at(a,d,y+h),at(b,d,z+h),at(b,e,z+k),a,k,b,h);
}

export function box(m:Members,f:Face,u:number,y:number,d:number,w:number,h:number,l:number) {
  const x=u-w/2, X=u+w/2, b=y-h/2, t=y+h/2, z=d-l/2, Z=d+l/2;
  const a=f(x,b,z), c=f(X,b,z), e=f(X,b,Z), g=f(x,b,Z);
  const A=f(x,t,z), C=f(X,t,z), E=f(X,t,Z), G=f(x,t,Z);
  m.quad(A,G,E,C,x,z,X,Z); m.quad(a,c,e,g);
  m.quad(e,E,G,g,X,b,x,t); m.quad(a,A,C,c,x,b,X,t);
  m.quad(g,G,A,a); m.quad(c,C,E,e);
}
