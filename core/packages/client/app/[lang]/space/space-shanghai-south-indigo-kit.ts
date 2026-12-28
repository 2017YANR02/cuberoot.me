import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, localFace, onFace, panel, wordmark, type Face, type Lot, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// The long axis of way/142741996 runs SE. Work in building metres, with
// the arrival court at -X and the Huangpu at -Z. Bake the survey bearing
// into the vertices once so both the Blender and web groups translate only.
export const halfLength = 18.4, halfWidth = 12.3;
export const lobbyFloor = .25, firstBay = 9.52, pitch = 3.98, rows = 23;
export const roomBay = 17, suiteFloor = firstBay + roomBay * pitch;
export const deck = firstBay + rows * pitch;
export const sides = [-1, 1] as const;
export const pi = Math.PI;
type Material = THREE.Material;

export function indigoKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Hotel Indigo Shanghai on the Bund', [-326.05, 2815.05], lots, material);
  const { g, finish } = site;
  const [riverEnd, , , bundEnd] = site.outline(142741996);
  const bearing = Math.atan2(riverEnd[1] - bundEnd[1], riverEnd[0] - bundEnd[0]);
  const m = {
    stone: exteriorFinish(finish('Limestone reveals', 0xd5c4ae, .048, .69, .082), 'cladding'),
    buff: exteriorFinish(finish('Honed sandstone', 0xc09e77, .059, .61, .124), 'aluminium'),
    trim: finish('Pearl fascia', 0xe8dccc, .26, .43, .129),
    dark: finish('Window bronze', 0x332c2a, .38, .46, .082),
    steel: finish('Brushed nickel', 0x999b9a, .65, .28, .12),
    guest: curtain(finish('Recessed windows', 0x435f73, .39, .22, .001), 'guestbay'),
    drapes: curtain(finish('Drawn curtains', 0x38596a, .34, .27, .001), 'room'),
    gallery: curtain(finish('Gallery glazing', 0x49778b, .39, .21, .001), 'entrance'),
    blue: curtain(finish('Blue mirror wall', 0x537e91, .38, .25, .001), 'laminate'),
    clear: regentGlass(finish('Vision glass', 0xb3c9ce, .18, .13, .001)),
    paving: exteriorFinish(finish('Dropoff paving', 0xc2b8a6, .065, .7, .109), 'court'),
    marble: regentFinish(finish('Veined stone', 0xbfaeab, .13, .182, .294), 'calacatta'),
    oak: exteriorFinish(finish('Teak planks', 0x795444, .04, .47, .19), 'timber'),
    brick: exteriorFinish(finish('Grey brick', 0x71645b, .035, .72, .18), 'brick'),
    copper: regentFinish(finish('Ferry plating', 0x995b3c, .27, .49, .23), 'soot'),
    honey: regentFinish(finish('Bent timber', 0xce8956, .09, .45, .345), 'walnut'),
    gold: finish('Brass', 0xf1b136, .49, .32, .34),
    chalk: regentFinish(finish('Porcelain', 0xfff4e9, .035, .38, .34), 'solid'),
    linen: regentFinish(finish('Cotton sateen', 0xfffaf2, .005, .78, .44), 'bed'),
    plum: regentFinish(finish('Wine upholstery', 0x573142, .015, .83, .274), 'cloth'),
    green: bedding(finish('Foliage', 0x405c29, .01, .8, .197)),
    fern: bedding(finish('New shoots', 0x6d8b33, .013, .65, .229)),
    jade: regentFinish(finish('Malachite', 0x118977, .105, .44, .32), 'velvet'),
    vermilion: finish('Lacquer', 0xc92f25, .105, .39, .277),
    blueLamp: outlineLight(finish('Blue bands', 0x0035f1, .089, .412, 2.56)),
    light: finish('Channel letters', 0xf5fbff, .08, .35, 2.3),
    lamp: finish('Warm lights', 0xffcb81, .092, .32, 2.2),
    silk: finish('Red lanterns', 0xfb6333, .029, .52, 1.3),
  };

  function box(mat: Material, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    if (!angle) g.box([w, h, d], [x, y, z], mat);
    else g.add(new THREE.BoxGeometry(w, h, d).rotateY(-angle), mat, [x, y, z]);
  }
  function soft(mat: Material, x: number, y: number, z: number, w: number, h: number, d: number,
    radius: number, yaw = 0, tilt = 0) {
    const geometry = new RoundedBoxGeometry(w, h, d, 1, Math.min(.46 * Math.min(w, h, d), radius));
    g.add(geometry.rotateX(tilt).rotateY(-yaw), mat, [x, y, z]);
  }
  function drum(mat: Material, x: number, y: number, z: number, r: number, h: number, bottom = r, n = 12) {
    g.add(new THREE.CylinderGeometry(r, bottom, h, n), mat, [x, y, z]);
  }
  function oval(mat: Material, x: number, y: number, z: number, rx: number, ry: number, rz: number,
    angle = 0, n = 8) {
    g.add(new THREE.SphereGeometry(1, n, 5).scale(rx, ry, rz).rotateY(-angle), mat, [x, y, z]);
  }
  function rod(mat: Material, a: Vec3, b: Vec3, size: number, round = false) {
    g.beam(a, b, size, mat, size, round);
  }
  function slab(mat: Material, points: Plan, y: number, h: number) {
    g.extrude({ points }, y, h, mat);
  }
  function rect(mat: Material, face: Face, u: number, y: number, out: number, w: number, h: number, d: number) {
    panel(g, face, [w, h, d], [u, y, out], mat);
  }
  // Integer UV cells are addresses for the existing skyline and room
  // shaders. Transparent panes are single sheets, including the balustrade.
  function pane(mat: Material, face: Face, u: number, y: number, out: number, w: number, h: number,
    col = 0, row = 0, count = 1, levels = 1) {
    const p = new THREE.PlaneGeometry(w, h);
    const uv = p.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, col + .016 + uv.getX(i) * (count - .032), row + .015 + uv.getY(i) * (levels - .03));
    }
    onFace(g, face, p.translate(u, y, out), mat);
  }
  function sign(face: Face, text: string, at: Vec3, width: number, height: number, mat = m.light) {
    // The small lettering is printed on the fascia, unlike the larger
    // channel letters that stand proud of the stone at roof level.
    if (height < .58) {
      const sheet = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
      sheet.computeBoundingBox();
      const size = sheet.boundingBox!.getSize(new THREE.Vector3());
      sheet.center().scale(width / size.x, height / size.y, 1);
      onFace(g, face, sheet.translate(...at), mat);
      return;
    }
    wordmark(g, face, font, text, at, width, height, mat, {
      weight: 0, depth: Math.min(.095, .122 * height), curveSegments: 3,
    });
  }
  function emblem(face: Face, u: number, y: number, depth: number, size: number) {
    for (let i = 0; i < 3; i++) {
      const swirl = new THREE.Shape();
      swirl.moveTo(-.086,-.011);
      swirl.bezierCurveTo(-.533,.161,-.244,.641,.296,.391);
      swirl.bezierCurveTo(.079,.392,.018,.182,-.086,-.011);
      const petal = new THREE.ShapeGeometry(swirl, 6).scale(size, size, 1).rotateZ(i*2*pi/3-.254);
      onFace(g, face, petal.translate(u, y, depth + i * .003), m.light);
    }
  }
  function group() {
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Material>[]) {
      const geo = mesh.geometry;
      if (mesh.material !== m.clear && mesh.material.userData.spaceShaderKey?.startsWith('bund-regent-')) {
        // The existing hotel interior shader reads visibility and local
        // light spill from the two UV channels. Evaluate them before yaw.
        const { position: p, normal: n, uv } = geo.attributes;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const h = y - (y < 8 ? lobbyFloor : y < deck ? suiteFloor : deck);
          const up = n.getY(i);
          let shade = .95 - .16 * Math.max(0, -up), warm = .058;
          if (y < 8) {
            const ripple = .61 + .39 * Math.cos(1.6*z + 1.24*x + h*1.768);
            const desk = Math.exp(-.37 * (x+19.92)**2) * (.31 + .69 * ripple);
            const door = Math.exp(-.29 * (z-1.25)**2) * Math.exp(-.132 * Math.abs(x+37));
            const pool = Math.pow(.5+.5*Math.cos(1.795*(x+21.376)), 2) * Math.exp(-.25 * (z-.454)**2);
            warm = .052 + .26*desk + .14*pool + .15*door + .34*desk*Math.exp(-1.3*Math.abs(h-3.96));
            shade -= .15*(1-ripple) + .221*Math.exp(-1.71*Math.abs(h));
          } else if (y < deck) {
            const lamps = Math.exp(-2.3*((x+13.034)**2 + (Math.abs(z+9.728)-1.514)**2));
            warm = .135 + .407 * lamps + .161 * Math.exp(-.77*Math.abs(z+11.78));
            shade -= .19 * Math.exp(-4.2*Math.abs(h));
          } else {
            warm = .103 + .332 * Math.exp(-1.62*(x+5.99)**2);
          }
          uv.setXY(i, shade, warm);
        }
      }
      geo.rotateY(-bearing);
    }
    return result;
  }
  return { g, m, group, box, soft, drum, oval, rod, slab, rect, pane, sign, emblem };
}

export type IndigoKit = ReturnType<typeof indigoKit>;
export const endFace = (dir: number, x: number) => localFace(dir * x, 0, -dir * pi / 2);
export const flank = (dir: number, x: number, z: number) => localFace(x, dir * z, dir < 0 ? pi : 0);
