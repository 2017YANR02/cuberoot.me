import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, removeCollinearCaps } from './space-shanghai-block';
import { shanghaiSignLetters } from './space-shanghai-signs';

type M = THREE.Material;

// The long west wall faces -Z in this frame. Furniture and joinery face +Z.
// All fixtures are batched with the existing baked interior finishes.
export function ritzKit(site: ReturnType<typeof block>, font: Font) {
  const k = studio(site);
  const { m, add, disc, place } = k;
  const finish = (name: string, role: Parameters<typeof regentFinish>[1],
    color: number, intensity: number, rough: number, metal = 0) =>
    regentFinish(site.finish(name, color, metal, rough, intensity), role);
  m.plaster = finish('Porcelain soffit', 'solid', 0xf4e9d6, .37, .63);
  m.shell = finish('Ivory travertine', 'calacatta', 0xeadfc9, .37, .27, .035);
  m.jade = finish('Celadon onyx', 'calacatta', 0xdde6d9, .92, .39);
  m.shale = finish('Portoro marble', 'rose', 0x30211e, .27, .24, .08);
  m.maple = finish('Embossed silk', 'linen', 0xc69f89, .36, .62);
  m.wenge = finish('Macassar', 'walnut', 0x53352b, .31, .32);
  m.walnut = finish('Burma teak', 'walnut', 0x865132, .29, .35);
  m.oak = finish('Dark parquet', 'oak', 0x6a402b, .27, .43);
  m.gold = finish('Satin brass', 'metal', 0xd6ad72, .46, .31, .54);
  m.bronze = finish('Bronzed steel', 'metal', 0x906038, .33, .38, .42);
  m.silver = finish('Nickel silver', 'metal', 0xcac5bb, .36, .22, .57);
  m.cabernet = finish('Oxblood mohair', 'velvet', 0x9d1c31, .37, .63);
  m.piano = finish('Ebony lacquer', 'solid', 0x2f2321, .19, .22, .1);
  m.ink = m.piano;
  m.ochre = finish('Carmine runner', 'rug', 0x8f2b30, .33, .79);
  m.river = finish('Peacock carpet', 'rug', 0x286068, .33, .88);
  m.aqua = finish('Slate leather', 'velvet', 0x3f5356, .31, .49);
  m.boucle = finish('Biscuit velvet', 'velvet', 0xe3caa8, .36, .69);
  m.petal = finish('Fuchsia orchids', 'peony', 0xd12f68, .42, .65);
  m.glow = finish('Reeded alabaster', 'shade', 0xffd598, .62, .47);
  m.wick = finish('Warm filament', 'wick', 0xffdeaa, .78, .42);

  // Use the light grid only where contact shadows fall on broad surfaces.
  // Narrow inlays, flutes, pipes and door furniture need no interpolation.
  function box(mat: M, x: number, y: number, z: number, w: number, h: number, d: number, grid = 0) {
    const n = (s: number) => grid ? Math.max(1, Math.ceil(s / grid)) : 1;
    add(mat, new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), x, y, z);
  }
  function frame(mat: M, x: number, y: number, z: number, w: number, h: number, trim = .023, d = .027) {
    for (const side of both) {
      box(mat, x + side*w/2, y, z, trim, h, d);
      box(mat, x, y + side*h/2, z, w + trim, trim, d);
    }
  }
  function border(mat: M, x: number, y: number, z: number, w: number, d: number, t: number, h = .012) {
    for (const side of both) {
      box(mat, x + side*w/2, y, z, t, h, d-t);
      box(mat, x, y, z + side*d/2, w+t, h, t);
    }
  }
  function logo(text: string, x: number, y: number, z: number, h: number, w: number) {
    const glyph = shanghaiSignLetters(font, text, h, w);
    removeCollinearCaps(glyph);
    add(m.gold, glyph.scale(1, 1, .25), x, y, z);
  }
  function pin(x: number, ceiling: number, z: number) {
    disc(m.piano, x, ceiling-.009, z, .078, .018, .078, 1, 10);
    disc(m.wick, x, ceiling-.021, z, .047, .01, .047, 1, 8);
  }
  function lamp(x: number, y: number, z: number) {
    place(x, y, z, 0, () => {
      disc(m.gold, 0, .016, 0, .123, .032, .123, 1, 12);
      disc(m.wenge, 0, .113, 0, .107, .166, .107, .64, 12);
      disc(m.gold, 0, .195, 0, .129, .026, .129, 1, 12);
      k.turn(m.glow, 0, 0, 0, [[.135,.208],[.134,.342],[.118,.409],[.071,.469],[.004,.485]], 1, 14);
      disc(m.gold, 0, .214, 0, .14, .021, .14, 1, 14);
    });
  }
  return { ...k, raw: k, box, frame, border, logo, pin, lamp };
}

export type Ritz = ReturnType<typeof ritzKit>;
export const hallHeight = 5.24;
export const loungeHeight = 3.83;
export const threshold = 8.22;
export const edge = { south: -11.61, north: 15.911, rear: 17.82, bend: 11.6, corner: 3.711 };
export const arch = [-7.27, 2.61, 10.12];
export { both, pi };
