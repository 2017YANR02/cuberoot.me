import {
  Color, DirectionalLight, HemisphereLight, InstancedMesh, Mesh, OrthographicCamera, PlaneGeometry,
  Scene, ShaderMaterial, Vector3, type BufferGeometry,
} from 'three';
import { adventure } from './adventure';
import { cubing } from './cubing';
import { daily } from './daily';
import { gestures } from './gestures';
import { Rig, markShapes } from './rig';
import { sharedShapes } from './kit';
import { tiles } from './tiles';
import { b2Pitch, shell } from './b2';
import { aurora, skyStory } from './sky';

// Shadow passes and the next frame may use the same Three.js frame index.
// Keep the reusable buffers alive across detail/grid swaps and dispose them
// with the shared renderer. Scene-local geometry can be freed immediately.
export const studioGeometry = new Set<BufferGeometry>([shell, tiles, ...sharedShapes, ...markShapes]);

function contact(r: Rig) {
  const plane = new PlaneGeometry(2, 2);
  const ground = [r.body, r.left, r.right, r.backLeft, r.backRight].map((part, index) => {
    const shadow = new Mesh(plane, new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { strength: { value: 0 } },
      vertexShader: `
        varying vec2 offset;
        void main() {
          offset = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec2 offset;
        uniform float strength;
        void main() {
          float v = max(0., 1. - dot(offset, offset));
          gl_FragColor = vec4(.033, .051, .119, v*v * strength);
          #include <colorspace_fragment>
        }`,
    }));
    shadow.rotation.x = -Math.PI / 2;
    r.stage.add(shadow);
    return () => {
      const s = r.actor.scale.x;
      shadow.position.copy(part.position).applyMatrix4(r.actor.matrix);
      const gap = Math.max(0, shadow.position.y - (index ? .15 : .94) * s);
      shadow.material.uniforms.strength.value = (index ? .7 : .55) / (1 + 6 * gap);
      shadow.position.y = .016;
      shadow.scale.set((index ? .36 : 1.61) * s, (index ? .37 : 1.32) * s, 1);
      shadow.visible = part.visible;
    };
  });
  return () => {
    r.actor.updateMatrix();
    for (const update of ground) update();
  };
}

// Orthographic portrait stage. The warm pool on the floor and the cool
// falloff beyond it follow world space when orbiting the live model.
function portraitStage(scene: Scene) {
  scene.background = new Color(0x647b84);
  // At the low portrait angle the top of the frame sees 118 units of floor.
  const floor = new Mesh(new PlaneGeometry(256, 256), new ShaderMaterial({
    vertexShader: `
      varying vec2 floorPoint;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        floorPoint = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec2 floorPoint;
      void main() {
        vec2 p = floorPoint;
        // Spread the distant pool across the studio floor for the low lens.
        p.y *= .25;
        float sun = smoothstep(-2.8, 1.6, p.x);
        float fade = smoothstep(-15., -1.8, p.y);
        float warm = smoothstep(-8.0, -3.2, p.y + sun * .85);
        vec3 distant = mix(vec3(.392,.482,.518), vec3(.70,.66,.59), fade);
        vec3 pool = mix(vec3(.83,.76,.64), vec3(.98,.85,.65), sun);
        vec3 colour = mix(distant, pool, warm);
        colour = mix(colour, vec3(.96,.89,.76), smoothstep(-1.6, 2.9, p.y));
        float spill = exp(-dot(floorPoint*vec2(.57,.48), floorPoint*vec2(.57,.48)));
        gl_FragColor = vec4(mix(colour, vec3(.24,.34,.44), spill * .66), 1.);
      }`,
  }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
}

export const defaultPitch = b2Pitch;

export function buildScene(id: string, detail: boolean, direct?: (rig: Rig) => (time: number) => void) {
  const r = new Rig();
  const act = direct?.(r) ?? gestures(id, r) ?? daily(id, r) ?? cubing(id, r) ?? adventure(id, r) ?? skyStory(id, r);
  if (!act) throw new Error('Missing Root Beast scene: ' + id);
  const lights = id === 'aurora' ? aurora(r) : undefined;
  const shadow = id === 'airmail' ? undefined : contact(r);
  const scene = new Scene();
  const portrait = detail && id === 'idle';
  if (portrait) portraitStage(scene);
  const key = new DirectionalLight(0xfff5ee, 2.14);
  key.position.set(-3.6, 6.7, 4.6);
  const rim = new DirectionalLight(0xc4e6ff, 2.65);
  rim.position.set(2.7, 3.25, -4.9);
  const fill = new HemisphereLight(0xfffbff, 0xc7d4ff, 1.27);
  const bounce = new DirectionalLight(0xfff2ec, .57);
  bounce.position.set(0, -1.8, 4);
  if (portrait) {
    key.position.set(-4, 5, 5);
    rim.position.set(4.5, 3.8, -2);
    rim.color.setHex(0xfff2db);
    fill.groundColor.setHex(0xaac3e7);
    bounce.position.set(3.2, 4, 2);
  }
  scene.add(r.stage, key, rim, fill, bounce);
  if (detail) {
    key.castShadow = true;
    key.shadow.normalBias = .014;
    key.shadow.bias = -.00029;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -2.8, right: 2.8, bottom: -2.8, top: 2.8 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.intensity = .48;
  }
  const geometries = new Set<BufferGeometry>();
  scene.traverse(node => {
    if (!(node instanceof Mesh)) return;
    if (!studioGeometry.has(node.geometry)) geometries.add(node.geometry);
    if (detail && node.material.isMeshStandardMaterial && !node.material.transparent) {
      node.castShadow = node.receiveShadow = true;
    }
  });

  const d = portrait ? 5.36 / 2 : r.span / 2;
  const h = portrait ? d * 9 / 16 : d;
  const distance = portrait ? 32 : 9;
  const camera = new OrthographicCamera(-d, d, h, -h, .1, portrait ? distance + 128 : 40);
  const center = new Vector3(0, portrait ? 1.254 : 1.16, 0);
  const pose = (t: number, yaw = 0, pitch = defaultPitch, gaze?: { x: number; y: number }) => {
    // Hold the calibrated opening pose briefly, then play the full loop.
    if (id === 'idle') t = Math.max(0, (t - .1) / .9);
    r.reset(t);
    act(t);
    if (gaze) {
      r.lookX = gaze.x;
      r.lookY = -gaze.y;
      r.body.rotation.y += .32 * gaze.x;
      r.body.rotation.x += .11 * gaze.y;
    }
    r.finish();
    lights?.(t);
    shadow?.();
    if (portrait) {
      // Leave extra room for the raised tail as it swings into the foreground.
      const elevation = Math.max(0, pitch - defaultPitch);
      center.y = 1.254 - .16 * Math.sin(elevation);
      camera.zoom = 1 / (1 + .13 * Math.abs(Math.sin(yaw / 2)) + .35 * Math.sin(1.93 * elevation));
      camera.updateProjectionMatrix();
    }
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw).add(center);
    camera.lookAt(center);
    r.sky.quaternion.copy(camera.quaternion);
  }
  function dispose() {
    scene.traverse(node => {
      if (node instanceof InstancedMesh) node.dispose();
      if (node instanceof Mesh) node.material.dispose();
    });
    key.shadow.dispose();
    for (const g of geometries) g.dispose();
  }
  return { scene, camera, pose, dispose };
}
