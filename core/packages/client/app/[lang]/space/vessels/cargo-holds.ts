import * as THREE from 'three';
import { sides } from './antonis-fittings';
import { type Bay, bays, deckUnder, noiseGenerator, pitch, Plating } from './cargo-geometry';
import { halfBeam, section } from './hull-lines';
import { box, mesh, type ShipKit, type XYZ } from './kit';

const floorY = -6.55;
const hopperY = -2.25;
const wingY = 4.3;
const endZ = pitch / 2 - .22;
const stations = 18;

// Hopper and topside tanks follow the shell, especially at the fine entrance
// to the first hold. The same chine offsets constrain the trimmed cargo.
function widths(z:number) {
  const line = section('antonis', z);
  const hip = halfBeam('antonis', line, hopperY) - .83;
  const floor = Math.min(hip - 3.2, halfBeam('antonis', line, floorY - .9) - .58);
  const shoulder = halfBeam('antonis', line, wingY) - .83;
  return { floor, hip, shoulder };
}

function outline(b:Bay, z:number, outer:boolean):XYZ[] {
  const { floor, hip, shoulder } = widths(z);
  const t = outer ? .15 : 0;
  const lip = b.halfWidth + .08 + t;
  const y = floorY - (outer ? .4 : 0);
  return [
    [-lip, deckUnder, z], [-shoulder - t, wingY, z], [-hip - t, hopperY, z], [-floor - t, y, z],
    [floor + t, y, z], [hip + t, hopperY, z], [shoulder + t, wingY, z], [lip, deckUnder, z],
  ];
}

function holdShell(b:Bay) {
  const skin = new Plating();
  let previous:XYZ[] | undefined;
  for (let i = 0; i <= stations; i++) {
    const t = 2 * i / stations - 1;
    const outer = outline(b, b.z + (endZ + .18) * t, true);
    const inner = outline(b, b.z + endZ * t, false);
    const span = [...outer, ...inner.slice().reverse()];
    if (previous) skin.band(previous, span);
    if (i === 0 || i === stations) {
      skin.end(outer, i === 0);
      skin.end(inner, i === stations);
      if (i === 0) skin.face(inner[0], inner[7], outer[7], outer[0]);
      else skin.face(outer[0], outer[7], inner[7], inner[0]);
    }
    previous = span;
  }
  return skin.geometry();
}

