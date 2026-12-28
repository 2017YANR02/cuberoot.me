import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { palaceFinish } from './space-bund-palace-finish';
import { axis } from './space-bund-palace-kit';
import { datum, survey } from './space-shanghai-bund-palace-residence-plan';
import { block, localFace, onFace, panel, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Nanjing Road 23, north door of Bund 19. Details estimated from the stone
// and metal fittings visible in both the 2023 and November 2025 photographs.
// https://commons.wikimedia.org/wiki/File:Palace_Hotel_Shanghai_(2023)_-_IMG_02.jpg
// https://commons.wikimedia.org/wiki/File:Peace_Hotel_-_The_Swatch_Art_Peace_Hotel_20251127.jpg
export const palaceStreet: ShanghaiSite = {
  key: 'palaceStreet', ways: [], requires: [177998982],
  build(lots, material) {
    const { angle, project } = survey(lots);
    const [x, y, z] = project(datum[0], -.34, datum[1]);
    const [dx, , dz] = project(axis, 0);
    const door = localFace(dx - x, dz - z, angle);
    const { g, finish, group } = block('Palace Hotel Nanjing Road door fittings', [x, z], lots, material);
    g.group.position.y = y;
    const stone = palaceFinish(finish('carved arrises', 0xc9b99e, .026, .79, .027), 'carve');
    const shade = palaceFinish(finish('stone recesses', 0x715c49, .025, .86, .012), 'carve');
    const bronze = heritageFinish(finish('bronze mounts', 0x9a794e, .52, .334, .17), 'bronze');
    const timber = heritageFinish(finish('arched sash heads', 0x463125, .135, .452, .037), 'wood');

    // Mitred edge with a sloping inside return. Its back disappears into
    // the existing face, leaving the plaque lettering and fixings exposed.
    function frame(f: Face, w: number, h: number, depth: number, t: number, surface: THREE.Material) {
      const loop = (inset: number, d: number) => {
        const a = w / 2 - inset, b = h / 2 - inset;
        return [f(-a, -b, d), f(a, -b, d), f(a, b, d), f(-a, b, d), f(-a, -b, d)];
      };
      const ridge = loop(.42 * t, depth + t);
      ribbon(g, ridge, loop(0, depth - .004), surface);
      ribbon(g, loop(t, depth - .004), ridge, surface);
    }

    // Retain the 21 projecting teeth and central keystone from archway().
    // The short pockets sit between the teeth on the 240 mm deep course.
    const spring = 3.728 - 1.144;
    for (let i = 1; i < 21; i++) {
      if (i === 10 || i === 11) continue;
      const a = i * Math.PI / 21, c = Math.cos(a), s = Math.sin(a);
      const pocket: Face = (u, v, d) => door((1.488 + v) * c + u * s, spring + (1.488 + v) * s - u * c, d);
      frame(pocket, .126, .085, .24, .014, stone);
      onFace(g, pocket, new THREE.PlaneGeometry(.111, .07).translate(0, 0, .245), shade);
    }

    // Run the bead into the impost and into the sides of the keystone.
    // The two arched sash heads below connect the existing straight stiles.
    for (const hand of [-1, 1]) {
      const bead = (r: number, d: number) => Array.from({ length: 21 }, (_, i) => {
        const a = (hand > 0 ? .044 : Math.PI - 1.439) + 1.395 * i / 20;
        return door(r * Math.cos(a), spring + r * Math.sin(a), d);
      });
      const crown = bead(1.327, .234);
      ribbon(g, bead(1.294, .201), crown, stone);
      ribbon(g, crown, bead(1.36, .201), stone);
      const u = hand * 3.374;
      const head = (r: number, d: number) => Array.from({ length: 13 }, (_, i) => {
        const a = i * Math.PI / 12;
        return door(u + r * Math.cos(a), 2.695 + r * Math.sin(a), i === 0 || i === 12 ? -.385 : d);
      });
      const face = head(.274, -.339);
      ribbon(g, head(.247, -.414), face, timber);
      ribbon(g, face, head(.301, -.414), timber);
      for (const side of [-1, 1]) {
        panel(g, door, [.172, .049, .062], [u + side * .414, 2.695, .091], stone);
        panel(g, door, [.151, .033, .044], [u + side * .414, 1.861, .097], stone);
      }
    }

    // Original upper plaque fronts are at +122 mm. The lower pair and
    // the two lines of the No. 23 street number retain their own lettering.
    const stud = (u: number, v: number, d: number) => onFace(g, door,
      new THREE.CylinderGeometry(.011, .017, .014, 8).rotateX(Math.PI / 2).translate(u, v, d), bronze);
    for (const [cx, cy, w, h] of [[-2.26, 1.519, .675, .429], [2.255, 1.517, .708, .469]]) {
      const plaque: Face = (u, v, d) => door(cx + u, cy + v, d);
      frame(plaque, w - .009, h - .009, .122, .012, cx < 0 ? stone : bronze);
      for (const i of [-1, 1]) for (const j of [-1, 1]) {
        stud(cx + i * (w / 2 - .049), cy + j * (h / 2 - .048), .127);
      }
    }
    for (const hand of [-1, 1]) {
      const u = -4.509 + hand * .249;
      panel(g, door, [.041, .117, .033], [u, 1.799, .074], bronze);
      stud(u, 1.799, .096);
    }
    return group();
  },
};
