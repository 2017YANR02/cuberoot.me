import * as THREE from 'three';
import { box, type ShipKit, type XYZ } from './kit';
import { vesselSpecs } from './specs';

export const deck = vesselSpecs.antonis.deck;
export const tier = 2.85;
export const wing = deck + tier * 4;
export const roof = wing + 2.85;
export const sides = [-1, 1] as const;

export function fittings(kit:ShipKit) {
  return {
    kit,
    white:kit.paint(0xeeeae0, .55, .12),
    deckPaint:kit.paint(0x7b453b, .73, .18),
    edge:kit.paint(0xe6bc67, .58, .12),
    rim:kit.paint(0x9b3728),
    grey:kit.paint(0x93a09f, .53, .35),
    iron:kit.paint(0x424b50, .38, .6),
    black:kit.paint(0x1c2b33),
    rope:kit.paint(0xb89d74,.88,.02),
    orange:kit.paint(0xed601e),
    warm:kit.lamp(0xffcd87, .92),
    clear:kit.lamp(0xfff3d7, 2),
  };
}
export type Fittings = ReturnType<typeof fittings>;

// Fixed watch pattern. The same cabins stay lit when the level of detail changes.
export function cabinLight(f:Fittings,level:number,bay:number,side=0) {
  const key = level*19+bay*7+(side+1)*37;
  return ((key*key*13+key*5+11)%47)<18 ? f.warm : f.black;
}

// Rectangular tube used for long slender stanchions and battens.
const delta = new THREE.Vector3();
const up = new THREE.Vector3(0,1,0);
export function bar(p:THREE.Group,m:THREE.Material,a:XYZ,b:XYZ,w:number) {
  const d = delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const at:XYZ = [(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
  box(p,m,at,[w,d.length(),w]).quaternion.setFromUnitVectors(up,d.normalize());
}

export function rail(p:THREE.Group,m:THREE.Material,a:XYZ,b:XYZ,h=1.04) {
  const n = Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/2);
  for (let i=0;i<=n;i++) {
    const x = a[0]+(b[0]-a[0])*i/n, y = a[1]+(b[1]-a[1])*i/n, z = a[2]+(b[2]-a[2])*i/n;
    box(p,m,[x,y+h/2,z],[.056,h,.056]);
  }
  for (const v of [.44,h]) bar(p,m,[a[0],a[1]+v,a[2]],[b[0],b[1]+v,b[2]],v===h?.058:.035);
}
