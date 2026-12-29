import * as THREE from 'three';
import type { VehiclePose } from './kit';
import type { Traveller } from '../space-bund-traveller';

// All three emitters and their road spill read the same displayed state.
// Keep the brake pedal and the drivetrain independent of regenerative drag.
export class VehicleSignals {
  head = false;
  stop = false;
  reverse = false;
  private previous = 0;
  private speed = 0;
  private slowing = false;

  update(p:VehiclePose, ride:boolean) {
    const dt = p.time - this.previous, speed = Math.abs(p.speed);
    if (!ride || p.parked || !speed || dt < 0 || dt > .25 || p.power > 0) this.slowing = false;
    else if (dt > 0) {
      // Measured deceleration in either gear. Use a lower release threshold
      // to keep the lamps steady when coasting close to the speed governor.
      const threshold = p.power < 0 ? 1 : 1.4;
      this.slowing = this.speed - speed > dt * threshold * (this.slowing ? .8 : 1);
    }
    this.speed = speed;
    this.previous = p.time;
    this.head = !p.parked && p.lights;
    this.stop = !p.parked && (p.brake || this.slowing);
    this.reverse = !p.parked && p.gear === 'R';
  }
}

// One city-local projection on the existing asphalt, paving and lane paint.
// No extra light in the global Three light list, shadow map or overlay pass.
export class RoadLights {
  private readonly local = { value:new THREE.Matrix4() };
  private readonly levels = { value:new THREE.Vector4(0,0,0,0) };

  follow(driver:Traveller | undefined, darkness:number) {
    const car = driver?.fleet;
    if (!driver || !car?.signals.head) {
      this.levels.value.setScalar(0);
      return;
    }
    // The traveller is a direct child of the scene. Its transform already
    // includes the road grade and camber, independent of the chase camera.
    this.local.value.makeRotationFromQuaternion(driver.root.quaternion).setPosition(driver.root.position).invert();
    this.levels.value.set(.12 + .88 * darkness, car.signals.stop ? 1 : .16,
      Number(car.signals.reverse), Number(car.model === 'tractor'));
  }

  // Detailed GLB streets sit on top of the base road. Wrap their final
  // shader as well, including streamed tiles and procedural West Bund infill.
  receiveFinish(m:THREE.Material, key:string) {
    if (/^(?:bund-.+|pudong-finish|xuhui)-(?:road|asphalt|paint|kerb|tarmac|pavers|pavement|paving|esplanade|drive)-v1$/.test(key)
        || key === 'pudong-arrivals-v1') this.receive(m);
  }

  private readonly receivers = new WeakSet<THREE.Material>();

  receive(m:THREE.Material) {
    if (this.receivers.has(m)) return;
    this.receivers.add(m);
    const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (shader,renderer) => {
      compile.call(m,shader,renderer);
      shader.uniforms.roadToCar = this.local;
      shader.uniforms.roadLamps = this.levels;
      shader.vertexShader = 'uniform mat4 roadToCar; varying vec3 roadLocal;\n' +
        shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
          roadLocal = (roadToCar * (modelMatrix * vec4(transformed,1.))).xyz;`);
      shader.fragmentShader = 'uniform vec4 roadLamps; varying vec3 roadLocal;\n' +
        shader.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          if (roadLamps.x > 0. && abs(roadLocal.y) < 1.6 && abs(roadLocal.x) < 11.) {
            float ahead = -roadLocal.z - 2.4;
            float behind = roadLocal.z - 2.4;
            float tractor = roadLamps.w;
            float xLane = abs(roadLocal.x);
            float level = 1. - smoothstep(.45, 1.6, abs(roadLocal.y));
            vec3 spill = vec3(0.);
            if (ahead > 0. && ahead < 52.) {
              // Two warm/cool lobes merge as the optics spread. The 6R has
              // higher, closer-set lamps and a shorter, wider working beam.
              float offset = mix(.69,.25,tractor) + .024*ahead;
              float width = .43 + mix(.155,.21,tractor)*ahead;
              vec2 lobes = 1. - smoothstep(.14,1.,abs(roadLocal.x+vec2(-offset,offset))/width);
              float beam = lobes.x + lobes.y - lobes.x*lobes.y;
              float range = mix(52.,35.,tractor);
              float fall = smoothstep(.12,mix(2.6,4.,tractor),ahead)
                * (1.-smoothstep(.14*range,range,ahead))/(1.+.0017*ahead*ahead);
              spill = mix(vec3(.79,.93,1.),vec3(1.,.93,.74),tractor)*beam*fall*2.5;
            } else if (behind > 0. && behind < 9.) {
              float stopPool = 1.-smoothstep(.08,.52+.33*behind,abs(xLane-.84));
              float backing = 1.-smoothstep(.15,.9+.36*behind,xLane);
              spill = vec3(1.,.013,.009)*roadLamps.y*stopPool*(1.-smoothstep(.25,3.,behind))*1.3
                + vec3(.76,.9,1.)*roadLamps.z*backing*(1.-smoothstep(1.,9.,behind))*1.45;
              spill *= smoothstep(0.,.55,behind);
            }
            totalEmissiveRadiance += diffuseColor.rgb * spill * level * roadLamps.x;
          }`);
    };
    m.customProgramCacheKey = () => key + '-road-lamps-v1';
  }
}
