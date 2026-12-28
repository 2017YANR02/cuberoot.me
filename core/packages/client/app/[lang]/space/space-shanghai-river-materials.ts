import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';

/**
 * Shared surface palette for the Huangpu riverfront. This module is deliberately
 * isolated from the city material registry so a sector can opt in without
 * changing existing Bund or Lujiazui shaders.
 */
export const RIVERFRONT_MATERIAL_ROLES = [
  'limestone', 'granite', 'sandstone', 'steel', 'bronze',
  'curtainWall', 'darkGlass', 'warmGlass', 'paving', 'timber',
  'water', 'waterFoam', 'vegetation',
] as const;
export type RiverfrontMaterialRole = typeof RIVERFRONT_MATERIAL_ROLES[number];

export type RiverfrontMaterialHints = {
  role: RiverfrontMaterialRole;
  reflectivity: number;
  roughness: number;
  metalness: number;
  nightGlow: number;
  /** Optional water-only hint consumed by a sector's reflection pass. */
  water?: { distortion: number; fresnel: number; tint: number };
};

export type RiverfrontPalette = Record<RiverfrontMaterialRole, THREE.Material> & {
  hints: Record<RiverfrontMaterialRole, RiverfrontMaterialHints>;
};

type Preset = Omit<RiverfrontMaterialHints, 'role'> & { color: number; illumination: number };

const PRESETS: Record<RiverfrontMaterialRole, Preset> = {
  limestone: { color: 0xc9c0af, metalness: .03, roughness: .79, reflectivity: .22, nightGlow: .035, illumination: .014 },
  granite: { color: 0x777977, metalness: .04, roughness: .66, reflectivity: .28, nightGlow: .024, illumination: .01 },
  sandstone: { color: 0xb19a7b, metalness: .02, roughness: .84, reflectivity: .18, nightGlow: .028, illumination: .018 },
  steel: { color: 0x4a5359, metalness: .78, roughness: .31, reflectivity: .76, nightGlow: .04, illumination: .012 },
  bronze: { color: 0x76513b, metalness: .68, roughness: .37, reflectivity: .63, nightGlow: .13, illumination: .058 },
  curtainWall: { color: 0x607b8d, metalness: .33, roughness: .23, reflectivity: .72, nightGlow: .08, illumination: .012 },
  darkGlass: { color: 0x1c3445, metalness: .21, roughness: .18, reflectivity: .79, nightGlow: .12, illumination: .026 },
  warmGlass: { color: 0x755b47, metalness: .16, roughness: .24, reflectivity: .66, nightGlow: .66, illumination: .36 },
  paving: { color: 0x7d7c78, metalness: .015, roughness: .9, reflectivity: .14, nightGlow: .02, illumination: .008 },
  timber: { color: 0x8b6548, metalness: .02, roughness: .72, reflectivity: .21, nightGlow: .035, illumination: .012 },
  water: { color: 0x3b6576, metalness: .03, roughness: .14, reflectivity: .92, nightGlow: .075, illumination: .018 },
  waterFoam: { color: 0xa2c1c7, metalness: .01, roughness: .28, reflectivity: .48, nightGlow: .04, illumination: .008 },
  vegetation: { color: 0x456d4a, metalness: .005, roughness: .96, reflectivity: .08, nightGlow: .018, illumination: .006 },
};

const WATER_HINTS: Partial<Record<RiverfrontMaterialRole, RiverfrontMaterialHints['water']>> = {
  water: { distortion: .026, fresnel: .82, tint: .68 },
  waterFoam: { distortion: .011, fresnel: .46, tint: .38 },
};

/**
 * Create a sector-local palette. Materials carry hints in userData for the
 * sector's optional reflection or night pass, while keeping draw-call sharing
 * under the caller's control.
 */
export function riverfrontMaterials(material: MaterialFactory): RiverfrontPalette {
  const result = {} as RiverfrontPalette;
  const hints = {} as Record<RiverfrontMaterialRole, RiverfrontMaterialHints>;
  for (const role of RIVERFRONT_MATERIAL_ROLES) {
    const preset = PRESETS[role];
    const m = material(preset.color, preset.metalness, preset.roughness, preset.illumination);
    m.name = `riverfront-${role}`;
    const hint: RiverfrontMaterialHints = {
      role,
      reflectivity: preset.reflectivity,
      roughness: preset.roughness,
      metalness: preset.metalness,
      nightGlow: preset.nightGlow,
      ...(WATER_HINTS[role] ? { water: WATER_HINTS[role] } : {}),
    };
    m.userData.riverfront = hint;
    result[role] = m;
    hints[role] = hint;
  }
  result.hints = hints;
  return result;
}

export function riverfrontMaterialHint(material: THREE.Material): RiverfrontMaterialHints | undefined {
  const hint = material.userData.riverfront;
  if (!hint || typeof hint !== 'object' || typeof hint.role !== 'string') return undefined;
  return hint as RiverfrontMaterialHints;
}

export function isRiverfrontWater(material: THREE.Material): boolean {
  const role = riverfrontMaterialHint(material)?.role;
  return role === 'water' || role === 'waterFoam';
}
