import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, wordmark, type Face, type Lot, type Point } from './space-shanghai-block';
import { centre, straight } from './space-shanghai-bund-port-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { MaterialFactory } from './space-shanghai-geometry';
import { deck, hallSurvey } from './space-shanghai-sipg-hall-survey';

export type Hall = ReturnType<typeof boardroom>;
export const pi = Math.PI;

export function boardroom(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('SIPG Boardroom', centre, lots, material);
  const survey = hallSurvey(site.outline(177714724));
  const { g, finish } = site;
  const paint = (name: string, color: number, role: Parameters<typeof regentFinish>[1],
    light = .34, rough = .58, metal = .02, lining = false) => {
    const surface = regentFinish(finish(name, color, metal, rough, light), role);
    if (lining) surface.side = THREE.DoubleSide;
    return new Members(g, surface);
  };
  const m = {
    glass: new Members(g, regentGlass(finish('Crown vision glass', 0xb2cbd4, .18, .14, .002))),
    grey: paint('Grey acoustic silk', 0x8f8984, 'linen', .37),
    carpet: paint('Dove carpet', 0xa59f95, 'cloth', .32, .9),
    floor: paint('Honed limestone', 0xdfd4c5, 'calacatta', .35, .43),
    plaster: paint('Ceiling reveal', 0xede8dc, 'solid'),
    chestnut: paint('Lacquered cherry', 0xb0663d, 'walnut', .39, .265),
    elm: paint('Elm panelling', 0xb97b51, 'walnut', .365, .45),
    dark: paint('Shadow stain', 0x4c2c21, 'walnut', .31, .38),
    black: paint('Ebonised trim', 0x24201f, 'solid', .24, .4, .12),
    pewter: paint('Pewter', 0x48474b, 'metal', .3, .37, .38),
    nickel: paint('Nickel', 0xd3cfc2, 'metal', .36, .23, .62),
    gilt: paint('Braid and brass', 0xd9a759, 'metal', .42, .34, .35),
    chair: paint('Honey hide', 0xc89a63, 'solid', .37, .46),
    drape: paint('Golden damask', 0xe3b970, 'linen', .415, .66, .015, true),
    velvet: paint('Bronze velvet', 0x997154, 'velvet', .41, .68, .02, true),
    paper: paint('Paper', 0xf0e7d1, 'solid', .41, .8, .01, true),
    china: paint('Ivory glaze', 0xfbf9f0, 'solid', .417, .19),
    blue: paint('Navy folios', 0x22344d, 'solid', .255, .42),
    cinnabar: paint('Seal red', 0xad392c, 'solid', .31, .51),
    sky: paint('River enamel', 0x89b7c3, 'solid', .38, .44),
    leaf: paint('Camphor leaves', 0x3a6743, 'solid', .36, .59, .015, true),
    sprout: paint('Young leaves', 0x719151, 'solid', .39, .57, .015, true),
    lamp: paint('Recessed lamps', 0xffe7bd, 'wick', 1.44, .31),
    diffuser: paint('Sign and indirect strips', 0xffdf9d, 'shade', .82, .44),
  };
  const lights: Source[] = [];
  const bounce = ([x, y, z]: Vec3, power: number) => lights.push({ x, y, z, power });
  const box = (mat: Members, at: Vec3, size: Vec3, f: Face = straight) => {
    const [x, y, z] = at, [w, h, d] = size;
    const corners = (y: number) => [
      f(x - w/2, y, z - d/2), f(x + w/2, y, z - d/2),
      f(x + w/2, y, z + d/2), f(x - w/2, y, z + d/2),
    ];
    const a = corners(y - h/2), b = corners(y + h/2);
    mat.quad(a[0], a[1], a[2], a[3]);
    mat.quad(b[0], b[3], b[2], b[1]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      mat.quad(a[i], b[i], b[j], a[j]);
    }
  };
  // A shared vertex grid gives the sewn folds and curved upholstery a
  // continuous highlight. The same primitive subdivides broad receiver faces.
  const patch = (mat: Members, nx: number, ny: number, at: (u: number, v: number) => Vec3) => {
    const count = (nx + 1) * (ny + 1);
    const p = new Float32Array(count * 3), uv = new Float32Array(count * 2);
    const index: number[] = [];
    for (let j = 0, i = 0; j <= ny; ++j) for (let k = 0; k <= nx; ++k, ++i) {
      p.set(at(k/nx, j/ny), 3*i);
      uv.set([k/nx, j/ny], 2*i);
      if (k && j) index.push(i-nx-2, i-nx-1, i, i-nx-2, i, i-1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    g.add(geo, mat.material);
  };
  const round = (mat: Members, at: Vec3, profile: Point[], n = 12) => {
    const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
    g.add(new THREE.LatheGeometry(points, n), mat.material, at);
  };
  const drum = (mat: Members, at: Vec3, radius: number, height: number, n = 10, rTop = radius) =>
    g.add(new THREE.CylinderGeometry(rTop, radius, height, n), mat.material, at);
  const text = (mat: Members, f: Face, name: string, at: Vec3, w: number, h: number, depth = .008) =>
    wordmark(g, f, font, name, at, w, h, mat.material, { depth, spacing: .084, weight: 0, curveSegments: 2 });

  function build() {
    for (const batch of Object.values(m)) batch.flush();
    const group = site.group();
    const children = group.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
    for (const { geometry, material } of children) {
      if (material.transparent) continue;
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 1, 0);
    }
    // Bake before rotation, using the coarse hall grid on a single floor.
    // Then use the 3.55 m band of the shared interior shader in local space.
    bakeInterior(group, lights);
    const { yaw, origin } = survey;
    const y = 42.7;
    group.position.y += deck - y;
    for (const child of children) {
      child.geometry.rotateY(-yaw).translate(origin[0], y, origin[1]);
    }
    return group;
  }
  return { survey, m, box, round, drum, text, patch, bounce, build };
}
