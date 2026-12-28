import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, localFace, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { Members } from './space-shanghai-tower-members';

// In the old workshop's frame +Z faces the river. The glazing is diagonal
// in plan, not raked in elevation. Its western end follows the mapped spur.
export const ground = .21, gallery = ground + 14;
export const across = [-55.5, -7.5, 22.5, 55.5];
export const bays = Array.from({ length: 10 }, (_, i) => i * 18 - 81);
export const signs = [-1, 1] as const;
export const hall = localFace(0, 0, 0);
export const angle = Math.PI * 19 / 180;
export const diagonal = localFace(-67.26, 26.695, angle);
export const halfDeck = 8.58, endDeck = 125.9;
export const deckZ = (x: number, edge = 0) => 26.695 + (x + 67.26) * Math.tan(angle) + edge / Math.cos(angle);
export const deckU = (x: number, edge = 0) => (x + 67.26 + edge * Math.sin(angle)) / Math.cos(angle);

export function shipKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('China Shipbuilding Pavilion', [-993.85, 6164], lots, material);
  const { g, finish } = site;
  const outline = site.outline(307448822);
  const [a, b] = [outline[5], outline[6]];
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const part = (mat: THREE.Material) => {
    mat.side = THREE.DoubleSide;
    return new Members(g, mat);
  };
  const m = {
    yard: part(exteriorFinish(finish('Assembly floor', 0x96918a, .06, .75, .125), 'terrace')),
    base: part(exteriorFinish(finish('Concrete piers', 0x908e88, .025, .85, .08), 'cladding')),
    iron: part(finish('Retained steelwork', 0x3b4042, .46, .57, .094)),
    web: part(finish('Grey crane girders', 0x71787b, .395, .53, .108)),
    zinc: part(finish('Zinc edge', 0xb2b6b6, .48, .46, .169)),
    foil: part(exteriorFinish(finish('Silver ship frames', 0xbdbfbe, .38, .42, .205), 'aluminium')),
    wash: part(finish('Linear light', 0xe3ecf9, .24, .36, .77)),
    roof: part(finish('Tensioned membrane', 0xe9e7df, .047, .76, .346)),
    truss: part(finish('Roof chords', 0xcfc9bc, .28, .52, .22)),
    header: part(exteriorFinish(finish('Fascia', 0xe9e7de, .25, .51, .216), 'aluminium')),
    vent: part(exteriorFinish(finish('Ventilation', 0x566268, .31, .54, .06), 'louvre')),
    red: part(finish('Enamel letters', 0xc8292e, .15, .38, .95)),
    clear: part(regentGlass(finish('Low iron glass', 0xaccfd4, .12, .16, .001))),
    blue: part(finish('Spandrel glass', 0x355468, .41, .26, .155)),
    dark: part(finish('Powder coating', 0x242932, .26, .49, .063)),
    lamp: part(finish('Opal lamp', 0xffeaca, .043, .32, 1.88)),
    bronze: part(finish('Polished brass', 0xcb9d65, .48, .39, .412)),
    parquet: part(regentFinish(finish('Dark teak', 0x654837, .059, .52, .21), 'walnut')),
    sofa: part(regentFinish(finish('Lounge upholstery', 0x34323a, .074, .64, .176), 'cloth')),
    wave: part(regentFinish(finish('Blue carpet', 0x42526a, .031, .84, .265), 'rug')),
    foam: part(regentFinish(finish('Silver carpet', 0x93a7b5, .028, .8, .34), 'rug')),
    leaf: part(finish('Planter foliage', 0x436641, .035, .78, .138)),
    ivory: part(finish('Porcelain', 0xe8ddc4, .066, .26, .351)),
  };

  // Distances along a shopfront, crane rail or gallery are in metres.
  function stock(p: Members, f: Face, u: number, y: number, v: number, w: number, h: number, d: number) {
    const l = u - w / 2, r = u + w / 2, n = v - d / 2, s = v + d / 2;
    const lo = y - h / 2, hi = y + h / 2;
    const A = f(l,lo,n), B = f(r,lo,n), C = f(r,lo,s), D = f(l,lo,s);
    const E = f(l,hi,n), F = f(r,hi,n), G = f(r,hi,s), H = f(l,hi,s);
    p.quad(A,E,F,B,l,lo,r,hi);
    p.quad(B,F,G,C,n,lo,s,hi);
    p.quad(C,G,H,D,r,lo,l,hi);
    p.quad(D,H,E,A,s,lo,n,hi);
    p.quad(E,H,G,F,l,n,r,s);
    p.quad(B,C,D,A,r,n,l,s);
  }
  function box(p: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    stock(p,hall,x,y,z,w,h,d);
  }
  function round(p: Members, at: Vec3, radius: number, height: number, base = radius, count = 10) {
    g.add(new THREE.CylinderGeometry(radius, base, height, count), p.material, at);
  }
  function glassRail(f: Face, from: number, to: number, y: number, v: number) {
    const sections = Math.ceil((to-from)/2.1);
    for (let i = 0; i <= sections; ++i) {
      const u = from + (to-from)*i/sections;
      m.zinc.strut(f(u,y,v),f(u,y+1.125,v),.055);
    }
    m.clear.quad(f(from,y+.067,v),f(to,y+.067,v),f(to,y+1.075,v),f(from,y+1.075,v));
    m.web.strut(f(from,y+.072,v),f(to,y+.072,v),.108);
    m.zinc.strut(f(from,y+1.113,v),f(to,y+1.113,v),.079);
  }
  function group() {
    for (const p of Object.values(m)) p.flush();
    const result = site.group();
    const textiles = new Set([m.parquet,m.sofa,m.wave,m.foam].map(p => p.material));
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      const geo = mesh.geometry;
      if (textiles.has(mesh.material)) {
        // Regent interiors use UV for ambient and light spill, with grain
        // and weave derived from local coordinates by the shared shader.
        const { uv, normal } = geo.attributes;
        for (let i=0; i<uv.count; ++i) {
          const y = normal.getY(i);
          uv.setXY(i,.788+.137*y,.143+.086*y);
        }
      }
      geo.rotateY(yaw);
    }
    return result;
  }
  return { g, m, box, stock, round, glassRail, group, font };
}
export type Ship = ReturnType<typeof shipKit>;
