import * as THREE from 'three';
import { puddleGLSL, weatherPositionGLSL } from './space-weather-conditions';

/**
 * Film-oriented weather values for the Huangpu riverfront.
 *
 * This module is deliberately opt-in. It does not register a scene, mutate a
 * renderer, or add lights. A caller can use the state for the sky, fog and
 * exposure that it already owns, then pass the same state to
 * `FilmWeatherMaterials` for surface response.
 */
type FilmWeatherPresetValues = {
  label: string;
  time: string;
  rain: number;
  wet: number;
  air: number;
  gust: number;
  cloud: number;
  fog: number;
  night: number;
  dusk: number;
  blue: number;
  exposure: number;
  sunIntensity: number;
  skyColor: number;
  horizonColor: number;
  groundColor: number;
  sunColor: number;
  ambientColor: number;
  rainColor: number;
};

export const FILM_WEATHER_PRESETS: Readonly<Record<'sunny' | 'dusk' | 'rain', FilmWeatherPresetValues>> = Object.freeze({
  sunny: Object.freeze({
    label: '晴天', time: '11:00', rain: 0, wet: 0, air: .05, gust: .12,
    cloud: .08, fog: .018, night: 0, dusk: 0, blue: 0,
    exposure: 1.05, sunIntensity: 2.3,
    skyColor: 0x8fb9d5, horizonColor: 0xd9e5df, groundColor: 0x758174,
    sunColor: 0xfff1d2, ambientColor: 0xa8c7e8, rainColor: 0x9aa9b8,
  }),
  dusk: Object.freeze({
    label: '黄昏', time: '18:00', rain: 0, wet: .12, air: .08, gust: .16,
    cloud: .24, fog: .045, night: .34, dusk: 1, blue: .06,
    exposure: .95, sunIntensity: .74,
    skyColor: 0x4b5e89, horizonColor: 0xd98d69, groundColor: 0x4b454e,
    sunColor: 0xffb273, ambientColor: 0x6f7ea8, rainColor: 0x8899aa,
  }),
  rain: Object.freeze({
    label: '雨天', time: '20:17', rain: .82, wet: .9, air: .16, gust: .55,
    cloud: .95, fog: .13, night: .93, dusk: .08, blue: .78,
    exposure: .78, sunIntensity: .14,
    skyColor: 0x1a2a38, horizonColor: 0x52616c, groundColor: 0x2e3837,
    sunColor: 0x8e9ca8, ambientColor: 0x506277, rainColor: 0x93a5b5,
  }),
});

export type FilmWeatherPresetName = keyof typeof FILM_WEATHER_PRESETS;
type FilmWeatherPreset = FilmWeatherPresetValues;

export type FilmDaylight = {
  direction: THREE.Vector3;
  elevation: number;
  azimuth: number;
  day: number;
};

export type FilmWeatherState = FilmWeatherPreset & {
  name: FilmWeatherPresetName;
  sunDirection: readonly [number, number, number];
  sunElevation: number;
  sunAzimuth: number;
  day: number;
};

export type FilmWeatherEnvironment = {
  skyColor: THREE.Color;
  horizonColor: THREE.Color;
  groundColor: THREE.Color;
  sunColor: THREE.Color;
  ambientColor: THREE.Color;
  sunDirection: THREE.Vector3;
  sunIntensity: number;
  fogDensity: number;
  exposure: number;
};

type FilmWeatherOverrides = Partial<Omit<FilmWeatherState, 'name' | 'label' | 'sunDirection' | 'sunElevation' | 'sunAzimuth' | 'day'>>;

const LATITUDE = THREE.MathUtils.degToRad(31.2534);
const clamp = (value: number | undefined, min = 0, max = 1) =>
  THREE.MathUtils.clamp(Number.isFinite(value) ? value! : 0, min, max);

/** Compute the equinox solar direction used by the film presets. */
export function filmDaylight(timeOfDay: string, latitude = LATITUDE): FilmDaylight {
  const match = /^(?:([01]\d|2[0-3]):([0-5]\d))$/.exec(timeOfDay);
  if (!match) throw new Error(`Invalid timeOfDay: ${timeOfDay}`);
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const angle = ((hours * 60 + minutes) / 720 - 1) * Math.PI;
  // Keep the default in radians while accepting a conventional degree value
  // from callers that do not share Three.js' angle convention.
  const latitudeRadians = Math.abs(latitude) > Math.PI ? THREE.MathUtils.degToRad(latitude) : latitude;
  const direction = new THREE.Vector3(
    -Math.sin(angle),
    Math.cos(latitudeRadians) * Math.cos(angle),
    Math.sin(latitudeRadians) * Math.cos(angle),
  ).normalize();
  const elevation = Math.asin(direction.y);
  return {
    direction,
    elevation,
    azimuth: Math.atan2(direction.z, direction.x),
    day: THREE.MathUtils.smoothstep(elevation, -.12, .12),
  };
}

