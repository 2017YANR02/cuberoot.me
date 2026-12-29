import * as THREE from 'three';
import type { RoadKit } from './kit';
import type { Axle } from './wheels-tires';

// One batch for both tyres. Each instance follows a short arc, with a low,
// wide fan from the outer shoulder and a narrower stream from the tread.
// Dimensions are visual estimates in metres, in the unsprung axle frame.
const vertex = /* glsl */ `
attribute vec4 drop;
uniform vec3 tyre;
uniform float seconds, direction, energy, water;
uniform vec4 tracks[15];
uniform vec3 motion;
varying vec2 q;
varying float coverage;
#include <fog_pars_vertex>
void main() {
  q = position.xy;
  float side = sign(drop.x), fan = abs(drop.x)-1.;
  float width = drop.z-.5, scatter = drop.w-.5;
  float flight = .59-.21*fan+.14*scatter;
  float t = fract(seconds/flight+drop.y);
  // Interpolate the accepted path for this drop's age. At 20 Hz the
  // longest flight (.66 s) fits between samples 13 and 14.
  float age = t*flight*20.;
  int i = int(age);
  vec4 track = mix(tracks[i],tracks[i+1],fract(age));
  float scale = .205*(1.+.34*scatter-.28*fan);
  vec2 drift = (side<0. ? track.xy : track.zw)*(scale/flight);
  float z = direction*tyre.z*.22+drift.y;
  float spread = energy*(.29+.90*fan+.48*width+.25*scatter);
  float x = tyre.x+tyre.y*(mix(.67*width,.35+.27*width,fan))+spread*t*(1.6-.6*t);
  float arc = 4.905*flight*flight*energy;
  vec3 centre = vec3(side*x+drift.x,.012+arc*t*(1.-t),z);

  // Align the shutter streak with the projected velocity, including the
  // perspective fan seen looking straight down the road behind the car.
  // A released drop turns in the axle frame by the inverse of car yaw.
  float run = scale*(side<0. ? motion.x : motion.y);
  vec2 spin = motion.z*flight*vec2(-drift.y,drift.x);
  vec3 tangent = vec3(side*spread*(1.6-1.2*t)+spin.x,arc*(1.-2.*t),run+spin.y);
  vec4 mvPosition = modelViewMatrix*vec4(centre,1.);
  vec3 velocity = mat3(modelViewMatrix)*tangent;
  float depth = max(.1,-mvPosition.z);
  vec2 projected = velocity.xy+velocity.z*mvPosition.xy/depth;
  vec2 axis = projected*inversesqrt(max(.000001,dot(projected,projected)));
  vec2 transverse = vec2(axis.y,-axis.x);
  float radius = (.006+.015*t)*(.92+.76*width);
  float span = (.025+.023*drop.w)*q.y;
  vec2 edge = radius*(transverse*q.x+axis*q.y);
  mvPosition.xyz += velocity*span;
  mvPosition.xy += edge;
  float height = centre.y+tangent.y*span+dot(modelViewMatrix[1].xy,edge);
  coverage = water*(.32+.12*width)*smoothstep(.5,1.7,depth)
    *smoothstep(.0,.022,height)*smoothstep(.0,.058,t)*(1.-smoothstep(.55,1.,t));
  gl_Position = projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;

const fragment = /* glsl */ `
varying vec2 q;
varying float coverage;
#include <fog_pars_fragment>
void main() {
  float mask = max(0.,1.-dot(q,q));
  vec3 light = vec3(.72,.78,.83);
  #ifdef USE_FOG
    light = .075*light+.91*fogColor;
  #endif
  gl_FragColor = vec4(light,coverage*mask*mask);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

function plume(rear: Axle, tracks: THREE.Vector4[], motion: THREE.Vector3) {
  const plane = new THREE.PlaneGeometry(2,2);
  const g = new THREE.InstancedBufferGeometry();
  g.index = plane.index;
  g.setAttribute('position',plane.attributes.position);
  // Stratify ages per wheel and branch. Keep per-instance data static.
  const n = 144, seeds = new Float32Array(n*4*4);
  let state = 719;
  const random = () => ((state = Math.imul(state,1664525)+1013904223) >>> 0)/4294967296;
  for (let i=0;i<n*4;i++) {
    seeds[i*4] = (i&1 ? 1 : -1)*(i&2 ? 2 : 1);
    seeds[i*4+1] = ((i>>2)+random())/n;
    seeds[i*4+2] = random();
    seeds[i*4+3] = random();
  }
  g.instanceCount = n*4;
  g.setAttribute('drop',new THREE.InstancedBufferAttribute(seeds,4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(),10);
  const m = new THREE.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,fog:true,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      tyre:{value:new THREE.Vector3(rear.x,rear.width,rear.radius)},
      seconds:{value:0},direction:{value:1},energy:{value:0},water:{value:0},
      tracks:{value:tracks},motion:{value:motion}},
  });
  const mesh = new THREE.Mesh(g,m);
  mesh.name = 'Rear tyre spray';
  mesh.position.z = rear.z;
  mesh.raycast = () => {};
  return mesh;
}

