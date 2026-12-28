import * as THREE from 'three';
import { type Studio, both, pi } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { type block } from './space-shanghai-block';

export type { Studio };
export { both, pi };
export const ceiling = 2.676;
type Mat = THREE.Material;

// Use the existing baked interior shaders. Only the basin mirror receives
// a live plane, and all the windows share one clear-glass batch.
export function finishes(k: Studio, site: ReturnType<typeof block>) {
  const { m } = k;
  const surface = (name: string, role: Parameters<typeof regentFinish>[1],
    color: number, light = .33, rough = .6, metal = 0) =>
    regentFinish(site.finish(name, color, metal, rough, light), role);
  m.plaster = surface('Chalk', 'solid', 0xeeeae4, .35);
  m.oak = surface('Natural oak', 'oak', 0xb99a7c, .29, .49);
  m.walnut = surface('Coffee oak', 'walnut', 0x644633, .28, .39);
  m.wenge = surface('Oxidised ash', 'walnut', 0x37312d, .23, .42);
  m.grey = surface('Mocha', 'linen', 0x977d67);
  m.pearl = surface('Wool carpet', 'cloth', 0xd4c8ba, .3, .94);
  m.shale = surface('Black marble', 'calacatta', 0x393a3a, .22, .27);
  m.tile = surface('Travertine', 'tile', 0xdec6a6, .34, .28);
  m.silver = surface('Polished nickel', 'metal', 0xc5c1ba, .33, .2, .61);
  m.aqua = surface('Ink blue', 'velvet', 0x385151, .296, .76);
  m.ochre = surface('Terracotta', 'cloth', 0xa66748, .29, .82);
  m.glow = surface('Milk glass', 'shade', 0xffe5c1, .72, .48);
  m.wick = surface('Recessed LED', 'wick', 0xffe4bd, 1.15, .42);
  m.spa = surface('Basin mirror', 'spa', 0xbcb6ac, .12, .13, .88);
  m.washed = m.linen;
  m.ink = m.smoke = m.piano;
  m.bronze = m.gold;
  m.duvet = m.silk;
  m.maple = m.oak;
  m.rug = m.pearl;
  m.olive = m.leaf;
}

export function trim(k: Studio, m: Mat, x: number, y: number, z: number,
  width: number, h: number, depth: number) {
  k.add(m, new THREE.BoxGeometry(width, h, depth), x, y, z);
}

// Baked light needs a regular sample grid only on the exposed face.
export function plane(k: Studio, m: Mat, x: number, y: number, z: number,
  width: number, h: number, pitch = .37, tilt = 0) {
  k.add(m, new THREE.PlaneGeometry(width, h, Math.ceil(width / pitch), Math.ceil(h / pitch))
    .rotateX(tilt), x, y, z);
}

export function slabTop(k: Studio, m: Mat, x: number, y: number, z: number, width: number,
  depth: number, thickness: number, pitch = .26) {
  plane(k, m, x, y, z, width, depth, pitch, -pi / 2);
  plane(k, m, x, y - thickness, z, width, depth, 6, pi / 2);
  for (const s of both) {
    k.place(x, y - thickness / 2, z + s * depth / 2, s > 0 ? 0 : pi, () =>
      plane(k, m, 0, 0, 0, width, thickness, 3));
    k.place(x + s * width / 2, y - thickness / 2, z, -s * pi / 2, () =>
      plane(k, m, 0, 0, 0, depth, thickness, 3));
  }
}

export function downlight(k: Studio, x: number, z: number, y = ceiling) {
  k.disc(k.m.piano, x, y - .006, z, .045, .012, .045, 1, 10);
  k.disc(k.m.wick, x, y - .014, z, .031, .006, .031, 1, 10);
}

export function grille(k: Studio, x: number, z: number, width: number, y = 2.49) {
  trim(k, k.m.plaster, x, y, z, width + .06, .156, .036);
  trim(k, k.m.piano, x, y, z + .02, width, .116, .014);
  for (const dy of [-.033, 0, .033])
    trim(k, k.m.smoke, x, y + dy, z + .032, width - .014, .011, .02);
}