export function isFilmWeatherPreset(value: unknown): value is FilmWeatherPresetName {
  return typeof value === 'string' && Object.hasOwn(FILM_WEATHER_PRESETS, value);
}

/** Resolve a preset and attach the corresponding solar direction. */
export function filmWeatherPreset(
  name: FilmWeatherPresetName = 'sunny',
  overrides: FilmWeatherOverrides = {},
): FilmWeatherState {
  const base = FILM_WEATHER_PRESETS[name];
  const values = { ...base, ...overrides };
  const daylight = filmDaylight(values.time);
  return {
    ...values,
    name,
    sunDirection: [daylight.direction.x, daylight.direction.y, daylight.direction.z],
    sunElevation: daylight.elevation,
    sunAzimuth: daylight.azimuth,
    day: daylight.day,
  };
}

/** Convert serialisable preset values into renderer-owned environment objects. */
export function filmWeatherEnvironment(state: FilmWeatherState): FilmWeatherEnvironment {
  return {
    skyColor: new THREE.Color(state.skyColor),
    horizonColor: new THREE.Color(state.horizonColor),
    groundColor: new THREE.Color(state.groundColor),
    sunColor: new THREE.Color(state.sunColor),
    ambientColor: new THREE.Color(state.ambientColor),
    sunDirection: new THREE.Vector3(...state.sunDirection),
    sunIntensity: state.sunIntensity,
    fogDensity: state.fog,
    exposure: state.exposure,
  };
}

type Uniform<T> = { value: T };
type FilmUniforms = {
  uFilmWet: Uniform<number>;
  uFilmRain: Uniform<number>;
  uFilmFog: Uniform<number>;
  uFilmNight: Uniform<number>;
  uFilmDusk: Uniform<number>;
  uFilmBlue: Uniform<number>;
  uFilmSun: Uniform<number>;
  uFilmSunColor: Uniform<THREE.Color>;
  uFilmRainColor: Uniform<THREE.Color>;
};
type FilmShader = Parameters<THREE.Material['onBeforeCompile']>[0];
type FilmRenderer = Parameters<THREE.Material['onBeforeCompile']>[1];
type FilmMaterialPatch = {
  material: THREE.Material;
  uniforms: FilmUniforms;
  originalCompile: THREE.Material['onBeforeCompile'];
  originalKey: string;
  installedCompile: (shader: FilmShader, renderer: FilmRenderer) => void;
};

const MATERIAL_PATCHES = new WeakMap<THREE.Material, FilmMaterialPatch>();
const REVISION = 'space-film-weather-v2';

function makeUniforms(): FilmUniforms {
  return {
    uFilmWet: { value: 0 },
    uFilmRain: { value: 0 },
    uFilmFog: { value: 0 },
    uFilmNight: { value: 0 },
    uFilmDusk: { value: 0 },
    uFilmBlue: { value: 0 },
    uFilmSun: { value: 1 },
    uFilmSunColor: { value: new THREE.Color(0xffffff) },
    uFilmRainColor: { value: new THREE.Color(0x9aa9b8) },
  };
}

function updateUniforms(uniforms: FilmUniforms, state: Partial<FilmWeatherState>) {
  if (state.wet !== undefined) uniforms.uFilmWet.value = clamp(state.wet);
  if (state.rain !== undefined) uniforms.uFilmRain.value = clamp(state.rain);
  if (state.fog !== undefined) uniforms.uFilmFog.value = clamp(state.fog, 0, 2);
  if (state.night !== undefined) uniforms.uFilmNight.value = clamp(state.night);
  if (state.dusk !== undefined) uniforms.uFilmDusk.value = clamp(state.dusk);
  if (state.blue !== undefined) uniforms.uFilmBlue.value = clamp(state.blue);
  if (state.sunIntensity !== undefined) uniforms.uFilmSun.value = clamp(state.sunIntensity, 0, 4) / 2.3;
  if (state.sunColor !== undefined) uniforms.uFilmSunColor.value.setHex(state.sunColor);
  if (state.rainColor !== undefined) uniforms.uFilmRainColor.value.setHex(state.rainColor);
}

