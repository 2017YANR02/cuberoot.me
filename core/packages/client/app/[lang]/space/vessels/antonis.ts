import * as THREE from 'three';
import { box, mesh, type ShipKit } from './kit';
import { upperAccess } from './antonis-access';
import { inscription } from './lettering';
import { cabinLight, deck, fittings, sides, tier, wing, type Fittings } from './antonis-fittings';
import { buildWheelhouse } from './antonis-wheelhouse';
import { buildRig } from './antonis-rig';
import { buildMooring } from './antonis-mooring';
import { buildBoats } from './antonis-boats';

// The pilot's 1999 account names a 225 m Greek bulker but gives no IMO number.
// https://www.cnss.com.cn/html/cnss/editor/article/2017/bda50928f421be1528168205bcf9797b.html
// Visual analogue only: the 1989 Antonis I. Angelicoussis, IMO 8806187.
// Four accommodation tiers, wing brackets, window groups and davits follow
// the trial photograph (Ships' Science 43/6, p.13) and Socaire's colour view.
// https://zousen-shiryoukan.jasnaoe.or.jp/wp/wp-content/uploads/item/funenokagaku/funenokagaku-vol43-06.pdf#page=15
// https://www.flickr.com/photos/39643223%40N05/43961231770
// Deck heights, machinery, room assignments and interior fittings are estimates.
export function buildAntonis(kit:ShipKit) {
  const f = fittings(kit);
  accommodation(f);
  buildWheelhouse(f);
  buildRig(f);
  buildBoats(f);
  buildMooring(f);
}

function front(p:THREE.Group,f:Fittings,i:number,y:number) {
  const { kit, white, iron } = f;
  const stations = i===3 ? [-9,-8.2,-7.4,-5.7,-3.65,-2.85,-.6,1.65,3.3,4.1,6.1,7.8,8.6,9.4]
    : i===2 ? [-9,-5.2,-4.3,-.5,.4,4.1,5,8.8] : [-9,-7.4,-3.8,-2,2,3.8,7.4,9];
  if (kit.ride) {
    box(p,white,[0,y+tier/2,73.5],[22.2,tier,.16]);
    for (const [j,x] of stations.entries()) box(p,cabinLight(f,i,j),[x,y+1.43,73.39],[.51,.58,.074]);
    return;
  }
  const band = (x1:number,x2:number,v:number,h:number) =>
    box(p,white,[(x1+x2)/2,y+v,73.5],[x2-x1,h,.16]);
  band(-11.1,11.1,.57,1.14);
  band(-11.1,11.1,2.285,1.13);
  let edge = -11.1;
  for (const [j,x] of stations.entries()) {
    band(edge,x-.26,1.43,.58);
    edge = x+.26;
    const lit = cabinLight(f,i,j)===f.warm;
    box(p,lit ? f.warm : kit.glass,[x,y+1.43,73.48],[.52,.58,.027]);
    for (const s of sides) {
      box(p,iron,[x+s*.24,y+1.43,73.405],[.04,.58,.055]);
      box(p,iron,[x,y+1.43+s*.27,73.405],[.45,.04,.055]);
    }
    box(p,white,[x,y+1.783,73.335],[.68,.045,.21]);
  }
  band(edge,11.1,1.43,.58);
}

