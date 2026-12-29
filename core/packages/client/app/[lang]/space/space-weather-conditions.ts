import type { Weather } from './space-state';
import { MathUtils } from 'three';

// Cloud cover, particle kind, density, wind speed and optical fog density.
export const presets = {
  sunny: [0, 0, 0, 0, 0], cloudy: [0.42, 0, 0, 0.7, 0], overcast: [0.9, 0, 0, 1, 0.003],
  windy: [0.45, 4, 0.3, 10, 0.002], drizzle: [0.65, 1, 0.22, 0.8, 0.004], rain: [0.8, 1, 0.6, 2, 0.005],
  downpour: [1, 1, 1, 4, 0.009], lightning: [0.92, 0, 0, 3, 0.004], thunderstorm: [1, 1, 0.85, 6, 0.008],
  fog: [0.85, 0, 0, 0, 0.032], snow: [0.62, 2, 0.65, 1, 0.007], blizzard: [1, 2, 1, 12, 0.022],
  sleet: [0.85, 2, 0.7, 4, 0.008], hail: [0.95, 3, 0.65, 5, 0.007], sandstorm: [1, 4, 1, 14, 0.02],
  typhoon: [1, 1, 1, 22, 0.015], tornado: [1, 4, 0.5, 10, 0.007], mudslide: [1, 1, 0.8, 6, 0.008],
  rainbow: [0.25, 0, 0, 0, 0.001],
} satisfies Record<Weather, number[]>;

// Use the same liquid impact rate for the water surface and the sound mix.
export function rainIntensity(kind: Weather) {
  const [, particle, density] = presets[kind];
  return particle === 1 || particle === 3 ? density : kind === 'sleet' ? density * .5 : 0;
}

// Sun height comes from the same solar direction for the scene and river.
export function directSun(elevation: number) {
  return MathUtils.smoothstep(elevation, 0, .18);
}

export type WeatherProfile = {
  cloud: number;
  particle: number;
  density: number;
  wind: number;
  fog: number;
  rain: number;
  engineRain: number;
  wet: boolean;
  wetness: number;
  sunlight: number;
  snow: number;
  storm: boolean;
  hail: boolean;
};

// Keep this as the single interpretation of the compact preset tuple. The
// renderer, river materials and travel audio all use the same values.
export function weatherProfile(kind: Weather): WeatherProfile {
  const [cloud, particle, density, wind, fog] = presets[kind];
  const rain = rainIntensity(kind);
  // A drying surface under a rainbow has no new impacts. Drizzle and
  // downpours should not leave identical films of water on the promenade.
  const wetness = rain > 0 ? .28 + .72 * Math.sqrt(rain) : kind === 'rainbow' ? .28 : 0;
  return {
    cloud, particle, density, wind, fog, rain,
    engineRain: particle === 3 ? 0 : rain,
    wet: wetness > 0, wetness, sunlight: Math.max(.04, 1 - cloud * .96),
    snow: kind === 'snow' || kind === 'blizzard' ? .88 : kind === 'sleet' ? .3 : 0,
    storm: kind === 'lightning' || kind === 'thunderstorm' || kind === 'typhoon',
    hail: particle === 3,
  };
}

// Keep the wet pattern fixed in metres across tiles, batches and instances.
export const weatherPositionGLSL = /* glsl */ `
  vec4 weatherPosition=vec4(transformed,1.);
  #ifdef USE_BATCHING
    weatherPosition=batchingMatrix*weatherPosition;
  #endif
  #ifdef USE_INSTANCING
    weatherPosition=instanceMatrix*weatherPosition;
  #endif
  weatherPosition=modelMatrix*weatherPosition;
`;

export const puddleGLSL = /* glsl */ `
#ifndef SPACE_PUDDLE
#define SPACE_PUDDLE
float wetPatch(vec2 p) {
  vec4 cell=floor(p).xyxy+vec4(0.,0.,1.,1.);
  vec4 h=fract(sin(cell.xzxz*127.1+cell.yyww*311.7)*43758.5453);
  vec2 w=fract(p);
  w=w*w*(3.-2.*w);
  return mix(mix(h.x,h.y,w.x),mix(h.z,h.w,w.x),w.y);
}
float weatherPuddle(vec2 xz, float exposure) {
  vec2 p=mat2(.8,.6,-.6,.8)*xz*.115;
  vec2 pixel=fwidth(p);
  float span=max(pixel.x,pixel.y);
  // Take derivatives across the full quad before skipping walls and shelters.
  // Fade each scale to its mean before it becomes smaller than a pixel.
  if (exposure<=0. || span>=.9) return .5;
  float pool=mix(wetPatch(p),.5,smoothstep(.32,.9,span));
  float detail=span<.2 ? mix(wetPatch(p*4.5),.5,smoothstep(.07,.2,span)) : .5;
  return .72*pool+.28*detail;
}
float weatherPuddle(vec2 xz) { return weatherPuddle(xz,1.); }
#endif
`;
