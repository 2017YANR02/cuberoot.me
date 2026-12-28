import type { Lot, Point } from './space-shanghai-block';
import { block, ribbon } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { civicFinishes } from './space-shanghai-civic-materials';
import { deck, doorLimits, origin } from './space-shanghai-qichang-bridge-line';
import type { Vec3 } from './space-state';
import type { Material } from 'three';

export function bridgeKit(lots:Lot, material:MaterialFactory) {
  const site=block('Qichangzhan riverside crossing',origin,lots,material);
  // Match the independently built ferry hall along its whole river front.
  const station=site.outline(967274361);
  const joins=doorLimits.every(x=>{
    const [u,,v]=deck(x,2.5);
    return station.some(([a,b])=>Math.hypot(a-u,b-v)<.025);
  });
  if(!joins)throw new Error('Realign Qichangzhan Bridge to the station facade');
  const {g,finish}=site, surface=civicFinishes(finish);
  const m={
    walk:surface('brick-red-running-track'), cycle:surface('graphite-asphalt'),
    traffic:surface('road-white'), base:surface('concrete'), black:surface('black-rubber'),
    red:finish('oxide steel',0xac422c,.285,.59,.043),
    edge:finish('vermilion return',0xd35835,.31,.52,.108),
    web:finish('box girder soffit',0x793829,.24,.69,.039),
    zinc:surface('brushed-metal'), pickets:surface('aluminium'), cap:surface('dark-oak'),
    channel:surface('charcoal'), amber:surface('warm-linear'),
    timber:surface('teak-deck'), ash:surface('warm-ash'),
    pearly:finish('illuminated opal screen',0xeee6e1,.075,.58,.68),
    white:surface('white-steel'), pavers:surface('quay-grey'),
    bamboo:surface('bamboo-culm'), sprays:surface('bamboo-leaves'),
    bark:surface('bark'), maple:surface('maple-leaves'), hedge:surface('evergreen'),
  };
  // Constant profile vertices at identical surveyed sections meet without
  // a line of overlapping boxes or a fan of end caps inside the girder.
  const strip=(xs:number[],from:Point,to:Point,mat:Material)=>{
    const rail=(p:Point)=>xs.map(x=>deck(x,...p));
    ribbon(g,rail(from),rail(to),mat);
  };
  const section=(xs:number[],lo:number,hi:number,y:number,h:number,mat:Material)=>{
    const p:Point[]=[[lo,y+h],[hi,y+h],[hi,y],[lo,y]];
    for(let i=0;i<4;i++)strip(xs,p[i],p[(i+1)%4],mat);
    for(const end of [0,1]){
      const x=xs[end?xs.length-1:0];
      const [a,b,c,d]=p.map(q=>deck(x,...q));
      if(end) ribbon(g,[a,d],[b,c],mat);
      else ribbon(g,[b,c],[a,d],mat);
    }
  };
  return {...site,m,strip,section};
}
export type Crossing=ReturnType<typeof bridgeKit>;

export function mix(a:Vec3,b:Vec3,u:number):Vec3 {
  return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u];
}
