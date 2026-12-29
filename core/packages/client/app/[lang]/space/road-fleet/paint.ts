import type { FleetModel } from './kit';

// Studio paint choices, independent of the real cars' option lists. A car on
// the street and its detailed workshop model share one preference, not meshes.
export const finishes = {
  violet:{zh:'竞速紫',en:'Racing violet',color:0x7144cd},
  green:{zh:'田野绿',en:'Field green',color:0x338731},
  red:{zh:'熔岩红',en:'Lava red',color:0xc92527},
  blue:{zh:'海湾蓝',en:'Ocean blue',color:0x116db7},
  amber:{zh:'日落橙',en:'Sunset orange',color:0xed6f13},
  pearl:{zh:'珍珠白',en:'Pearl white',color:0xdddeda},
  graphite:{zh:'石墨灰',en:'Graphite',color:0x3b414f},
} as const;
export type Finish=keyof typeof finishes;
export const basePaint=(model:FleetModel):Finish=>model==='tractor'?'green':'violet';
export const paintKey=(model:FleetModel)=>'cuberoot.space.paint.'+model+'.v1';
const changes=new Set<(model:FleetModel,key:Finish)=>void>();
const current=new Map<FleetModel,Finish>();

export function paintChoice(model:FleetModel):Finish {
  const value=current.get(model);
  if (value) return value;
  const fallback=basePaint(model);
  if (typeof window==='undefined') return fallback;
  try {
    const name=window.localStorage.getItem(paintKey(model));
    if (name && Object.hasOwn(finishes,name)) {
      current.set(model,name as Finish);
      return name as Finish;
    }
  } catch { /* Private window. Retain in-memory changes during this visit. */ }
  current.set(model,fallback);
  return fallback;
}

export function recolor(model:FleetModel,key:Finish) {
  current.set(model,key);
  changes.forEach(update=>update(model,key));
}
export function watchPaint(update:(model:FleetModel,key:Finish)=>void) {
  changes.add(update);
  return ()=>{changes.delete(update);};
}
