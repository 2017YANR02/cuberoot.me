import * as THREE from 'three';
import type { VesselKind } from './specs';

// Bake the indirect light of the strip lights, pendants and working deck
// lamps once, in vessel coordinates. Each vessel then fades its fixtures
// and their spill together, without adding point lights to the whole river.
export function deckLighting(kind:VesselKind,at:THREE.Vector3,output:THREE.BufferAttribute,i:number) {
  const {y,z}=at,x=Math.abs(at.x);
  let amber=0,blue=0;
  if(kind==='star') {
    if(y>=1.59 && y<10.66 && z<=18 && z>=-14.95 && x<6.47) {
      // Aisle coves and three pendant clusters over the double-height room.
      const aisle=Math.max(0,1-Math.abs(x-4.76)*.32);
      const pendant=Math.max(0,1-Math.hypot(x,z-Math.round(z/5.8)*5.8)*.168);
      amber=(.21+.24*aisle+.33*pendant)*(y>7.68 && z<-5 ? .22 : 1);
    } else if(y>=10.66) {
      amber=.067+.32*Math.max(0,1-Math.hypot(x,z-1.7)*.125);
    } else if(y>.01) {
      blue=.061+.071*Math.max(0,1-Math.abs(y-1.29));
      if(y>1.6) amber=.116*Math.max(0,1-x/6.72);
    }
  } else if(y>=9.3) {
    if(z>73 && z<86 && x<11.1) {
      amber=y<20.75 ? .247 : .062;
      blue=.041;
    } else if(z>=-90 && z<=71) {
      // Pools under the lamps at the ends of each hatch. The centreline
      // stays darker than the two walkways down the sides.
      const gap=Math.abs((z+90)%23-11.5);
      amber=.038+.245*Math.max(0,(x-8)/8)*Math.max(0,(gap-3.5)/8);
    } else {
      amber=.095+.09*Math.max(0,1-Math.abs(y-10)*.15);
    }
  }
  output.setXYZ(i,amber+blue*.37,amber*.62+blue*.72,amber*.29+blue);
}

export function lightSpill(material:THREE.MeshStandardMaterial,night:THREE.Uniform<number>) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.vesselNight=night;
    shader.vertexShader='attribute vec3 spill; varying vec3 vSpill;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vSpill = spill;');
    shader.fragmentShader='uniform float vesselNight; varying vec3 vSpill;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vSpill * vesselNight;');
  };
  material.customProgramCacheKey=()=>'ship-deck-light-v1';
}
