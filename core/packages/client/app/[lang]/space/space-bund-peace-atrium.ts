import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, counterclockwise, scaled, type Lot, type Plan, type Point } from './space-shanghai-block';
import { atriumKit, type AtriumKit, ringPoint } from './space-bund-peace-atrium-kit';
import { rotunda, skylight, terrazzo } from './space-bund-peace-atrium-dome';
import { crystalDove } from './space-bund-peace-atrium-dove';
import { impressionsOfTheBund } from './space-bund-peace-atrium-reliefs';
import { galleries } from './space-bund-peace-atrium-galleries';
import { eastEntrance } from './space-bund-peace-atrium-east';

const anchor: Point = [-1386,1367];
const hotel = 'relation/2376366';

// Only the bottom of the old lightwells is cut back. Their upper walls
// and the external granite shell stay in the existing Blender collection.
// Close the three wells against the surveyed outlines, with a laminated
// weather light above the inner opal ceiling on the axis of the octagon.
function lightwells(k: AtriumKit, lots: Lot, glass: ReturnType<MaterialFactory>) {
  const {m,g,quad,tri} = k;
  const holes = lots.get(hotel)?.holes;
  if (!holes || holes.length!==3) throw Error('Peace Hotel requires its three lightwell outlines');
  const aperture: Plan = Array.from({length:8},(_,i)=>{
    const [x,,z]=ringPoint(i,7.14,0,-1);
    return [x,z];
  });
  for(const ring of holes) {
    const plan = counterclockwise(ring.slice(0,-1).map(([x,z])=>[x-anchor[0],z-anchor[1]]));
    const centre: Point = [0,0];
    for(const p of plan) { centre[0]+=p[0]/plan.length; centre[1]+=p[1]/plan.length; }
    const central = Math.abs(centre[0])<8;
    g.extrude({points:scaled(plan,1.019,centre),holes:central?[aperture]:[]},11.063,.097,m.roof);
    g.extrude({points:scaled(plan,1.007,centre),holes:[scaled(plan,.972,centre)]},11.154,.137,m.roof);
  }
  g.extrude({points:scaled(aperture,1.019),holes:[scaled(aperture,.982)]},11.101,.099,m.roof);
  for(let i=0;i<8;i++) {
    const outer=(u:number)=>ringPoint(i,7.106,11.198,u);
    const centre=(u:number)=>ringPoint(i,1.794,12.107,u);
    quad(glass,outer(1),outer(-1),centre(-1),centre(1));
    tri(glass,centre(1),centre(-1),[0,12.217,0],[1,0],[0,0],[.5,1]);
    for (const u of [-1,-.5,0,.5]) g.beam(outer(u),centre(u),u===-1?.084:.039,m.roof);
    g.beam(centre(1),centre(-1),.079,m.roof);
  }
}

// The 2010 cruciform lobby and the bifurcated Bund stair follow the
// refurbishment plan. Room dimensions are estimated from the surviving
// shell, ground-floor photographs and the three lightwells. Nanjing Road,
// reception, the street elevations and jazz bar are separate additions.
export function peaceAtrium(lots: Lot, material: MaterialFactory, _font: Font) {
  const house = block('Peace Hotel Atrium',anchor,lots,material);
  const k = atriumKit(house);
  terrazzo(k);
  rotunda(k);
  skylight(k);
  crystalDove(k);
  impressionsOfTheBund(k);
  galleries(k);
  eastEntrance(k);
  lightwells(k,lots,house.finish('Exterior glazing',0x817d68,.25,.274,.28));
  return k.finishGroup();
}
