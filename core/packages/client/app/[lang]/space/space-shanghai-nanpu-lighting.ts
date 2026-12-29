import * as THREE from 'three';
import type { Object3D } from 'three';

type Triple = [number, number, number];

/**
 * Estimated Nanpu Bridge lighting rig in the bridge's local coordinates.
 * The bridge generator places its group at SHANGHAI_BRIDGES.nanpu and rotates
 * it by the published plan angle, so these points remain attached to the deck.
 * Intensities are deliberately restrained for the web renderer and are meant
 * to be multiplied by the global cityNight transition.
 */
export type NanpuLamp = {
  position: Triple;
  target: Triple;
  color: Triple;
  intensity: number;
  angle: number;
  penumbra: number;
  distance: number;
};

export type NanpuLightingMode = 'normal' | 'holiday' | 'deepNight';

export const nanpuLightingRig = {
  width: 42,
  height: 150,
  centre: [0, 48, 0] as Triple,
  washTop: 150,
  // Four tower/side washes and two low underside washes satisfy the shared
  // facade light pool contract while keeping all fixtures local to Nanpu.
  lamps: [
    { position: [-25, 54, -211.5], target: [-12.6, 95, -211.5], color: [1, .91, .78], intensity: 290, angle: .56, penumbra: .84, distance: 90 },
    { position: [25, 54, -211.5], target: [12.6, 95, -211.5], color: [1, .91, .78], intensity: 290, angle: .56, penumbra: .84, distance: 90 },
    { position: [-25, 54, 211.5], target: [-12.6, 95, 211.5], color: [1, .91, .78], intensity: 290, angle: .56, penumbra: .84, distance: 90 },
    { position: [25, 54, 211.5], target: [12.6, 95, 211.5], color: [1, .91, .78], intensity: 290, angle: .56, penumbra: .84, distance: 90 },
    { position: [-13, 30, 0], target: [0, 47.5, 0], color: [1, .56, .26], intensity: 170, angle: .72, penumbra: .93, distance: 260 },
    { position: [13, 30, 0], target: [0, 47.5, 0], color: [.30, .54, 1], intensity: 150, angle: .72, penumbra: .93, distance: 260 },
  ] as NanpuLamp[],
} as const;

/**
 * Nanpu's permanent scene uses a warm white tower wash and restrained RGB
 * accents along the approaches. Holiday animation stays slow and low contrast
 * so the bridge reads as a structure instead of a saturated billboard.
 */
export const nanpuLightingModes = {
  normal: {
    sideColors: [[.91, .18, .10], [1, .50, .16], [.24, .48, 1]] as Triple[],
    sideStrength: .48,
    undersideStrength: .34,
    reflectionStrength: .22,
    cycleSeconds: 0,
  },
  holiday: {
    sideColors: [[.91, .18, .10], [1, .50, .16], [.24, .48, 1]] as Triple[],
    sideStrength: .58,
    undersideStrength: .42,
    reflectionStrength: .29,
    cycleSeconds: 18,
  },
  deepNight: {
    sideColors: [[.83, .15, .08], [.95, .42, .13], [.18, .35, .83]] as Triple[],
    sideStrength: .23,
    undersideStrength: .18,
    reflectionStrength: .13,
    cycleSeconds: 0,
  },
} as const;

export type NanpuLightingState = {
  mode: NanpuLightingMode;
  timeSeconds: number;
};

type StaticIlluminationMaterial = THREE.Material & {
  userData: {
    spaceIllumination?: unknown;
    spaceNanpuStaticScale?: number;
  };
  color?: THREE.Color;
};

// The bridge generator shares one warm `light` material across its three
// bridge groups. Nanpu also receives the six real SpotLights above, so leaving
// the baked shader emission at its full 2.2 value makes the side strips clip in
// close night views. Clone only Nanpu's meshes and attenuate the baked term in
// their shader. The original material object, metadata, and other bridges stay
// untouched.
function nanpuStaticScale(material: StaticIlluminationMaterial) {
  const illumination = Number(material.userData.spaceIllumination);
  const hex = material.color?.getHex();
  if (!Number.isFinite(illumination) || hex === undefined) return undefined;
  if (hex === 0xf6d69a && illumination >= 2) return .30; // bridge-edge light strip
  if (hex === 0xd0cec2 && Math.abs(illumination - .24) < .001) return .58; // tower wash
  if (hex === 0xdce0db && Math.abs(illumination - .18) < .001) return .54; // arch wash
  if (hex === 0x7c8883 && Math.abs(illumination - .28) < .001) return .56; // truss wash
  return undefined;
}

