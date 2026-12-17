import * as THREE from 'three';
import { jointSurface, poseJointSurface } from './jointSurface';
import { SIZE } from '../define';
import { curveEdge, edgeAttributes } from './handSubdivision';
import { HAND_DIGITS, type HandModel } from './handModel';
import { microSurface, nailNormals, nailReflection, skinField, skinNormals } from './handDetail';
import type { TurningSlabs } from './fourLayerContact';

// The lab keeps the rig's vertex shader (posed folds and curved edge
// midpoints) in every view. An overrideMaterial would lose both of them.
export function inspectHandSurface(material: THREE.MeshStandardMaterial, controls: {
  lightRotation: THREE.Matrix3;
  padWarmth: { value: number };
  isolated: { value: boolean };
  clay: { value: boolean };
  focusDigit: { value: number };
}) {
  const compile = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey();
  material.customProgramCacheKey = () => cacheKey + '-inspection';
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.lightRotation = { value: controls.lightRotation };
    shader.uniforms.padWarmth = controls.padWarmth;
    shader.uniforms.isolated = controls.isolated;
    shader.uniforms.clay = controls.clay;
    const header = '#define HAND_INSPECTION\nuniform bool isolated;\n';
    shader.vertexShader = header + shader.vertexShader;
    shader.fragmentShader = header + 'uniform mat3 lightRotation; uniform float padWarmth; uniform bool clay;\n'
      + shader.fragmentShader;
    // Interpolate a weight, never a numeric finger ID. Interpolating IDs
    // makes bright stripes across the web between unrelated digits.
    shader.uniforms.focusDigit = controls.focusDigit;
    shader.vertexShader = 'attribute float editWeight; varying float vEditWeight;\n'
      + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEditWeight = editWeight;');
    shader.fragmentShader = 'uniform float focusDigit; varying float vEditWeight;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `#include <opaque_fragment>
        if (focusDigit != 0.) gl_FragColor.a *= mix(.36, 1., smoothstep(.0, .94, vEditWeight));`);
  };
  material.needsUpdate = true;
}

// Only the skin and nail programs change. In Three, lights in a layer enabled
// on the camera still illuminate every lit object, including the stickers.
const studio = /* glsl */`
  vec3 eye = normalize(vViewPosition);
  vec3 key = normalize(vec3(-.62, .73, .52));
  vec3 strip = normalize(vec3(.95, .38, -.46));
  #ifdef HAND_INSPECTION
    key = lightRotation * key;
    strip = lightRotation * strip;
  #endif
  float facing = max(dot(normal, eye), 0.);
  float grazing = pow(1. - min(facing, 1.), 3.);
  float softKey = clamp((dot(normal, key) + .30) / 1.30, 0., 1.);
  float edgeGlow = max(dot(normal, strip), 0.);
  // Soft fill keeps shadowed knuckles close to the surrounding skin hue.
  vec3 wrap = vec3(1., .939, .91) * softKey * .78
    + vec3(.65, .80, 1.) * edgeGlow * .735
    + vec3(.115, .081, .063) * (1. - softKey) * (.56 + grazing);
  float gloss = 1. - smoothstep(.38, .64, roughnessFactor);
  float sheen = pow(max(0., dot(normal, normalize(eye + key))), mix(28., 98., gloss));
  float rim = pow(max(0., dot(normal, normalize(eye + strip))), mix(14., 54., gloss));
  reflectedLight.indirectDiffuse *= vec3(.293, .274, .268);
  reflectedLight.directDiffuse *= .56;
  reflectedLight.directDiffuse += diffuseColor.rgb * wrap;
  #if defined(HAND_INSPECTION) && defined(HAND_COUNT)
    // A broad near-camera bounce lifts the underside of a curled finger.
    // Localised warmth stays on the pads rather than ringing the joints.
    if (!clay) {
      float pad = smoothstep(.01, .94, vPad.z);
      vec3 bounce = vec3(.20, .110, .107) * (.48 + .52*facing);
      bounce += pad * padWarmth * vec3(.47, .12, .20);
      reflectedLight.directDiffuse += diffuseColor.rgb * bounce;
    }
  #endif
  reflectedLight.directSpecular *= .68;
  reflectedLight.directSpecular += (.62 + .9 * gloss) *
    (vec3(1., .97, .90) * sheen * .125 + vec3(.78, .88, 1.) * rim * (.12 + .19 * grazing));
`;

// The skeleton is already posed when onBeforeRender runs. Approximate the
// neighbouring fingers' solid angle at each vertex instead of rendering a
// shadow atlas per view. Surfaces facing away from the occluder get no shadow.
const fingerShade = /* glsl */`
  attribute vec4 bindHand;
  attribute vec4 fingerPad;
  attribute vec4 ridgeFlow;
  uniform vec4 digitPoints[20 * HAND_COUNT];
  uniform mat4 viewToHandRig;
  varying vec3 vRigPosition;
  varying float vDigitShade;
  varying vec4 vRestPosition;
  varying vec4 vPad;
  varying vec4 vFlow;
  float fingerShade(vec3 p, vec3 n, vec4 a, vec4 b) {
    vec3 line = b.xyz - a.xyz;
    float t = clamp(dot(p - a.xyz, line) / max(dot(line,line), .001), 0., 1.);
    vec3 delta = a.xyz + t * line - p;
    float r = mix(a.w, b.w, t);
    float inv = inversesqrt(max(dot(delta,delta), r*r));
    float projected = r * inv;
    return max(0., dot(delta, n) * inv) * projected * projected;
  }
`;

const evaluateShade = /* glsl */`
  vRigPosition = (viewToHandRig * mvPosition).xyz;
  vRestPosition = bindHand;
  vPad = fingerPad;
  vFlow = ridgeFlow;
  vDigitShade = 0.;
  vec3 skinNormal = normalize(transformedNormal);
  for (int i = 0; i < 20 * HAND_COUNT; i += 4) {
    float a = fingerShade(mvPosition.xyz, skinNormal, digitPoints[i], digitPoints[i+1]);
    float b = fingerShade(mvPosition.xyz, skinNormal, digitPoints[i+1], digitPoints[i+2]);
    float c = fingerShade(mvPosition.xyz, skinNormal, digitPoints[i+2], digitPoints[i+3]);
    vDigitShade += max(a, max(b,c));
  }
`;

// Evaluate the three parts of the turning cube separately. In particular a
// fingertip over a rotating corner must not keep the shadow of the home cube.
const surface = /* glsl */`
  varying vec3 vRigPosition;
  varying float vDigitShade;
  varying vec4 vRestPosition;
  varying vec4 vPad;
  varying vec4 vFlow;
`;

const cubeDistance = /* glsl */`
  uniform vec3 layerAxis;
  uniform vec4 layerSpan;
  const float cubeHalf = ${(SIZE * 1.5).toFixed(1)};
  float slabGap(vec3 p, float lo, float hi) {
    if (hi <= lo) return 1.e4;
    float along = dot(p, layerAxis);
    vec3 distances = abs(p - layerAxis * along) - cubeHalf;
    distances += layerAxis * (cubeHalf + max(lo - along, along - hi));
    return length(max(distances, vec3(0.)));
  }
  float contactGap(vec3 p) {
    #ifdef HAND_INSPECTION
      if (isolated) return 1.e4;
    #endif
    vec3 spun = p * layerSpan.w + cross(layerAxis, p) * layerSpan.z
      + layerAxis * dot(layerAxis, p) * (1. - layerSpan.w);
    return min(slabGap(spun, layerSpan.x, layerSpan.y),
      min(slabGap(p, -cubeHalf, layerSpan.x), slabGap(p, layerSpan.y, cubeHalf)));
  }
`;

const occlusion = /* glsl */`
  float gap = contactGap(vRigPosition);
  float contact = .59 * exp(-gap * .064) + .22 * exp(-gap * .014);
  float covered = min(.85, 1. - (1. - contact) * exp(-.88 * vDigitShade));
  vec3 visibility = 1. - vec3(.789, .816, .834) * covered;
  reflectedLight.indirectDiffuse *= visibility;
  reflectedLight.directDiffuse *= visibility;
  reflectedLight.directSpecular *= 1. - .91 * covered;
`;

// Pixel footprint on a plane facing the viewer. Keep it independent of
// dFdx/dFdy: differentiating an already differentiated height is undefined.
const viewport = new THREE.Vector4();
function pixelFootprint(target: THREE.Vector2, renderer: THREE.WebGLRenderer, camera: THREE.Camera, units: number) {
  const height = renderer.getCurrentViewport(viewport).w;
  const projection = camera.projectionMatrix.elements;
  const size = 2 / Math.max(1.e-6, units * height * projection[5]);
  target.set(-projection[11]*size, projection[15]*size);
}

const inspectionSurface = /* glsl */`
  #ifdef HAND_INSPECTION
    if (clay) {
      diffuseColor.rgb = vec3(.61, .625, .64);
      roughnessFactor = .78;
      normal = nonPerturbedNormal;
    }
  #endif
`;

export function lightHandMaterial(mat: THREE.MeshStandardMaterial, model?: HandModel,
  rig?: THREE.Group, slabs?: TurningSlabs, second?: HandModel) {
  const skin = !!model?.bakeWrinkles && !!rig && !!slabs && (!second || !!second.bakeWrinkles);
  const count = second ? 2 : 1;
  const rigPerMm = (model?.unitScale ?? 1000) / 1000;
  const joints: THREE.Vector4[] = [];
  const pixels = new THREE.Vector2();
  const points = Array.from({ length: 20 * count }, () => new THREE.Vector4());
  const curls = Array.from({ length: HAND_DIGITS.length * count }, () => new THREE.Vector2());
  const viewToHandRig = new THREE.Matrix4(), layerAxis = new THREE.Vector3(), layerSpan = new THREE.Vector4();
  if (skin) {
    const models = second ? [model, second] : [model];
    for (const j of models.flatMap(m => m.bakeWrinkles ?? [])) {
      if (j.kind === 'palm') continue;
      joints.push(new THREE.Vector4(j.px, j.py, j.pz, j.radius).divideScalar(rigPerMm),
        new THREE.Vector4(...j.axis.toArray(), j.width / rigPerMm),
        new THREE.Vector4(...j.across.toArray(), j.seed));
    }
    const fingers = models.flatMap(m => HAND_DIGITS.map(name => m.fingers[name]));
    const centers = fingers.flatMap(f => [f.root, f.mid, f.tip, f.tip]);
    const p = new THREE.Vector3();
    const hinge = new THREE.Euler();
    mat.onBeforeRender = (renderer, _scene, camera) => {
      pixelFootprint(pixels, renderer, camera, rigPerMm);
      viewToHandRig.copy(rig.matrixWorld).invert().multiply(camera.matrixWorld);
      layerAxis.setScalar(0)[slabs.axis] = 1;
      layerSpan.set(slabs.lo, slabs.hi, slabs.sin, slabs.cos);
      // Use the signed flexion channel, as in measureFinalHandPose. Thumb
      // opposition and sideways splay alone must not close a palmar fold.
      for (let i = 0; i < fingers.length; i++) {
        const f = fingers[i];
        curls[i].set(
          (f.restBend?.[0] ?? 0) - hinge.setFromQuaternion(f.mid.quaternion, 'YZX').y,
          (f.restBend?.[1] ?? 0) - hinge.setFromQuaternion(f.tip.quaternion, 'YZX').y,
        );
      }
      for (let i = 0; i < centers.length; i++) {
        const f = fingers[i >> 2], j = i % 4;
        if (j === 3 && f.tipOffset) p.copy(f.tipOffset).multiplyScalar(.76).applyMatrix4(f.tip.matrixWorld);
        else p.setFromMatrixPosition(centers[i].matrixWorld);
        p.applyMatrix4(camera.matrixWorldInverse);
        const radius = f.segLens[2] * (j === 0 ? .39 : j === 1 ? .34 : j === 2 ? .30 : .245);
        points[i].set(p.x, p.y, p.z, radius);
      }
    };
  }
  mat.customProgramCacheKey = () => skin ? 'mano-skin-v6-' + count : 'hand-studio-v2';
  mat.onBeforeCompile = shader => {
    if (skin) {
      shader.uniforms.rigPerMm = { value: rigPerMm };
      shader.uniforms.pixelSize = { value: pixels };
      shader.uniforms.jointField = { value: joints };
      shader.uniforms.digitPoints = { value: points };
      shader.uniforms.digitCurl = { value: curls };
      shader.uniforms.viewToHandRig = { value: viewToHandRig };
      shader.uniforms.layerAxis = { value: layerAxis };
      shader.uniforms.layerSpan = { value: layerSpan };
      const prefix = '#define HAND_COUNT ' + count + '\n';
      const vertex = second ? shader.vertexShader : edgeAttributes + shader.vertexShader.replace(
        '#include <skinning_vertex>', '#include <skinning_vertex>\n' + curveEdge);
      shader.vertexShader = prefix + fingerShade + cubeDistance + jointSurface + vertex.replace('#include <project_vertex>',
        poseJointSurface + '\n#include <project_vertex>\n' + evaluateShade);
      shader.fragmentShader = prefix + surface + cubeDistance + microSurface + skinField + shader.fragmentShader.replace('#include <normal_fragment_maps>', skinNormals + inspectionSurface);
    } else {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + inspectionSurface);
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>',
      '#include <aomap_fragment>\n' + studio + (skin ? occlusion : ''));
  };
  mat.needsUpdate = true;
}


// Nail plates share a material per hand. The existing colour picker edits the
// base colour attribute, independent of the surface relief and clear coat.
export function lightNailMaterial(mat: THREE.MeshPhysicalMaterial, rigPerMm: number) {
  const natural = { value: 1 };
  const pixels = new THREE.Vector2();
  mat.onBeforeRender = (renderer, _scene, camera) => pixelFootprint(pixels, renderer, camera, rigPerMm);
  mat.userData.naturalNail = natural;
  mat.userData.skinTint = { value: new THREE.Color(1, 1, 1) };
  mat.customProgramCacheKey = () => 'mano-nail-v2';
  mat.onBeforeCompile = shader => {
    shader.uniforms.rigPerMm = { value: rigPerMm };
    shader.uniforms.naturalNail = natural;
    shader.uniforms.skinTint = mat.userData.skinTint;
    shader.uniforms.pixelSize = { value: pixels };
    shader.vertexShader = 'attribute vec4 nailCoords; varying vec4 vNail;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNail = nailCoords;');
    shader.fragmentShader = 'varying vec4 vNail; uniform float naturalNail; uniform vec3 skinTint; uniform float rigPerMm;\n'
      + microSurface + shader.fragmentShader.replace('#include <normal_fragment_maps>', nailNormals + inspectionSurface)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + studio + nailReflection);
  };
}
