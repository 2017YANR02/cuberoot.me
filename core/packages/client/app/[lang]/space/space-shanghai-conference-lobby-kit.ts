import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { both, pi, studio } from './space-bund-regent-interiors-kit';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { cx, cz, floor, heading, origin, reception } from './space-shanghai-conference-lobby-plan';
import plan from './space-shanghai-convention-plan.json';
import type { Vec3 } from './space-state';

export { both, pi };
export type Mat = THREE.Material;
export type Hotel = ReturnType<typeof riversideKit>;
export function riversideKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Oriental Riverside lobby', plan.anchor as Point, lots, material);
  const k = studio(site);
  const { m, add, place, strip, span } = k;
  const surface = (name: string, color: number, role: Parameters<typeof regentFinish>[1],
      metal = .035, rough = .43, light = .46) => regentFinish(site.finish(name, color, metal, rough, light), role);
  m.shell = peaceInteriorFinish(site.finish('Cream limestone', 0xe9d8c8, .026, .34, .058), 'marble');
  m.shale = peaceInteriorFinish(site.finish('Smoky Emperador floor', 0x63524d, .129, .167, .049), 'marble');
  m.wenge = surface('Brushed charcoal', 0x343139, 'soot', .28, .26, .34);
  m.walnut = surface('Coffee oak', 0x765345, 'walnut', .035, .356, .37);
  m.oak = surface('Warm oak', 0xb68762, 'oak', .026, .43, .51);
  m.jade = surface('Jade skyline', 0x29978b, 'jade', .25, .21, .43);
  m.aqua = peaceInteriorFinish(site.finish('Lake glass', 0x2393ab, .084, .22, .068), 'opal');
  m.tea = surface('South bank green', 0x176572, 'metal', .35, .26, .43);
  m.grey = surface('Sage flannel', 0x989781, 'linen', .01, .86, .41);
  m.olive = surface('Olive velvet', 0x66674b, 'velvet', .008, .75, .39);
  m.ochre = surface('Mandarin upholstery', 0xe07929, 'velvet', .01, .68, .37);
  m.garnet = surface('Winter blossom', 0xb80e28, 'solid', .038, .59, .47);
  m.glow = surface('Silk cove', 0xffce85, 'shade', .034, .54, .11);
  m.wick = surface('Porcelain diffusers', 0xffdfae, 'wick', .038, .39, .08);
  m.silver = surface('Nickel', 0xd4d1ca, 'metal', .53, .18, .39);
  m.gold = surface('Satin gold', 0xdcb47a, 'metal', .54, .295, .43);
  m.maple = peaceInteriorFinish(site.finish('Honey onyx', 0xc79969, .074, .255, .048), 'marble');
  m.bronze = peaceInteriorFinish(site.finish('Coffee marble', 0x332b2b, .143, .191, .027), 'marble');
  m.smoke = surface('Amber lamp', 0xffb34a, 'wick', .031, .291, .142);
  m.leaf = surface('Parlour palm', 0x55733b, 'solid', .02, .83, .37);
  const contacts: [number,number,number,number][] = [];
  const mark = (x: number, z: number, reach = .76, strength = .46) => contacts.push([x,z,reach,strength]);
  // A mat, pier or balustrade is one prism. The larger light-receiving
  // surfaces get their grid on the visible side alone.
  function box(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number) {
    add(mat, new THREE.BoxGeometry(w, h, d), x, y, z);
  }
  function panel(mat: Mat, x: number, y: number, z: number, width: number, height: number, pitch = Infinity) {
    add(mat, new THREE.PlaneGeometry(width, height,
      Math.max(1, Math.ceil(width / pitch)), Math.max(1, Math.ceil(height / pitch))), x, y, z);
  }
  function tile(mat: Mat, x: number, y: number, z: number, width: number, depth: number, pitch = Infinity, down = false) {
    const geo = new THREE.PlaneGeometry(width, depth, Math.max(1, Math.ceil(width / pitch)), Math.max(1, Math.ceil(depth / pitch)));
    add(mat, geo.rotateX((down ? 1 : -1) * pi / 2), x, y, z);
  }
  function cylinder(mat: Mat, x: number, y: number, z: number, r: number, height: number,
                    top = r, n = 16, sideOnly = false) {
    add(mat, new THREE.CylinderGeometry(top, r, height, n, 1, sideOnly), x, y, z);
  }
  function orb(mat: Mat, x: number, y: number, z: number, a: number, b = a, c = a, detail = 0) {
    const geo = new THREE.IcosahedronGeometry(1, detail);
    if (!detail) geo.setAttribute('normal', geo.getAttribute('position').clone());
    add(mat, geo.scale(a, b, c), x, y, z);
  }
  function bar(mat: Mat, a: Vec3, b: Vec3, w: number, depth = w) {
    k.rod(mat, a, b, w, depth, false);
  }
  function text(mat: Mat, label: string, x: number, y: number, z: number, w: number, h: number) {
    for (const c of label) if (!font.data.glyphs[c]) throw Error('Missing hotel letter ' + c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(label, 1), 2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    add(mat, geo.center().scale(w / size.x, h / size.y, 1), x, y, z);
  }
  function trim(mat: Mat, x: number, y: number, z: number, width: number, depth: number, t: number, h: number) {
    for (const s of both) {
      box(mat,x,y,z + s * depth/2,width + t,h,t);
      box(mat,x + s * width/2,y,z,t,h,depth - t);
    }
  }
  function wall(a: Point, b: Point, height: number, mat: Mat = m.shell, lower = -.02) {
    span(a, b, width => {
      box(mat, 0, (lower + height) / 2, 0, width + .036, height - lower, .18);
      if (lower <= 0) {
        box(m.wenge, 0, .085, 0, width, .17, .22);
        box(m.gold, 0, .176, 0, width, .016, .231);
      }
    });
  }
  // Keep light pools and diffuse contact in UV0 as expected by the shared
  // room shader. The west glazing and ceiling slots retain different falloffs.
  function complete() {
    const group = site.group();
    const clamp = THREE.MathUtils.clamp;
    for (const obj of group.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const { position: p, normal: n, uv } = obj.geometry.attributes;
      if (!obj.material.transparent) for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i);
        const west = clamp((Math.hypot(x - cx, z - cz) - 6) / 10, 0, 1) * clamp((cx - x + 4) / 7, 0, 1);
        const high = y > 5, hall = x > 36.8;
        let ao = clamp(.795 + .1 * ny + .1 * west + .09 * Math.min(1, y * 4), .38, 1);
        if (y < .045 && ny > .8) {
          let occluded = 0;
          for (const [a,b,r,gain] of contacts) {
            if (Math.abs(a-x) > r*1.65 || Math.abs(b-z) > r*1.65) continue;
            const d = ((x-a)**2+(z-b)**2)/(r*r);
            occluded = Math.max(occluded, gain / (1 + 2.8 * d * d));
          }
          ao *= 1 - occluded;
          if (x<37 && x>3) ao*=.63 + .362 * clamp(Math.min(Math.abs(z+40.89),Math.abs(z+18.2)),0,1);
        }
        let light = hall ? .052 : .103;
        if (high) {
          const run = (y - 6.32) % 3.52;
          light = .049 + .234 * Math.exp(-(((run - 1.77) / .96) ** 2));
        } else if (hall) {
          light += .17 * Math.exp(-(((z + 44.97) / 1.79) ** 2)) + .127 * Math.exp(-(((x-54) / 1.56) ** 2));
        } else {
          light += .047 * Math.exp(-(((z - reception) / 3.68) ** 2));
        }
        if (hall && ny>.85 && y<.065) {
          const line = (x-46.56)/3.8;
          const ceiling = Math.exp(-39 * (Math.abs(line)-1)**2);
          const slot = Math.exp(-22 * (z + 36.38)**2);
          light += .16 * (slot + ceiling) + .158 * Math.exp(-((x-46.56)**2 + (z+39.35)**2) / 3.87);
        }
        // Pick up the downlights over the oak frieze and the gloss floor
        // between the two rows of seats, with no reflected scenery baked in.
        if (!hall && x > 5 && ny > .7 && y < .04) {
          const dx = Math.cos((x-5.927)*Math.PI/5.213);
          const dz = (Math.abs(z-reception)-4.35)/1.91;
          light += .229 * Math.exp(-7.23*dx*dx-dz*dz);
        }
        if (high && obj.material === m.walnut) ao *= .78;
        const cove = y > 3.42 && y < 5.05 ? .127 * Math.max(0, -ny) : 0;
        if (obj.material === m.plaster) {
          light += .138 * Math.abs(Math.sin((x - 46.56)*.83)) * clamp(y-3.4,0,1);
        }
        uv.setXY(i, ao * uv.getX(i), Math.min(.68, light + cove) * ao);
      }
      obj.geometry.rotateY(-heading).translate(origin[0], floor, origin[1]);
      obj.geometry.computeBoundingSphere();
    }
    return group;
  }
  return { ...k, m, place, span, strip, box, tile, cylinder, orb, bar, text, trim, panel, wall, mark, complete };
}
