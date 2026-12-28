import * as THREE from 'three'

/** Film and review presets. This module stays independent of the WEATHER table. */
export const RIVER_WEATHER_PRESETS = Object.freeze({
  sunny: Object.freeze({
    label: '晴天', time: '10:45', rain: 0, air: .05, gust: .12, wet: 0,
    blue: 0, fog: 0, night: 0, riverSlope: .42, distortionScale: 1.9,
    riverColor: 0x4d5746, exposure: 1,
  }),
  overcast: Object.freeze({
    label: '阴天', time: '14:30', rain: 0, air: .12, gust: .22, wet: .16,
    blue: .08, fog: .12, night: 0, riverSlope: .48, distortionScale: 2.25,
    riverColor: 0x4a514b, exposure: .93,
  }),
  rainNight: Object.freeze({
    label: '雨夜', time: '20:17', rain: .87, air: .03, gust: .55, wet: .86,
    blue: .92, fog: .18, night: 1, riverSlope: .67, distortionScale: 3.8,
    riverColor: 0x364740, exposure: .78,
  }),
  fog: Object.freeze({
    label: '雾天', time: '07:10', rain: 0, air: .22, gust: .10, wet: .28,
    blue: .2, fog: .74, night: .15, riverSlope: .45, distortionScale: 2.1,
    riverColor: 0x5b6662, exposure: .86,
  }),
})

export type RiverWeatherPresetName = keyof typeof RIVER_WEATHER_PRESETS
export type RiverWeatherState = {
  name: RiverWeatherPresetName
  label: string
  time: string
  rain: number
  air: number
  gust: number
  wet: number
  blue: number
  fog: number
  night: number
  riverSlope: number
  distortionScale: number
  riverColor: number
  exposure: number
}
export type RiverWeatherFrame = Partial<Pick<RiverWeatherState,
  'rain' | 'air' | 'gust' | 'wet' | 'blue' | 'fog' | 'night' | 'riverSlope' | 'distortionScale' | 'riverColor' | 'exposure'>> & {
  time?: number
  actor?: readonly [number, number] | null
  card?: readonly [number, number] | null
  firstDrop?: unknown
}
export type RiverWeatherCallback = (frame: {
  time: number
  rain: number
  air: number
  gust: number
  wet: number
  blue: number
  actor?: readonly [number, number] | null
  card?: readonly [number, number] | null
  firstDrop?: unknown
}) => void

const REVISION = 'river-weather-v1'
const MATERIAL_PATCHES = new WeakMap<THREE.Material, RiverMaterialPatch>()
const clamp = (value: number | undefined, min = 0, max = 1) => THREE.MathUtils.clamp(Number.isFinite(value) ? value! : 0, min, max)

export function riverWeatherPreset(name: RiverWeatherPresetName = 'sunny', overrides: Partial<RiverWeatherState> = {}): RiverWeatherState {
  const base = RIVER_WEATHER_PRESETS[name]
  return { ...base, ...overrides, name } as RiverWeatherState
}

export function isRiverWeatherPreset(value: unknown): value is RiverWeatherPresetName {
  return typeof value === 'string' && Object.hasOwn(RIVER_WEATHER_PRESETS, value)
}

type RiverUniform = { value: number }
type RiverUniforms = {
  uRiverWet: RiverUniform
  uRiverRain: RiverUniform
  uRiverFog: RiverUniform
  uRiverBlue: RiverUniform
  uRiverNight: RiverUniform
}
type RiverShader = Parameters<THREE.Material['onBeforeCompile']>[0]
type RiverRenderer = Parameters<THREE.Material['onBeforeCompile']>[1]
type RiverMaterialPatch = {
  material: THREE.Material
  uniforms: RiverUniforms
  originalCompile: THREE.Material['onBeforeCompile']
  originalKey: string
  installedCompile: (shader: RiverShader, renderer: RiverRenderer) => void
}

function updateUniforms(uniforms: RiverUniforms, state: Partial<RiverWeatherState>) {
  uniforms.uRiverWet.value = clamp(state.wet)
  uniforms.uRiverRain.value = clamp(state.rain)
  uniforms.uRiverFog.value = clamp(state.fog)
  uniforms.uRiverBlue.value = clamp(state.blue)
  uniforms.uRiverNight.value = clamp(state.night)
}

