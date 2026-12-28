import { DoubleSide } from 'three';
import { block, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { wireNet } from './space-shanghai-tennis';
import { plantMaterial } from './space-shanghai-planting';
import { promenadeFinish } from './space-bund-promenade-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { flowerwallFinish } from './space-bund-flowerwall-finish';
import { anchor } from './space-shanghai-bund-shiliupu-plan';

export function shiliupuKit(lots:Lot,material:MaterialFactory) {
  const { g, finish, group } = block('Shiliupu garden walk',anchor,lots,material);
  const m = {
    flags: new Members(g, promenadeFinish(finish('silver granite paving',0xc4c3be,.048,.79,.041),'plaza')),
    border: new Members(g, promenadeFinish(finish('blue grey trim course',0x898b89,.045,.72,.043),'coping')),
    slots: new Members(g, promenadeFinish(finish('cast iron channels',0x88877e,.42,.54,.03),'drain')),
    liner: new Members(g, promenadeFinish(finish('tidal armour',0x526268,.21,.68,.047),'revetment')),
    stone: new Members(g, heritageFinish(finish('bush hammered granite',0xb4ac9b,.05,.75,.058),'granite')),
    planks: new Members(g, heritageFinish(finish('lookout decking',0x936748,.04,.68,.055),'deck')),
    teak: new Members(g, heritageFinish(finish('oiled hardwood seats',0x975c34,.031,.58,.058),'wood')),
    bronze: new Members(g, heritageFinish(finish('aged landing bronze',0xbca780,.24,.52,.094),'bronze')),
    dark: new Members(g, finish('cast iron and seals',0x353938,.39,.52,.054)),
    rail: new Members(g, finish('lavender grey rails',0x9ea9c3,.34,.39,.095)),
    alloy: new Members(g, finish('brushed stainless steel',0xb7bcbc,.59,.34,.115)),
    edge: new Members(g, finish('concealed tide lights',0xffc482,.032,.42,1.62)),
    rescue: new Members(g, finish('rescue orange',0xca4c24,.034,.56,.097)),
    lamp: new Members(g, finish('opal lantern diffusers',0xffe6c1,.049,.38,2.04)),
    frame: new Members(g, finish('folded silver portal frame',0xe4e4df,.32,.42,.135)),
    gauze: new Members(g, finish('silver expanded metal',0xd1dfed,.37,.42,.169)),
    veil: new Members(g, wireNet(finish('backlit tracery',0x53b9fe,.08,.43,2.24))),
    ice: new Members(g, finish('glacier blue cove lights',0x79cdf3,.11,.41,1.46)),
    patina: new Members(g, finish('relief and sepia infill',0x4e4339,.31,.57,.085)),
    letters: new Members(g, finish('warm white lettering',0xe6dfce,.27,.39,.39)),
    relief: new Members(g, finish('history screens',0x9a9b91,.47,.45,.38)),
    leaves: new Members(g, plantMaterial(finish('camphor foliage',0xf0f1df,0,.97,.011))),
    bark: new Members(g, finish('plane tree bark',0x665644,.016,.92,.026)),
    hedge: new Members(g, flowerwallFinish(finish('clipped privet',0x50703a,.012,.88,.017),'boxwood')),
    sward: new Members(g, flowerwallFinish(finish('landscape groundcover',0x6e853e,.012,.92,.016),'boxwood')),
    crown: new Members(g, flowerwallFinish(finish('garden foliage',0x375932,.014,.86,.013),'crown')),
    blooms: new Members(g, flowerwallFinish(finish('loosestrife drifts',0xb7759b,.01,.92,.013),'bloom')),
  };
  m.gauze.material.side=DoubleSide;
  const build=()=>{
    for (const batch of Object.values(m)) batch.flush();
    const result=group();
    for(const mesh of result.children)
      if(mesh.name===m.veil.material.name) mesh.castShadow=false;
    return result;
  };
  return { g, m, build };
}
export type Shiliupu = ReturnType<typeof shiliupuKit>;

// Rectangular members follow the local building axes even at narrow
// joints. Unseen underside faces may be omitted where cast into paving.
export function box(m:Members,at:Face,x:number,y:number,z:number,w:number,h:number,d:number,base=true) {
  const a=x-w/2,b=x+w/2,l=y-h/2,r=y+h/2,i=z-d/2,o=z+d/2;
  const p=at(a,l,i),q=at(b,l,i),s=at(b,l,o),t=at(a,l,o);
  const u=at(a,r,i),v=at(b,r,i),j=at(b,r,o),k=at(a,r,o);
  m.quad(s,j,k,t); m.quad(t,k,u,p); m.quad(p,u,v,q); m.quad(q,v,j,s);
  m.quad(k,j,v,u);
  if(base) m.quad(p,q,s,t);
}

export function pointIn([x,z]:Point,ring:Plan) {
  let inside=false;
  for(let i=0,j=ring.length-1; i<ring.length; j=i++) {
    const [u,v]=ring[i], [a,b]=ring[j];
    if((v>z)!==(b>z) && x<(a-u)*(z-v)/(b-v)+u) inside=!inside;
  }
  return inside;
}