export function switchPlate(k: Studio, x: number, y: number, z: number, n = 2) {
  trim(k, k.m.satin, x, y, z, .087 * n, .088, .01);
  for (let j = 0; j < n; j++) {
    const u = x + .087 * (j - (n - 1) / 2);
    trim(k, k.m.linen, u, y, z + .007, .070, .064, .009);
    trim(k, k.m.silver, u, y + .017, z + .013, .014, .004, .002);
  }
}

export function curtain(k: Studio, x: number, z: number, span: number, head = ceiling) {
  const { m, place, strip } = k;
  trim(k, m.plaster, x, head - .039, z, span, .078, .235);
  for (const v of [-.055, .055]) trim(k, m.silver, x, head - .089, z + v, span - .06, .022, .019);
  for (const s of both) place(x + s * (span / 2 - .04), 0, z, 0, () => {
    for (const layer of [0, 1]) {
      const width = span * (layer ? .084 : .126);
      const wave = (u: number) => Math.sin(10 * pi * u + .23 * Math.cos(7 * u));
      const at = (u: number, top: boolean): [number, number, number] => [
        -s * (width * u * (top ? .88 : 1) + (top ? .023 : .005)),
        top ? head - .093 : .033 + .009 * wave(u),
        (layer ? .057 : -.053) + (layer ? .055 : .033) * wave(u) + (top ? 0 : .012),
      ];
      strip(layer ? m.grey : m.silk, 40, (t, high) => at(s > 0 ? 1 - t : t, high));
    }
  });
}

// Geometric print in a deep black frame. The lower edge follows the actual
// wall face, so the passe-partout and motif remain separated in close-ups.
export function print(k: Studio, x: number, y: number, z: number, w: number, h: number, quiet = false) {
  const { m, place, strip } = k;
  place(x, y, z, 0, () => {
    trim(k, m.piano, 0, 0, .015, w, h, .03);
    trim(k, m.silk, 0, 0, .032, w - .035, h - .035, .009);
    trim(k, quiet ? m.linen : m.wenge, 0, 0, .038, .77 * w, .74 * h, .005);
    // Vary the studies by their actual frame format: a wide river print,
    // narrow cut-paper studies and a single sweeping brush arc over the sofa.
    if (w > 1.47) {
      for (let j = 0; j < 5; ++j) {
        strip([m.silk, m.grey, m.walnut, m.aqua, m.linen][j], 30, (u, top) => [
          (u - .5) * .768 * w,
          h * (-.137 + .049*j + .026*Math.sin(6*u+j) + .013*Math.cos(11*u-2*j)
            + (top ? .01 + .077 * Math.sin(pi*u)**2 : 0)), .043 + j * .001,
        ]);
      }
      for (let j=0; j<15; j++) {
        const width = w * (.009 + .01 * Math.cos(j * 6.6) ** 2);
        const a = w * (-.314 + .041 * j), b = h * (.054 + .101 * Math.cos(j * 5.3) ** 4);
        trim(k, j%2 ? m.grey : m.silk, a, b/2 + h*.037, .043, width, b, .002);
        trim(k, m.silk, a, -.203*h + b*.232, .044, width*.68, b*.412, .002);
      }
    } else if (quiet) {
      const size = Math.min(w,h);
      for (const [a,b,r,c] of [[-.117,.079,.175,m.aqua],[.093,-.053,.209,m.grey],
        [.184,.145,.067,m.ochre]] as const)
        k.add(c, new THREE.CircleGeometry(size*r,18), a*w, b*h, .043 + r*.01);
      strip(m.silk, 22, (u, high) => [
        (u-.5)*w*.694, (.145*Math.sin(4.31*u)-.075 + (high?.019:0))*h, .051,
      ]);
    } else {
      for (const j of [0,1,2]) {
        strip([m.grey, m.silk, m.linen][j], 28, (u, high) => {
          const a = 3.76*(1-u) + .38 + .039 * j, r = .272 - .037*j + (high?.036*Math.sin(u*pi)+.002:0);
          return [w * r * Math.cos(a), h * (.018 + r * Math.sin(a) - .19*(1-u)), .043 + j*.002];
        });
      }
      k.add(m.ochre, new THREE.CircleGeometry(.096*w,23), .176*w, -.144*h, .05);
    }
  });
}