function patchMaterial(material: THREE.Material): FilmMaterialPatch {
  const existing = MATERIAL_PATCHES.get(material);
  if (existing) return existing;

  const uniforms = makeUniforms();
  const originalCompile = material.onBeforeCompile;
  const originalKey = material.customProgramCacheKey();
  const installedCompile = (shader: FilmShader, renderer: FilmRenderer) => {
    originalCompile.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);

    const hasProjectVertex = shader.vertexShader.includes('#include <project_vertex>')
      && shader.fragmentShader.includes('#include <roughnessmap_fragment>');
    if (hasProjectVertex) {
      shader.vertexShader = `varying vec2 vFilmGround;\n${shader.vertexShader}`;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          ${weatherPositionGLSL}
          vFilmGround=weatherPosition.xz;
        }`,
      );
    }

    shader.fragmentShader = `
      uniform float uFilmWet, uFilmRain, uFilmFog, uFilmNight, uFilmDusk, uFilmBlue, uFilmSun;
      uniform vec3 uFilmSunColor, uFilmRainColor;
      ${hasProjectVertex ? puddleGLSL + 'varying vec2 vFilmGround;' : ''}
      ${shader.fragmentShader}
    `;
    if (shader.fragmentShader.includes('#include <color_fragment>')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float filmRain = clamp(uFilmRain + uFilmFog * .12, 0., 1.);
        vec3 filmWarmTint = mix(vec3(1.), uFilmSunColor, uFilmDusk * .18);
        vec3 filmCoolTint = mix(vec3(1.), uFilmRainColor, filmRain * .18 + uFilmBlue * .08);
        diffuseColor.rgb *= mix(filmWarmTint, filmCoolTint, filmRain);
        diffuseColor.rgb *= mix(1., .78, uFilmNight * .24);
      `);
    }
    if (shader.fragmentShader.includes('#include <roughnessmap_fragment>')) {
      const puddle = hasProjectVertex ? 'weatherPuddle(vFilmGround)' : '.5';
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        float filmWet = clamp(uFilmWet + uFilmRain * .18, 0., 1.);
        if (filmWet>0.) {
          float filmGloss = mix(.68, .38, ${puddle});
          float filmRoughness = min(roughnessFactor, max(.22, roughnessFactor*filmGloss));
          roughnessFactor = mix(roughnessFactor, filmRoughness, filmWet);
        }
        roughnessFactor = mix(roughnessFactor, min(.96, roughnessFactor + .12), uFilmFog * .28);
      `);
    }
  };

  material.onBeforeCompile = installedCompile;
  material.customProgramCacheKey = () => `${originalKey}-${REVISION}`;
  material.userData.filmWeatherRevision = REVISION;
  material.needsUpdate = true;
  const patch = { material, uniforms, originalCompile, originalKey, installedCompile };
  MATERIAL_PATCHES.set(material, patch);
  return patch;
}

/** Apply rain, dusk and wet-surface responses to a caller-owned material set. */
export class FilmWeatherMaterials {
  readonly links: readonly FilmMaterialPatch[];

  constructor(materials: readonly THREE.Material[] | THREE.Material = []) {
    const list = (Array.isArray(materials) ? [...materials] : [materials]) as THREE.Material[];
    this.links = list
      .filter((material, index) => material?.isMaterial && list.indexOf(material) === index)
      .map(patchMaterial);
  }

  update(state: Partial<FilmWeatherState>) {
    for (const link of this.links) updateUniforms(link.uniforms, state);
  }

  dispose() {
    for (const link of this.links) {
      if (link.material.onBeforeCompile !== link.installedCompile) continue;
      link.material.onBeforeCompile = link.originalCompile;
      link.material.customProgramCacheKey = () => link.originalKey;
      delete link.material.userData.filmWeatherRevision;
      link.material.needsUpdate = true;
      MATERIAL_PATCHES.delete(link.material);
    }
  }
}

export type FilmWeatherControllerOptions = {
  materials?: readonly THREE.Material[] | THREE.Material[];
  onEnvironment?: (state: FilmWeatherState) => void;
};

/** Keep an environment callback and a material set on the same preset. */
export function makeFilmWeatherController(options: FilmWeatherControllerOptions = {}) {
  const materials = new FilmWeatherMaterials(options.materials ?? []);
  let state = filmWeatherPreset();
  const apply = () => {
    materials.update(state);
    options.onEnvironment?.(state);
  };
  const set = (name: FilmWeatherPresetName, overrides: FilmWeatherOverrides = {}) => {
    state = filmWeatherPreset(name, overrides);
    apply();
    return state;
  };
  const update = (overrides: FilmWeatherOverrides = {}) => {
    state = filmWeatherPreset(state.name, { ...state, ...overrides });
    apply();
    return state;
  };
  apply();
  return {
    presets: Object.keys(FILM_WEATHER_PRESETS) as FilmWeatherPresetName[],
    get state() { return state; },
    set,
    update,
    materials,
    dispose: () => materials.dispose(),
  };
}
