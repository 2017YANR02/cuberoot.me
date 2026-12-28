import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { museumStudio } from './space-shanghai-bund01-studio';
import { gallerySurfaces } from './space-shanghai-bund01-surface';
import { plasterPiers } from './space-shanghai-bund01-plan';
import { revealDepth, thirdFloor, upperWindows } from './space-shanghai-bund01-upper-windows';
import { upperLoop, upperPiers, upperCore } from './space-shanghai-bund01-upper-plan';
import { museumCafe } from './space-shanghai-bund01-upper-cafe';
import { porcelainExhibition } from './space-shanghai-bund01-upper-cases';
import { upperLighting } from './space-shanghai-bund01-upper-rail';

// Shanghai Jiushi Art Museum, 3F. The western lifts, altered gallery loop
// and northeast café are registered to the existing porticos and loggias.
// https://www.jfdaily.com/sgh/detail?id=1721161
// https://www.jfdaily.com/sgh/detail?id=4026733
export function bund01Upper(lots: Lot, material: MaterialFactory, font: Font) {
  const k = museumStudio(lots, material, font, 'Jiushi Art Museum level three',
    thirdFloor, 3.454, upperPiers);
  const { m, paint } = k;
  m.clay = paint('Copper red glaze', 0xa23736, .386, 'solid', .074, .164);
  m.gold = paint('Imperial yellow glaze', 0xf5bf37, .417, 'solid', .09, .15);
  m.ink = paint('Sky blue glaze', 0x214575, .362, 'solid', .091, .134);
  m.mist = paint('Pale celadon glaze', 0xc0d8c9, .413, 'solid', .081, .162);
  m.lake = paint('Turquoise glaze', 0x1babb0, .397, 'solid', .091, .144);
  m.chalk = paint('Ivory white glaze', 0xf2efde, .422, 'solid', .074, .156);
  upperWindows(k);
  gallerySurfaces(k, upperLoop, revealDepth - .021);
  plasterPiers(k);
  upperCore(k);
  museumCafe(k);
  porcelainExhibition(k, material);
  upperLighting(k);
  const gallery = k.build();
  for (const batch of gallery.children) {
    if (batch.name.endsWith(' hanging film')) batch.castShadow = false;
  }
  return gallery;
}
