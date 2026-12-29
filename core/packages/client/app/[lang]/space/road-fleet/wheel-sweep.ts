import * as THREE from 'three';
import { tau } from '../cybercab/drive-machining';
import type { RoadKit, WheelRoll } from './kit';
import { lugRows, type Axle } from './wheels-tires';
import { spokeRoots } from './wheels-metal';

// Estimate the displayed angular footprint in repeats, independently for
// each corner. Smooth frame cadence, not wheel phase. Braking, reversing
// and stopping then restore the exact geometry, even on the final redraw.
function wheelExposure(pitch: number) {
  let time = 0, distance = 0, period = 0, previous = 0;
  return (now: number, travel: number, speed: number) => {
    const dt = now - time, step = Math.abs(travel - distance);
    // Resize and mirror refreshes may draw the very same simulation state.
    if (!dt && !step && speed) return previous;
    time = now;
    distance = travel;
    if (dt <= 0 || dt > .2 || !speed) {
      period = previous = 0;
      return 0;
    }
    period = period ? period + (dt - period) * -Math.expm1(-dt / .12) : dt;
    const cycles = Math.min(step / dt, Math.abs(speed) * 1.6) * period / pitch;
    previous = THREE.MathUtils.smoothstep(cycles, .12, .52);
    return previous;
  };
}

// Operate on the original opaque draw. Positive coverage denotes a spoke,
// negative a lug and zero an untouched barrel or mounting face. The fixed
// screen-space threshold leaves the actual disc and caliper visible between
// swept spokes even on render targets without multisampling.
function shutter(material: THREE.MeshStandardMaterial, amount: { value: number }) {
  material.customProgramCacheKey = () => 'fleet-wheel-sweep-v1';
  material.onBeforeCompile = shader => {
    shader.uniforms.wheelExposure = amount;
    shader.vertexShader = /* glsl */ `
      attribute vec3 wheelSweep;
      uniform float wheelExposure;
      varying float wheelCoverage;
    ` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', /* glsl */ `
        #include <beginnormal_vertex>
        float sweep = abs(wheelExposure), coverage = wheelSweep.y;
        float angle = wheelSweep.x * wheelExposure;
        vec2 swept = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * position.yz;
        wheelCoverage = 1.;
        if (coverage != 0. && sweep > 0.) {
          vec2 radial = normalize(swept);
          vec3 smoothNormal = vec3(wheelSweep.z, radial);
          if (coverage > 0.) {
            smoothNormal = vec3(sign(position.x), radial * wheelSweep.z);
            wheelCoverage = coverage / mix(coverage, 1., sweep);
          }
          if (dot(smoothNormal, normal) < -.65) smoothNormal *= -1.;
          objectNormal = mix(objectNormal, normalize(smoothNormal), sweep);
        }
      `)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.yz = swept;');
    shader.fragmentShader = 'varying float wheelCoverage;\n' + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', /* glsl */ `
        #include <clipping_planes_fragment>
        if (wheelCoverage < 1.) {
          float rank = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
          if (rank > wheelCoverage) discard;
        }
      `);
  };
}

export function sweepWheel(k: RoadKit, a: Axle, spin: THREE.Group, pieces: THREE.Group,
                           corner: keyof WheelRoll, side: number) {
  const farm = k.model === 'tractor';
  let finish: THREE.MeshStandardMaterial | undefined;
  for (const node of pieces.children) {
    if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) continue;
    const g = node.geometry;
    if (!g.hasAttribute('wheelSweep')) {
      if (farm) continue;
      // Match attributes so the whole rim remains one batch.
      g.setAttribute('wheelSweep', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    }
    node.material = finish ??= node.material.clone();
  }
  if (!finish) return;
  const amount = { value: 0 };
  shutter(finish, amount);
  const sample = wheelExposure(tau * a.radius / (farm ? lugRows(a) : spokeRoots));
  // Batching bakes the left rim's Y half-turn into its vertices. The
  // directional tractor lugs have the same winding on both sides.
  k.animate(spin, p => {
    amount.value = (farm ? 1 : side) * sample(p.time, p.wheels?.[corner] ?? p.metres, p.parked ? 0 : p.speed);
  });
}
