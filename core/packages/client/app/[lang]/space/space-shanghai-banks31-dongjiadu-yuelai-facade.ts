import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export type Site = ReturnType<typeof block>;
export type Palette = ReturnType<typeof facade>;
export const shiftPlan = (plan: Plan, [u, v]: Point): Plan => plan.map(([x, z]) => [x - u, z - v]);
export function facade({ g, finish }: Site, old: boolean, retail = false) {
  const batch = (m: Material) => new Members(g, m);
  return {
    tile: batch(exteriorFinish(finish('Mosaic', old ? 0xcbc9c2 : 0xdddcd4, .044, .715, .062), 'cladding')),
    pale: batch(finish('Ivory enamel', 0xe4e0d5, .069, .653, .072)),
    grey: batch(exteriorFinish(finish('Grey return', 0xa6a6a4, .072, .748, .057), 'cladding')),
    warm: batch(finish('Ochre', retail ? 0xe1bc62 : old ? 0xb3a488 : 0xb39477, .081, .616, .057)),
    steel: batch(finish('Zinc', 0x797b7e, .354, .495, .059)),
    dark: batch(finish('Iron', 0x373637, .287, .479, .072)),
    grille: batch(exteriorFinish(finish('Fan shrouds', 0x69675e, .232, .566, .064), 'louvre')),
    accent: batch(finish(retail ? 'Crimson fascia' : old ? 'Teal canvas' : 'Marine blue',
      retail ? 0xb3313f : old ? 0x278b8c : 0x253861, .164, .607, .126)),
    glass: batch(curtain(finish('Windows', 0x61707b, .346, .243, .001), 'apartment')),
    green: batch(curtain(finish('Utility glazing', 0x647971, .327, .217, .001), 'pleat')),
    doors: batch(curtain(finish('Entrance glazing', 0x4e5b60, .368, .227, .001), 'entrance')),
    light: batch(finish('Porch light', 0xfcd598, .042, .433, 1.168)),
  };
}

export function inscription(k: Pick<Site, 'g'>, f: Face, font: Font, text: string, at: Vec3,
  w: number, h: number, m: Members, fallback?: string) {
  const supports = (label: string) => [...label].every(c => font.data.glyphs[c]?.o);
  const sign = supports(text) ? text : fallback;
  if (sign && supports(sign))
    printSign(k.g, f, font, sign, at, w * Math.min(1, sign.length / text.length), h, m.material);
}

export function aircon(m: Palette, f: Face, x: number, y: number, code: number, detailed = false) {
  const a = turn(f, x, 0, 0), s = code % 2 ? -1 : 1;
  box(code % 5 ? m.pale : m.grey, 0, y, .283, .844, .556, .364, a);
  panel(m.grille, s * .066, y, .478, .616, .461, a);
  panel(m.dark, -s * .297, y + .136, .486, .071, .103, a);
  panel(m.steel, 0, y - .305, .539, .994, .06, a);
  if (detailed) {
    for (const side of both) {
      box(m.steel, side * .316, y - .304, .246, .049, .045, .573, a);
      m.steel.strut(a(side * .316, y - .558), a(side * .316, y - .313, .331), .034);
    }
    m.pale.strut(a(s * .411, y - .123, .228), a(s * .642, y + .261), .047);
  } else {
    m.steel.quad(a(-.473, y - .327), a(.473, y - .327), a(.473, y - .327, .543), a(-.473, y - .327, .543));
  }
}

export function drain(m: Palette, f: Face, x: number, lo: number, hi: number, zinc = false) {
  const paint = zinc ? m.steel : m.pale;
  paint.strut(f(x, lo, .213), f(x, hi, .213), .116, 6);
  paint.strut(f(x, hi, .213), f(x, hi + .109, -.01), .121, 6);
  for (let y = lo + .833; y < hi; y += 4.889) panel(m.dark, x, y, .276, .153, .047, f);
}

export function parapet(m: Palette, f: Face, w: number, h: number, rise = .913) {
  box(m.grey, 0, h + rise / 2, -.023, w + .086, rise + .073, .248, f);
  box(m.pale, 0, h + rise, -.021, w + .112, .117, .32, f);
  panel(m.steel, 0, h - .163, .061, w + .089, .053, f);
}

export function entrance(m: Palette, f: Face, width: number, top: number, style: number) {
  const w = width / 2, centre = style ? .41 * w : 0;
  sheet(m.doors, f, .092, top, -w, w, .114, 0, 0, Math.max(3, Math.round(width / 1.122)), 1);
  for (const s of both) {
    box(m.steel, s * w, top * .5, .129, .112, top, .282, f);
    box(m.dark, centre + s * 1.112, top * .5, .184, .079, top, .138, f);
    box(m.pale, centre + s * .118, 1.254, .237, .047, .611, .07, f);
    if (w > 1.772) panel(m.steel, -s * w * .702, top / 2, .179, .043, top, f);
  }
  panel(m.dark, centre, top * .5, .159, .056, top, f);
  box(m.dark, 0, 2.472, .145, width, .094, .107, f);
  box(m.steel, 0, .141, .156, width, .096, .176, f);
  box(m.grey, 0, -.138, .27, width + .212, .473, .633, f);
}

export function penthouse(m: Palette, f: Face, h: number, w: number, d: number, rise: number) {
  const u = w / 2, v = d / 2;
  box(m.tile, 0, h + rise / 2 - .061, 0, w, rise + .133, d, f);
  box(m.pale, 0, h + rise, 0, w + .453, .173, d + .448, f);
  box(m.steel, 0, h + rise + .087, 0, w + .132, .107, d + .143, f);
  for (const s of both) {
    const side = turn(f, u * s, 0, -s * Math.PI / 2);
    for (let j = -1; j <= 1; j++) {
      panel(m.dark, j * v * .591, h + rise * .651, .033, d * .263, rise * .27, side);
      panel(m.grille, j * v * .591, h + rise * .651, .063, d * .24, rise * .227, side);
    }
    if (rise > 2.424) {
      const end = turn(f, 0, v * s, s > 0 ? 0 : Math.PI);
      panel(m.dark, .21 * u, h + 1.169, .039, 1.446, 2.242, end);
      panel(m.steel, .21 * u, h + 1.147, .057, 1.341, 2.172, end);
      box(m.steel, .211 * u, h + 2.391, .47, 1.996, .137, .947, end);
    }
  }
}