export function bindTireSpray(k: RoadKit, rear: Axle) {
  const axle = k.part('rearTires');
  let mesh: ReturnType<typeof plume> | undefined;
  // Left/right XZ displacement in the current rear-axle frame, at 50 ms
  // intervals. Both the city and the trial record only accepted wheel travel.
  const tracks = Array.from({length:15},()=>new THREE.Vector4(0,0,0,0));
  const motion = new THREE.Vector3();
  let time = -Infinity, left = 0, right = 0, direction = 0;
  k.animate(axle,p => {
    const speed = Math.abs(p.speed);
    const water = (p.surfaceWater ?? 0)*THREE.MathUtils.smoothstep(speed,1.5,13);
    if (p.parked || water < .005) {
      if (mesh) mesh.visible = false;
      time = -Infinity;
      return;
    }
    const l = p.wheels?.rl ?? p.metres, r = p.wheels?.rr ?? p.metres;
    const dt = p.time-time, sign = Math.sign(p.speed);
    const dl = l-left, dr = r-right;
    const compression = 1/(1+.027*speed);
    if (dt<0 || dt>.25 || sign!==direction || Math.abs(dl)+Math.abs(dr)>300*dt+.2) {
      for (const sample of tracks) sample.set(0,0,0,0);
      motion.set(p.speed*compression,p.speed*compression,0);
    } else if (dt>0) {
      const yaw = (dr-dl)/(2*rear.x), c = Math.cos(yaw), s = Math.sin(yaw);
      const shift = dt*20, steps = Math.floor(shift);
      motion.set(dl*compression/dt,dr*compression/dt,yaw/dt);
      for (let i=tracks.length-1;i>0;i--) {
        const point = tracks[i], j = Math.max(0,i-steps);
        point.copy(tracks[j]).lerp(tracks[Math.max(0,j-1)],shift-steps);
        const {x,y,z,w} = point;
        const f = Math.min(1,i/shift), angle = yaw*f*.5;
        const dx = -Math.sin(angle)*compression*f, dz = Math.cos(angle)*compression*f;
        point.set(c*x-s*y+dl*dx,s*x+c*y+dl*dz,c*z-s*w+dr*dx,s*z+c*w+dr*dz);
      }
    }
    time = p.time; left = l; right = r; direction = sign;
    // Keep the accepted track when a wall forces the camera into the cab.
    if (!p.exterior) {
      if (mesh) mesh.visible = false;
      return;
    }
    // Stay on the road frame when the sprung body pitches or rolls.
    // RoadCar.dispose owns the geometry and material through this group.
    if (!mesh) {
      mesh = plume(rear,tracks,motion);
      axle.add(mesh);
    }
    mesh.visible = true;
    const u = mesh.material.uniforms;
    u.seconds.value = p.time;
    u.direction.value = sign;
    u.energy.value = speed/(13+speed);
    u.water.value = water;
  });
}
