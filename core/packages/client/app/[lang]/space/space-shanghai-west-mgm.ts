import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio, type Studio } from './space-bund-regent-interiors-kit';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { westMgmFrame, type MgmFrame } from './space-shanghai-west-mgm-frame';
import { guestShell } from './space-shanghai-west-mgm-envelope';
import { guestFurniture } from './space-shanghai-west-mgm-guest';
import { bathroom } from './space-shanghai-west-mgm-bath';
import { service } from './space-shanghai-west-mgm-service';
import { skyLobby } from './space-shanghai-west-mgm-lobby';
import { arrival } from './space-shanghai-west-mgm-arrival';

type Interior = Parameters<typeof westMgmFrame>[0];
type Bounce = [number, number, number, number];

// Distinct layers allow the city to page in just the occupied storey.
// The reflective wall, light baking and materials all use the same local
// metre coordinates as the other Shanghai suites. No scene light is added.
function layer(lots: Lot, material: MaterialFactory, title: string, part: Interior,
  origin: Point, floor: number, build: (k: Studio, f: MgmFrame, site: ReturnType<typeof block>) => void, fill: Bounce[]) {
  const f = westMgmFrame(part);
  const [u, v] = origin;
  const site = block('MGM West Bund ' + title, [f.origin[0] - u, f.origin[1] - v], lots, material);
  site.g.group.position.y = f.y - floor;
  const k = studio(site), { m } = k;
  m.maple = regentFinish(site.finish('Pale elm', 0xd3af89, .021, .46, .36), 'walnut');
  m.walnut = regentFinish(site.finish('Smoked chestnut', 0x6f4533, .018, .357, .3), 'walnut');
  m.oak = regentFinish(site.finish('Sepia parquet', 0x896b57, .01, .415, .335), 'oak');
  m.ochre = regentFinish(site.finish('Tangerine', 0xe67837, .01, .58, .323), 'velvet');
  m.aqua = regentFinish(site.finish('Peacock glaze', 0x246d7f, .103, .269, .324), 'solid');
  m.grey = regentFinish(site.finish('Sand flax', 0xbda892, 0, .887, .341), 'linen');
  m.pearl = regentFinish(site.finish('Stone carpet', 0xb9aa97, 0, .93, .319), 'rings');
  m.tea = regentFinish(site.finish('Bath water', 0x9cbdc2, .176, .181, .314), 'solid');
  m.ink = m.piano;
  m.smoke = m.bronze;
  k.place(u, floor, v, f.angle, () => build(k, f, site));
  const c = Math.cos(f.angle), s = Math.sin(f.angle);
  for (const [x, y, z, power] of fill) {
    k.sources.push({ x: u + c * x - s * z, y: floor + y, z: v + s * x + c * z, power });
  }
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}

// 70 m² Deluxe River View King. Furnishings and amenities follow
// https://www.mgmhospitality.com/cn/mgmshanghai/guestrooms/36864
export function westMgm(lots: Lot, material: MaterialFactory, _font: Font) {
  return layer(lots, material, 'river king', 'guest', [-3.71, 5.12], 39.15, (k, f) => {
    guestShell(k, f);
    guestFurniture(k, f);
    bathroom(k, f);
    service(k);
  }, [
    [1.84, 2.144, .779, .226], [4.07, 2.13, .632, .279],
    [3.86, 2.381, 1.818, .204], [1.184, 1.794, 5.397, .194],
    [4.531, 2.378, 4.366, .313], [5.157, 1.331, 2.78, .192],
    [5.157, 1.334, 5.67, .192], [2.761, 2.267, 4.371, .197],
    [.865, 2.433, 3.407, .24], [.871, 1.148, 7.254, .153],
    [4.499, 2.077, 6.914, .318], [5.071, 1.82, 8.207, .181],
    [5.061, 1.813, 9.927, .199], [4.662, 2.137, 11.095, .189],
    [3.36, 2.013, 11.143, .171], [.972, 1.875, 9.697, .199],
    [2.056, 2.171, 10.245, .149], [2.083, 2.192, 13.115, .174],
  ]);
}

export function westMgmLobby(lots: Lot, material: MaterialFactory, _font: Font) {
  return layer(lots, material, 'sky lobby', 'sky', [-6.571, -9.94], 42.7, skyLobby, [
    [2.669, 2.463, .766, .317], [5.49, 2.423, 1.174, .359],
    [7.479, 2.576, 1.169, .336], [10.068, 2.047, 1.179, .279],
    [13.463, 2.177, .993, .343], [15.012, 2.349, 1.384, .351],
    [17.069, 2.621, 1.007, .318], [15.211, 2.017, 3.275, .181],
    [5.508, 2.262, 3.218, .176], [7.653, 1.841, 7.535, .154],
    [10.128, 1.953, 7.549, .13], [12.489, 1.814, 7.491, .158],
    [1.438, 2.221, 6.795, .286], [18.916, 2.141, 6.78, .282],
  ]);
}

export function westMgmArrival(lots: Lot, material: MaterialFactory, _font: Font) {
  return layer(lots, material, 'arrival', 'arrival', [0, 1], .18, (k, f, site) => {
    const facade = site.finish('North spandrel', 0x286290, .36, .212, .014);
    facade.userData.spaceShaderKey = 'xuhui-glazing-v1';
    const mullion = site.finish('Centre muntin', 0x294e69, .367, .241, .044);
    arrival(k, f, facade, mullion);
  }, [
    [-2.486, 2.046, .535, .273], [2.392, 2.041, .527, .282],
    [-1.413, 2.413, 4.881, .231], [1.519, 2.569, 5.011, .235],
    [-5.855, 2.133, 2.631, .241], [5.887, 2.144, 2.661, .259],
    [-5.062, 2.326, 6.526, .266], [5.106, 2.419, 6.712, .272],
    [-2.009, 3.49, 7.39, .319], [2.014, 3.583, 7.42, .323],
  ]);
}