// One seamless 3.2 m patch shared by all seven holds. Jittered cells,
// dark fissures and a bump channel give depth to the smaller coke fragments
// while the heaps themselves keep their actual silhouette in the geometry.
function cokeMaterial(kit:ShipKit) {
  const size = 256, cells = 32;
  const noise = noiseGenerator(1989);
  const rocks = Array.from({ length:cells * cells }, () => ({
    x:.1 + noise() * .8, y:.1 + noise() * .8, tone:.58 + noise() * .38,
  }));
  const data = new Uint8Array(size * size * 4);
  let i = 0;
  for (let j = 0; j < size; j++) {
    for (let k = 0; k < size; k++) {
      const u = k * cells / size, v = j * cells / size;
      let near = Infinity, next = Infinity, shade = 0;
      for (let row = Math.floor(v) - 1; row <= Math.floor(v) + 1; row++) {
        for (let col = Math.floor(u) - 1; col <= Math.floor(u) + 1; col++) {
          const rock = rocks[((row + cells) % cells) * cells + (col + cells) % cells];
          const dx = col + rock.x - u, dy = row + rock.y - v;
          const r = dx * dx + dy * dy;
          if (r < near) {
            next = near;
            near = r;
            shade = rock.tone + .22 * dx - .19 * dy;
          } else if (r < next) next = r;
        }
      }
      const fissure = .38 + .62 * Math.min(1, (next - near) * 5.7);
      const luma = Math.min(255, Math.max(0, 255 * shade * fissure + 31 * (noise() - .5)));
      data[i++] = luma;
      data[i++] = luma;
      data[i++] = luma;
      data[i++] = 255;
    }
  }
  const map = new THREE.DataTexture(data, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  const coke = kit.paint(0x42444a, .94, .02).clone();
  coke.vertexColors = true;
  coke.map = coke.bumpMap = map;
  coke.bumpScale = .024;
  return coke;
}

// Grey, broken coke as reported on the Longwu voyage. Material and trim
// are illustrative: the press and the pilot's memoir disagree on tonnage.
// https://news.sina.com.cn/money/9907/070846.html
// https://www.cnss.com.cn/html/cnss/editor/article/2017/bda50928f421be1528168205bcf9797b.html
function coke(b:Bay) {
  const heap = new Plating();
  const rows:XYZ[][] = [];
  const columns = 24;
  const noise = noiseGenerator(367 * b.number);
  for (let i = 0; i <= stations; i++) {
    const v = 2 * i / stations - 1;
    const z = b.z + (endZ - .42) * v;
    const { floor, hip, shoulder } = widths(z);
    const toe = floor - .28;
    const row:XYZ[] = [
      [-toe, floorY + .02, z], [toe, floorY + .02, z], [hip - .27, hopperY, z],
    ];
    for (let j = 0; j <= columns; j++) {
      const u = 1 - 2 * j / columns;
      const ridge = .11 * Math.sin(5 * v + b.number);
      const angle = Math.hypot(u - ridge, Math.abs(v) - .36);
      const edge = 2.3 + .17 * Math.sin(b.number);
      const y = edge + 4.3 * Math.max(0, 1 - angle) + .38 * (noise() - .5);
      const x = u * (hip - .27 + (shoulder - hip) * (edge - hopperY) / (wingY - hopperY));
      row.push([x, y, z]);
    }
    row.push([.27 - hip, hopperY, z]);
    rows.push(row);
  }
  heap.loft(rows);
  const geo = heap.geometry();
  const position = geo.attributes.position;
  const uv = new THREE.BufferAttribute(new Float32Array(position.count * 2), 2);
  const shades = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < shades.count; i += 3) {
    const value = .78 + noise() * .36;
    for (let j = i; j < i + 3; j++) {
      shades.setXYZ(j, value, value, value);
      const h = position.getY(j);
      uv.setXY(j, (position.getX(j) + h * .53) / 3.2, (position.getZ(j) + h * .47) / 3.2);
    }
  }
  geo.setAttribute('uv', uv);
  geo.setAttribute('color', shades);
  return geo;
}

function buildHold(kit:ShipKit, b:Bay) {
  const n = b.number;
  // In the exploded view the bilge keels sit just below -20 m.
  const frame = kit.part(`cargo-hold-${n}`, 'cargo', `${n} 号货舱`, `Hold ${n}`, [0, -31, (n - 4) * 3]);
  const steel = kit.paint(0x705249, .77, .22);
  const ribs = kit.paint(0x56423d, .76, .18);
  const steps = kit.paint(0xbba17d, .7, .24);
  mesh(frame, steel, holdShell(b));

  // Transverse floors below the inner bottom, folded bulkhead stiffeners
  // and a ladder below the separate personnel access cover at the aft end.
  for (let i = -4; i <= 4; i++) {
    const z = b.z + 2.45 * i;
    box(frame, ribs, [0, floorY - .59, z], [2 * widths(z).floor - .4, .4, .12]);
  }
  for (const side of sides) {
    const z = b.z + side * (endZ - .14);
    for (let x = -6; x <= 6; x += 2) {
      box(frame, ribs, [x, 2.03, z], [.75, 14.24, .3]);
    }
    box(frame, steps, [-5 + side * .31, 1.35, b.z + endZ - .44], [.065, 15.64, .08]);
  }
  for (let i = 0; i < 46; i++) {
    box(frame, steps, [-5, floorY + .32 + i * .34, b.z + endZ - .44], [.64, .048, .048]);
  }
  // Bilge gratings remain visible when the cargo part is removed.
  for (const side of sides) {
    const z = b.z + endZ - 1.03;
    const x = side * (widths(z).floor - 1.32);
    box(frame, ribs, [x, floorY + .016, z], [1.16, .032, .83]);
    for (let i = -4; i <= 4; i++) {
      box(frame, steel, [x + i * .12, floorY + .042, z], [.062, .026, .73]);
    }
  }
}

export function buildHolds(kit:ShipKit) {
  // Lift above the separated port shell, whose outboard edge reaches -33 m.
  const cargo = kit.part('cargo-coke', 'cargo', '焦炭', 'Coke cargo', [-33, 18, 0]);
  const fragments = cokeMaterial(kit);
  for (const b of bays) {
    buildHold(kit, b);
    mesh(cargo, fragments, coke(b));
  }
}
