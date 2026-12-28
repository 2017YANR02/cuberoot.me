import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, wordmark, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior } from './space-bund-regent-interiors-light';
import hotels from './space-shanghai-north-hotels.json';
import { lobby, dining } from './space-shanghai-mandarin-yong-hall';
import { courtyard } from './space-shanghai-mandarin-yong-court';

// LG, looking through Yong Yi Ting towards the sunken garden. The hotel
// anchors and axis are those of the existing west wing. The footprint and
// below-grade section are estimates, not measurements of the actual hotel.
// https://www.mandarinoriental.com/en/shanghai/pudong/dine/yong-yi-ting
export function mandarinYong(lots: Lot, material: MaterialFactory, font: Font) {
  const { anchor, parts } = hotels.mandarin;
  const wing = parts.find(p => p.id === 'hotel-lobby')!;
  const [x, z] = wing.base[91];
  const [a, b] = wing.base[84], [c, d] = wing.base[98];
  const yaw = Math.atan2(d - b, c - a);
  const site = block('Yong Yi Ting', [anchor[0] + x, anchor[1] + z], lots, material);
  // The shared interior surface model samples a 4.26 m room at local Y=.18.
  // Keep this modelling band intact and translate the whole floor to LG.
  const floor = .18;
  site.g.group.position.y = -5.62 - floor;
  const k = studio(site);
  const { m } = k;
  m.shale = regentFinish(site.finish('Rain stone', 0x393433, .11, .195, .22), 'calacatta');
  m.washed = regentFinish(site.finish('Silver travertine', 0xbab2a4, .03, .64, .33), 'calacatta');
  m.oak = regentFinish(site.finish('Smoked elm', 0x8b6848, .05, .36, .31), 'oak');
  m.maple = regentFinish(site.finish('Golden elm', 0xca9a61, .02, .38, .39), 'walnut');
  m.petal = regentFinish(site.finish('Orchid', 0x9b2968, .02, .62, .41), 'solid');
  m.leaf = regentFinish(site.finish('Garden green', 0x3e6038, .02, .62, .33), 'solid');
  m.olive = regentFinish(site.finish('Green tea', 0x8b9e52, .05, .46, .42), 'solid');
  m.glow = regentFinish(site.finish('Rice paper', 0xffeccf, 0, .64, .56), 'shade');
  m.grey = regentFinish(site.finish('Mist', 0x736e60, .03, .86, .26), 'linen');
  for (const fabric of [m.silk, m.grey]) {
    fabric.transparent = true;
    fabric.depthWrite = false;
    fabric.opacity = fabric === m.silk ? .43 : .58;
    fabric.side = THREE.DoubleSide;
  }
  for (const mat of [m.tea, m.olive, m.leaf, m.petal]) mat.side = THREE.DoubleSide;
  k.place(0, floor, 0, yaw, () => {
    lobby(k);
    dining(k);
    courtyard(k);
  });

  // Only Latin lettering is available for this name in the shared city font.
  // Separate the brass strokes from the face of the stone reception pier.
  const face = localFace(0, 0, yaw);
  wordmark(site.g, face, font, 'YONG YI TING', [-2.96, floor + 1.79, 14.487],
    1.385, .123, m.gold, { depth: .012, weight: 0, spacing: .16, curveSegments: 2 });

  // Warm pools below the chandeliers and diffuse return from the garden.
  // These are authoring samples baked into UV0, not runtime lights.
  const bounce = (u: number, y: number, v: number, power: number) => {
    const [x, h, z] = face(u, floor + y, v);
    k.sources.push({ x, y: h, z, power });
  };
  for (const u of [-3.57, 3.57]) {
    bounce(u, 2.12, 6.32, .43);
    bounce(u, 1.97, 2.32, .27);
  }
  for (const [u, v] of [[-9.45, 4.58], [-2.9, 11.54], [2.78, 12.01]]) bounce(u, 2.1, v, .48);
  for (let i = -12; i < 7; i += 1.5) {
    bounce(i, 2.56, .49, .39);
    bounce(i, 1.46, -.36, .33);
    bounce(i, 2.94, -2.67, .47);
  }
  bounce(-2.96, 2.13, 14.852, .113);
  bounce(-11.831, 2.63, 4.58, .147);
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
