import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, type Lot, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { member, railing, spanDeck } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// Local tangent of OSM way 959022788 east of Shipyard 1862. The surveyed
// footpath runs from [1133.2,719.1] to [1246.5,725.2]. The river edge in
// relation 16334990 is about 6 m to its north. Keep the original Moon Bay
// trees, parallel cycle route and two inland footpaths. Pocket dimensions,
// hardware and finishes are estimates. All elevations use the city datum.
export const anchor: Point = [1195, 722.43];
const yaw = -Math.atan2(6.1, 113.3);
const bays = [-42, -14, 14, 42];
const top = .65;
const halfWidth = 2.05;

export function lujiazuiWaterfrontWalk(lots: Lot, material: MaterialFactory) {
  const site = block('Lujiazui Waterfront Walk Detail', anchor, lots, material);
  const { g, finish } = site;
  const surface = civicFinishes(finish);
  const timber = surface('teak-deck'), steel = surface('satin-stainless');
  const glass = surface('glass-clear'), basalt = surface('dark-granite');
  const amber = surface('warm-linear'), tactile = surface('tactile-yellow');
  const stone = surface('warm-grey-paving'), seat = surface('warm-ash');

  // The walking surface is 0.5 m above mean water and slopes down to the
  // existing path at both ends. Use one continuous ribbon across the landings.
  const edge = (z: number): Vec3[] => [[-62,.045,z],[-53,top,z],[53,top,z],[62,.045,z]];
  spanDeck(g, timber, edge(-halfWidth), edge(halfWidth), .17);
  for (const z of [-1.92,1.92]) member(g, basalt, [-53,top+.005,z], [53,top+.005,z], .16,.018);
  for (let i = -105; i <= 105; i++) {
    g.box([.012,.006,3.64],[i*.5,top+.001,0],basalt);
  }
  // The OSM junctions are at 1202.5/722.8 and 1246.5/725.2. Clear the
  // posts for the two accessible exits, including the diagonal western spur.
  for (const [x,dx] of [[7.5,-3.35],[51.4,.35]]) {
    const ramp = (side:number): Vec3[] => [[x+side*1.43,top,halfWidth],[x+dx+side*1.43,.045,9.85]];
    spanDeck(g,stone,ramp(1),ramp(-1),.16);
    g.box([2.65,.019,.34],[x,top+.009,1.55],tactile);
    for(const side of [-1,1]) railing(g,steel,ramp(side),.94,2.2);
  }
  for (const [a,b] of [[-53,5.96],[9.04,49.86]]) {
    railing(g,steel,[[a,top,2],[b,top,2]],.87,3.1);
  }

  // Only rail the exposed edges. A continuous crossbar at the back of
  // the four pockets would wall off the seats from the boardwalk.
  const cornerPosts = new Set<string>();
  const guard = (a:number,b:number) =>
    railing(g,steel,[[a,top,-2],[b,top,-2]],1.16,2.25,glass,cornerPosts);
  let previous = -53;
  for (const x of bays) {
    guard(previous,x-5.85);
    previous = x+5.85;
    const out = -9.05;
    g.box([12,.18,7],[x,top-.09,-5.55],timber);
    for (const s of [-1,1]) {
      const at = x+s*5.85;
      railing(g,steel,[[at,top,-2],[at,top,out+.14]],1.16,2.25,glass,cornerPosts);
      g.add(new THREE.CylinderGeometry(.18,.21,3.45,12),basalt,[x+s*4.5,-1.44,-8.15]);
      member(g,steel,[x+s*4.5,.12,-8.15],[x+s*4.5,.42,-5.8],.15,.14);
      const u = x+s*5.5;
      g.add(new THREE.CylinderGeometry(.081,.105,.66,12),basalt,[u,top+.33,-3.05]);
      g.add(new THREE.CylinderGeometry(.09,.09,.13,12),amber,[u,top+.725,-3.05]);
      g.add(new THREE.CylinderGeometry(.117,.117,.04,12),steel,[u,top+.81,-3.05]);
    }
    railing(g,steel,[[x-5.85,top,out+.14],[x+5.85,top,out+.14]],1.16,2.25,glass,cornerPosts);
    g.box([11.92,.21,.32],[x,.367,-8.15],basalt);
    g.box([11.86,.075,.055],[x,.54,out-.018],amber);
    for(let k=-11;k<=11;k++) g.box([.012,.006,6.85],[x+k*.5,top+.001,-5.54],basalt);
    // Slatted river-facing seat with a continuous low light and a clear
    // path behind it. The bottom of every leg rests on the deck.
    for(let i=0;i<6;i++) g.box([4.8,.065,.082],[x,top+.431,-5.31+i*.093],seat);
    for (const side of [-1,1]) {
      g.box([.11,.398,.43],[x+side*1.97,top+.199,-5.08],steel);
      g.box([.22,.026,.52],[x+side*1.97,top+.013,-5.08],basalt);
    }
    g.box([4.64,.04,.04],[x,top+.383,-5.29],amber);
    // Both rescue ladders attach to the outer face of an actual deck.
    if (Math.abs(x)===14) {
      const u=x+Math.sign(x)*3.2, z=out-.25;
      for(const side of [-1,1]) {
        const v=u+side*.31;
        member(g,steel,[v,-1.45,z],[v,top+.28,z],.05,.05,true);
        member(g,steel,[v,top+.28,z],[v,top+.28,out+.16],.05,.05,true);
        member(g,steel,[v,top+.28,out+.16],[v,top,out+.16],.05,.05,true);
      }
      for(let i=0;i<7;i++)member(g,steel,[u-.31,top-.15-i*.29,z],[u+.31,top-.15-i*.29,z],.04,.04,true);
    }
  }
  guard(previous,53);
  // Bake rotation because the Blender and worker contracts store translations.
  const group=site.group();
  for(const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
  return group;
}