function patchMaterial(material: THREE.Material): RiverMaterialPatch {
  const existing = MATERIAL_PATCHES.get(material)
  if (existing) return existing
  const uniforms: RiverUniforms = {
    uRiverWet: { value: 0 },
    uRiverRain: { value: 0 },
    uRiverFog: { value: 0 },
    uRiverBlue: { value: 0 },
    uRiverNight: { value: 0 },
  }
  const originalCompile = material.onBeforeCompile
  const originalKey = material.customProgramCacheKey()
  const installedCompile = (shader: RiverShader, renderer: RiverRenderer) => {
    originalCompile.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = `
      uniform float uRiverWet, uRiverRain, uRiverFog, uRiverBlue, uRiverNight;
      ${shader.fragmentShader}
    `
    if (shader.fragmentShader.includes('#include <color_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float riverWet = clamp(uRiverWet + uRiverRain * .22, 0., 1.);
        vec3 riverWetTint = mix(vec3(1.), vec3(.78, .84, .90), riverWet * .25);
        diffuseColor.rgb *= riverWetTint;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(.64, .71, .78), .72), uRiverFog * .24);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.84, .88, .96), uRiverBlue * .08);
      `)
    }
    if (shader.fragmentShader.includes('#include <roughnessmap_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        float riverGloss = clamp(uRiverWet + uRiverRain * .18, 0., 1.);
        roughnessFactor = mix(roughnessFactor, max(.12, roughnessFactor * .68), riverGloss);
        roughnessFactor = mix(roughnessFactor, min(.96, roughnessFactor + .16), uRiverFog * .4);
      `)
    }
  }
  material.onBeforeCompile = installedCompile
  material.customProgramCacheKey = () => `${originalKey}-${REVISION}`
  material.userData.riverWeatherRevision = REVISION
  material.needsUpdate = true
  const patch = { material, uniforms, originalCompile, originalKey, installedCompile }
  MATERIAL_PATCHES.set(material, patch)
  return patch
}

export class RiverWeatherMaterials {
  readonly links: readonly RiverMaterialPatch[]
  constructor(materials: readonly THREE.Material[] | THREE.Material = []) {
    const list = (Array.isArray(materials) ? [...materials] : [materials]) as THREE.Material[]
    this.links = list.filter((material, i) => material?.isMaterial && list.indexOf(material) === i).map(patchMaterial)
  }

  update(state: Partial<RiverWeatherState>) {
    for (const link of this.links) updateUniforms(link.uniforms, state)
  }

  dispose() {
    for (const link of this.links) {
      if (link.material.onBeforeCompile !== link.installedCompile) continue
      link.material.onBeforeCompile = link.originalCompile
      link.material.customProgramCacheKey = () => link.originalKey
      delete link.material.userData.riverWeatherRevision
      link.material.needsUpdate = true
      MATERIAL_PATCHES.delete(link.material)
    }
  }
}

export type RiverWaterTarget = THREE.Material | {
  update: (state: { time?: number; night?: number; rain?: number; wind?: number }) => void
  material?: THREE.Material
}

function updateWater(target: RiverWaterTarget | undefined, state: RiverWeatherState, time: number) {
  if (!target) return
  if ('update' in target && typeof target.update === 'function') {
    target.update({ time, night: state.night, rain: state.rain, wind: state.gust })
    if (!target.material) return
    target = target.material
  }
  if (!('uniforms' in target)) return
  const uniforms = (target as THREE.ShaderMaterial).uniforms as Record<string, { value: unknown }>
  const write = (name: string, value: number) => {
    const uniform = uniforms[name]
    if (!uniform) return
    const target = uniform.value as { isColor?: boolean; setHex?: (hex: number) => void } | number
    if (typeof target === 'object' && target?.isColor && target.setHex) target.setHex(value)
    else uniform.value = value
  }
  write('riverSlope', state.riverSlope)
  write('distortionScale', state.distortionScale)
  write('waterColor', state.riverColor)
  write('riverColor', state.riverColor)
}

export type RiverWeatherControllerOptions = {
  weather: RiverWeatherCallback
  materials?: readonly THREE.Material[] | THREE.Material[]
  water?: RiverWaterTarget
  onFog?: (density: number) => void
  onExposure?: (exposure: number) => void
}

export function makeRiverWeatherController(options: RiverWeatherControllerOptions) {
  const materials = new RiverWeatherMaterials(options.materials ?? [])
  let state = riverWeatherPreset()
  let lastTime = 0
  const apply = () => {
    materials.update(state)
    updateWater(options.water, state, lastTime)
    options.onFog?.(state.fog)
    options.onExposure?.(state.exposure)
  }
  const set = (name: RiverWeatherPresetName, overrides: Partial<RiverWeatherState> = {}) => {
    state = riverWeatherPreset(name, overrides)
    apply()
    return state
  }
  const update = (frame: RiverWeatherFrame = {}) => {
    const { time = 0, actor, card, firstDrop, ...overrides } = frame
    lastTime = Number.isFinite(time) ? time : lastTime
    state = { ...state, ...overrides }
    options.weather({
      time: lastTime,
      rain: clamp(state.rain),
      air: clamp(state.air + state.fog * .12),
      gust: clamp(state.gust),
      wet: clamp(state.wet),
      blue: clamp(state.blue),
      actor,
      card,
      firstDrop,
    })
    apply()
    return state
  }
  return {
    presets: Object.keys(RIVER_WEATHER_PRESETS) as RiverWeatherPresetName[],
    get state() { return state },
    set,
    update,
    dispose: () => materials.dispose(),
    materials,
  }
}
