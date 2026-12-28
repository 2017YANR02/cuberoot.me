import type { Weather } from './space-state';

// Cloud cover, particle kind, density, wind speed.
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