function attenuateStaticMaterial(material: StaticIlluminationMaterial, scale: number) {
  // Material.clone() intentionally does not copy custom shader callbacks.
  // Capture both hooks before cloning so the Shanghai cityNight uniforms stay
  // intact on the Nanpu-only copy.
  const previousCompile = material.onBeforeCompile;
  const previousKey = material.customProgramCacheKey.bind(material);
  const clone = material.clone() as StaticIlluminationMaterial;
  clone.userData.spaceNanpuStaticScale = scale;
  clone.onBeforeCompile = (shader, renderer) => {
    previousCompile(shader, renderer);
    // ShanghaiScene.material() emits this exact term for a material without a
    // vertical illumination profile. Keep the fallback guarded for materials
    // created outside the standard factory.
    const source = 'totalEmissiveRadiance+=diffuse*cityNight*cityIllumination;';
    const damped = `totalEmissiveRadiance+=diffuse*cityNight*cityIllumination*${scale};`;
    shader.fragmentShader = shader.fragmentShader.replace(source, damped);
  };
  clone.customProgramCacheKey = () => `${previousKey()}|nanpu-static-${scale}`;
  return clone;
}

/**
 * Reduce only Nanpu's baked emission before the facade light pool is enabled.
 * Calling it twice is safe because each mesh is marked after its first clone.
 */
export function attenuateNanpuStaticLighting(root: Object3D) {
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object.userData.nanpuStaticDamped) return;
    const materials = (Array.isArray(object.material) ? object.material : [object.material]) as StaticIlluminationMaterial[];
    const next = materials.map(material => {
      const scale = nanpuStaticScale(material);
      return scale === undefined || material.userData.spaceNanpuStaticScale !== undefined
        ? material
        : attenuateStaticMaterial(material, scale);
    });
    if (next.some((material, index) => material !== materials[index])) object.material = Array.isArray(object.material) ? next : next[0];
    object.userData.nanpuStaticDamped = true;
  });
  root.userData.nanpuStaticLightingScale = .30;
  return root;
}

/** Attach metadata consumed by ShanghaiFacadeLighting and the bridge renderer. */
export function attachNanpuLighting(root: Object3D, mode: NanpuLightingMode = 'normal') {
  root.userData.facadeLighting = nanpuLightingRig;
  root.userData.spaceBridgeLighting = 'nanpu-bridge-led-20261227';
  root.userData.spaceLightingRevision = 'nanpu-bridge-led-20261227';
  root.userData.nanpuLightingMode = mode;
  root.userData.nanpuLightingState = { mode, timeSeconds: 0 } satisfies NanpuLightingState;
  return attenuateNanpuStaticLighting(root);
}

export function setNanpuLightingMode(root: Object3D, mode: NanpuLightingMode) {
  if (!(mode in nanpuLightingModes)) throw new Error('Unknown Nanpu lighting mode: ' + mode);
  const state = (root.userData.nanpuLightingState ?? { timeSeconds: 0 }) as NanpuLightingState;
  root.userData.nanpuLightingMode = mode;
  root.userData.nanpuLightingState = { mode, timeSeconds: state.timeSeconds } satisfies NanpuLightingState;
  return root;
}

/**
 * Returns a slowly cycling side accent. The period follows the city's
 * holiday-mode guidance and avoids per-frame object allocation.
 */
export function nanpuAccent(state: NanpuLightingState, index: number): Triple {
  const config = nanpuLightingModes[state.mode];
  const colors = config.sideColors;
  if (!config.cycleSeconds) return colors[index % colors.length];
  const phase = (state.timeSeconds / config.cycleSeconds) * Math.PI * 2;
  const a = colors[index % colors.length];
  const b = colors[(index + 1) % colors.length];
  const t = .5 - .5 * Math.cos(phase);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
