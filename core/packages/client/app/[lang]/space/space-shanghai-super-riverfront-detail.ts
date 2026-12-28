import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Point } from './space-shanghai-block';
import type { BrandKit } from './space-shanghai-super-cladding';

const deg=Math.PI/180;

/**
 * Lightweight public-facing details for the Super Brand river terrace.
 * This deliberately stays separate from the existing super-river shell so it
 * can be enabled or omitted by distance without replacing the mall geometry.
 */
export function superBrandRiverfrontDetail(g:CityGeometry,c:Point,kit:BrandKit) {
  const {stone,tuft,bronze,lamps,metal,warm}=kit;
  const terraceY=37.433;
  const radius=33.52;
  const planterAngles=[127,145,163,181,199,217];
  for(const angle of planterAngles) {
    const a=angle*deg;
    const x=c[0]+radius*Math.cos(a), z=c[1]+radius*Math.sin(a);
    g.add(new THREE.CylinderGeometry(.72,.80,.46,16),stone,[x,terraceY+.23,z]);
    g.add(new THREE.SphereGeometry(.46,10,6),tuft,[x,terraceY+.69,z]);
    g.add(new THREE.CylinderGeometry(.055,.055,.46,8),bronze,[x,terraceY+.94,z]);
  }
  const benchAngles=[138,180,211];
  for(const angle of benchAngles) {
    const a=angle*deg;
    const x=c[0]+30.32*Math.cos(a), z=c[1]+30.32*Math.sin(a);
    const tangent=[-Math.sin(a),0,Math.cos(a)] as const;
    g.box([2.05,.13,.52],[x,terraceY+.33,z],warm);
    g.box([1.84,.42,.11],[x,terraceY+.13,z],metal);
    g.box([.08,.43,.08],[x+tangent[0]*.78,terraceY+.10,z+tangent[2]*.78],bronze);
    g.box([.08,.43,.08],[x-tangent[0]*.78,terraceY+.10,z-tangent[2]*.78],bronze);
  }
  // Four low marker lights keep the river edge readable without adding a
  // second high-intensity light rig to the night scene.
  for(const angle of [130,160,190,220]) {
    const a=angle*deg;
    const x=c[0]+34.02*Math.cos(a), z=c[1]+34.02*Math.sin(a);
    g.add(new THREE.CylinderGeometry(.08,.10,.42,10),bronze,[x,terraceY+.21,z]);
    g.add(new THREE.CylinderGeometry(.15,.15,.035,12),lamps,[x,terraceY+.44,z]);
  }
}