// Separating the shell from the floors exposes the bunks and mess in the
// exploded view. Leave the aft centre open between the machinery trunks.
function cabins(p:THREE.Group,f:Fittings,i:number,y:number) {
  const { kit,white,grey,rope,black,warm } = f;
  const fabric = kit.paint(0x395f69);
  box(p,grey,[0,y+.045,79.36],[22,.09,11.55]);
  box(p,white,[0,y+1.45,81.5],[.08,2.72,7.2]);
  for (const s of sides) {
    for (const a of [2,5.8,9.3]) {
      const x = s*a;
      box(p,white,[x,y+2.694,75.8],[1.08,.1,.24]);
      box(p,(i*3+a+s)%4<2 ? warm : grey,[x,y+2.625,75.8],[.94,.04,.16]);
      if (i===0) {
        box(p,rope,[x,y+.88,75.76],[2.55,.095,.9]);
        for (const t of sides) {
          box(p,grey,[x+.9*t,y+.46,75.76],[.12,.8,.55]);
          box(p,fabric,[x,y+.54,75.76+t*.98],[2.48,.13,.43]);
          box(p,black,[x,y+.29,75.76+t*.98],[2,.45,.08]);
        }
      } else {
        if (a!==9.3) box(p,white,[s*(a+1.82),y+1.45,75.9],[.085,2.7,4.7]);
        box(p,white,[x+s*.57,y+1.45,78.2],[2.4,2.7,.09]);
        box(p,rope,[x+s*1.02,y+.37,75.45],[.97,.56,2.11]);
        box(p,fabric,[x+s*1.02,y+.71,75.45],[.94,.15,2.08]);
        box(p,white,[x+s*1.02,y+.84,76.15],[.73,.13,.43]);
        box(p,grey,[x+s*1.03,y+1.12,77.56],[.95,2.08,.68]);
        box(p,black,[x+s*.76,y+1.24,77.2],[.049,.21,.043]);
        box(p,rope,[x-s*.66,y+.84,74.02],[1.27,.08,.7]);
        box(p,grey,[x-s*1.05,y+.45,74.02],[.47,.72,.67]);
        box(p,white,[x-s*.55,y+.899,74.04],[.37,.022,.26],[0,s*.14,0]);
        box(p,black,[x-s*.43,y+.31,74.84],[.37,.44,.37]);
        box(p,fabric,[x-s*.43,y+.56,74.84],[.47,.09,.44]);
        box(p,fabric,[x-s*.43,y+.78,75.03],[.47,.41,.084],[.065,0,0]);
      }
    }
    box(p,grey,[s*6,y+.87,83.38],[6.3,1.58,.9]);
    for (let k=0;k<4;k++) box(p,black,[s*(3.6+k*1.5),y+1.24,82.91],[.66,.31,.04]);
  }
}

function accommodation(f:Fittings) {
  const { kit,white,grey,iron,black } = f;
  const house = kit.part('antonis-house','decks','艉楼外壁与舱外梯','Deckhouse and stairways',[-25,3,4]);
  if (!kit.detail) {
    box(house,white,[0,(deck+wing)/2,79.3],[22.2,wing-deck,11.6]);
    for (const s of sides) {
      for (const [j,z] of [75.3,76.4,80.6,83.9].entries()) {
        for (let i=0;i<4;i++) box(house,cabinLight(f,i,j,s),[11.12*s,deck+i*tier+1.43,z],[.07,.7,.77]);
      }
    }
    return;
  }
  const rooms = kit.ride ? null : kit.part('antonis-quarters','interior','船员住舱与餐厅','Crew quarters and mess',[20,4,6]);
  // Painted motto photographed on the forward wall.
  inscription(house,black,'SAFETY FIRST',9.12,.56,.064,(u,v)=>[-u,deck+5.74+v,73.39]);
  upperAccess(house,f);
  for (let i=0;i<4;i++) {
    const y = deck+tier*i;
    front(house,f,i,y);
    if (rooms) cabins(rooms,f,i,y);
    box(house,white,[0,y+tier/2,85.14],[22.2,tier,.15]);
    for (const s of sides) {
      box(house,white,[11*s,y+tier/2,79.33],[.18,tier,11.5]);
      for (const [j,z] of [75.3,76.4,80.6,83.9].entries()) {
        box(house,grey,[11.12*s,y+1.43,z],[.09,.69,.58]);
        box(house,cabinLight(f,i,j,s),[11.18*s,y+1.43,z],[.032,.56,.44]);
      }
      const door = i%2===0 ? 82.5 : 78.5;
      box(house,grey,[11.15*s,y+1.07,door],[.12,2.14,1]);
      box(house,white,[11.22*s,y+1.08,door],[.06,2.02,.87]);
      box(house,iron,[11.27*s,y+1.12,door+.27],[.08,.06,.22]);
    }
  }
  for (const s of sides) {
    // Angled gusset below the edge of each bridge wing.
    const section = new THREE.Shape();
    section.moveTo(s*10.96,wing-.14);
    section.lineTo(s*16,wing-.14);
    section.lineTo(s*11.04,wing-2.36);
    section.closePath();
    const plate = new THREE.ExtrudeGeometry(section,{depth:.13,bevelEnabled:false});
    for (const z of [73.44,75.6,77.6]) mesh(house,white,plate).position.z=z;
  }
}
