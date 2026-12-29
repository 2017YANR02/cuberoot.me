// Inverse of core/scripts/build-shanghai-space.mjs, in metres.
// X points east and Z points south. Markers and the offline map share it.
export const shanghaiOrigin = [121.4991, 31.2534] as const;
const northScale = 6378137 * Math.PI / 180;
const eastScale = northScale * Math.cos(shanghaiOrigin[1] * Math.PI / 180);

export function geographic(x: number, z: number): [number, number] {
  return [shanghaiOrigin[0] + x / eastScale, shanghaiOrigin[1] - z / northScale];
}
