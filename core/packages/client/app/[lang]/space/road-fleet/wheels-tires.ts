import * as THREE from 'three';
import { tau } from '../cybercab/drive-machining';
import { revolve } from '../cybercab/wheels-tread';
import type { RoadKit, specs } from './kit';

export type Axle = (typeof specs)[RoadKit['model']]['axles'][number];
type Section = [number, number][];
const mirror = ([x, r]: [number, number]): [number, number] => [-x, r];
// GitiSport e.GTR2 Pro. Axial fractions and slot spacing estimated from
// https://www.yangwangauto.com/material/yangwang-overseas/middle-east-and-africa/common/u9-xtreme/tec/a3-pc.png
const grooves = [[-.445, .0054], [-.115, .005], [.205, .0043]] as const;
const treadY = (t: number) => 128 * (1 + t / .82);

// Half the distance between bead seats. The steel rims are W16 / W20.
export function bead(k: RoadKit, a: Axle) {
  return k.model === 'u9x' ? .1397 : a.z < 0 ? .2032 : .254;
}

// One relief map per tire size. Markings are molded into the sidewall. The
// upper half of the same map carries the shallow cuts in the semi-slicks.
function rubber(k: RoadKit, size: string) {
  const farm = k.model === 'tractor';
  const m = k.rubber.clone();
  m.roughness = farm ? .75 : .63;
  if (typeof document === 'undefined') return m;
  const canvas = document.createElement('canvas');
  const scale = k.ride ? .5 : 1;
  canvas.width = 2048 * scale;
  canvas.height = 512 * scale;
  const c = canvas.getContext('2d');
  if (!c) return m;
  c.scale(scale, scale);
  c.fillStyle = '#838383';
  c.fillRect(0, 0, 2048, 512);
  if (!k.ride) {
    // Fine mould grain on the walls only. Repeat one tile in the existing
    // height map, leaving the smoother contact band and liner undisturbed.
    const grain = c.createImageData(128, 128);
    let seed = 83;
    for (let i = 0; i < grain.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const shade = 124 + (seed >>> 28);
      grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = shade;
      grain.data[i + 3] = 255;
    }
    for (let x = 0; x < 2048; x += 128) {
      c.putImageData(grain, x, 256);
      c.putImageData(grain, x, 384, 0, 0, 128, 120);
    }
  }
  c.translate(0, 256);
  c.fillStyle = '#bcbcbc';
  for (const y of [32, 36, 60, 172, 178, 220]) c.fillRect(0, y, 2048, 2);
  c.fillStyle = '#a2a2a2';
  c.beginPath();
  for (let i = 0; i < 512; i++) {
    c.fillRect(4 * i, 184, 1.5, 23);
    if (!k.ride && i % 16 > 4) {
      const x = 4 * i;
      c.moveTo(x, 43); c.lineTo(x + 2, 43);
      c.lineTo(x - 3, 55); c.lineTo(x - 5, 55);
    }
  }
  c.fill();
  for (let i = 0; i < 32; i++) {
    const x = i * 64;
    c.beginPath();
    c.moveTo(x + 12, 40); c.lineTo(x + 7, 56); c.lineTo(x + 17, 56); c.fill();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const labels = farm
    ? ['Mitas', size, 'AC 65', 'RADIAL', 'Mitas', size, 'AC 65', 'TUBELESS']
    : ['Giti', size, 'GitiSport', 'e.GTR2 PRO', 'Giti', size, 'GitiSport', 'e.GTR2 PRO'];
  for (const [i, label] of labels.entries()) {
    const x = i * 256 + 128;
    const height = i % 2 ? 31 : farm ? 66 : 56;
    c.font = 'italic 900 ' + height + 'px sans-serif';
    c.fillStyle = '#404040'; c.fillText(label, x + 1, 122, 233);
    c.fillStyle = '#f3f3f3'; c.fillText(label, x, 119, 233);
  }
  if (!farm) {
    c.translate(0, -256);
    c.lineCap = 'round';
    // Shadow the channel floors even on the low-poly V sections. The
    // shoulder cuts stop short of the two uninterrupted centre ribs.
    c.fillStyle = '#404040';
    for (const [t] of grooves) {
      const w = t > 0 ? 4 : 6;
      c.fillRect(0, treadY(t) - w / 2, 2048, w);
    }
    for (const [count, y, tip] of [[40, 253, 193], [52, 3, 39]]) {
      c.beginPath();
      for (let i = 0; i < count; i++) {
        const x = 2048 * (i + .5) / count + 2 * Math.sin(7 * tau * i / count);
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 1, (y + tip) / 2, x + 6, tip);
      }
      c.strokeStyle = '#aaaaaa'; c.lineWidth = 4; c.stroke();
      c.strokeStyle = '#292929'; c.lineWidth = 3; c.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  m.color.multiplyScalar(2.34);
  m.map = m.bumpMap = map;
  m.bumpScale = farm ? .005 : .0018;
  return m;
}

// Start and end at the inboard shoulder. That puts the UV seam between the
// full-width tread and the mirrored sidewall stamps, outside the contact area.
function carcass(k: RoadKit, a: Axle) {
  const farm = k.model === 'tractor', h = a.width / 2, b = bead(k, a);
  // Compensate for the chord sag as the contact patch rolls from one
  // polygon to the next. Tractor contact is carried by the lugs below.
  const rim = a.rim, r = a.radius + (farm ? 0 : k.ride ? .00075 : .00015);
  const crown = r - (farm ? .10 * h * 2 : 0);
  const wall: Section = k.ride
    ? [[b, rim], [.96 * h, rim + .19 * (r - rim)], [h, rim + .48 * (r - rim)],
      [.96 * h, crown - .1 * h], [.82 * h, crown - .017 * h]]
    : [[b - .012, rim], [b + .008, rim + .008], [b + .013, rim + .018],
      [.955 * h, rim + .23 * (r - rim)], [.995 * h, rim + .39 * (r - rim)],
      [h, rim + .50 * (r - rim)], [.992 * h, rim + .62 * (r - rim)],
      [.97 * h, crown - .146 * h], [.941 * h, crown - .077 * h],
      [.886 * h, crown - .036 * h], [.82 * h, crown - .017 * h]];
  const tread: Section = [[-.82 * h, crown - .017 * h]];
  if (!farm) {
    // Three inset circumferential channels leave a wider, almost slick
    // outboard shoulder. The gutter bottom is part of the section.
    for (const [t, depth] of grooves) {
      const x = h * t, y = r - .003 * t * t;
      if (k.ride) tread.push([x - .006, y], [x, y - depth], [x + .006, y]);
      else tread.push([x - .006, y], [x - .004, y - .0008], [x - .003, y - depth],
          [x + .003, y - depth], [x + .004, y - .0008], [x + .006, y]);
    }
  } else {
    tread.push([0, crown]);
  }
  tread.push([.82 * h, crown - .017 * h]);
  const liner: Section = k.ride ? [] : [
    [b - .012, rim], [b - .026, rim], [b - .026, rim + .012],
    [h * .88, rim + .34 * (r - rim)], [h * .91, crown - h * .21],
    [.78 * h, crown - h * .10], [.48 * h, crown - h * .075],
  ];
  const profile = [...tread, ...wall.slice(0, -1).reverse()];
  const inner = profile.length;
  if (liner.length) profile.push(...liner.slice(1), [0, crown - h * .074], ...liner.slice(1).reverse().map(mirror));
  const farWall = profile.length;
  profile.push(...wall.map(mirror));
  const g = revolve(profile, k.ride ? farm ? 28 : 40 : 80);
  const { position, normal, uv } = g.attributes;
  if (k.ride && g.index) {
    // With the liner omitted, leave the space between the beads open. Each
    // meridian segment of the lathe contributes one quad (six indices).
    const visible = g.index.array.filter((_, i) => Math.floor(i / 6) % (profile.length - 1) !== inner - 1);
    g.setIndex(new THREE.BufferAttribute(visible, 1));
  }
  for (let i = 0; i < uv.count; i++) {
    const j = i % profile.length, [x, y] = profile[j];
    const u = 1 - uv.getX(i);
    if (!j || j === profile.length - 1) {
      // Keep the highlight continuous across both copies of the UV seam.
      const opposite = i - j + tread.length - 1;
      normal.setXYZ(i, -normal.getX(opposite), normal.getY(opposite), normal.getZ(opposite));
    }
    if (j < tread.length) {
      uv.setXY(i, u, 1 - treadY(x / h) / 512);
      // Move both lips and the floor together. Their UVs stay registered.
      if (!farm && Math.abs(x - h * grooves[2][0]) < .007) {
        position.setX(i, x + .003 * Math.sin(10 * tau * u));
      }
    } else if (j >= inner && j < farWall) uv.setXY(i, u, .007);
    else uv.setXY(i, x > 0 ? u : 1 - u, .5 * (y - rim) / (crown - rim));
  }
  return g;
}

export const lugRows = (a: Axle) => a.z < 0 ? 20 : 23;

// Mitas AC 65 lug shape: https://www.terraintyres.co.uk/user/products/large/ac65.jpg
// Stagger each row by half a pitch. At the top of the tire the point of
// each chevron leads in -Z. The same geometry thus rolls forward on both
// sides. The lugs blend into the tire shoulder instead of stopping square.
function chevrons(a: Axle, ride: boolean) {
  const h = a.width / 2, r = a.radius;
  const rows = lugRows(a), exposure: number[] = [];
  const positions: number[] = [], indices: number[] = [];
  // Axial fraction, tip recession and angular sweep in half-width units.
  const path = ride
    ? [[-.04, -.002, 0], [.54, -.001, .495], [.965, .16, .71]]
    : [[-.046, .008, 0], [.05, -.003, .099], [.33, -.002, .37],
      [.64, .004, .57], [.84, .043, .683], [.946, .128, .736], [.994, .29, .749]];
  const edges = ride
    ? [[-1.24, 0], [-1, 1], [1, 1], [1.24, 0]]
    : [[-1.34, 0], [-1, .88], [-.78, 1], [.78, 1], [1, .88], [1.34, 0]];
  for (const side of [-1, 1]) for (let i = 0; i < rows; i++) {
    const phi = tau * (i + (side > 0 ? .5 : 0)) / rows;
    const point = (p: number, e: number) => {
      const [t, drop, sweep] = path[p], [w, depth] = edges[e];
      const half = (.128 + .025 * t) * (p === 0 ? .92 : p === path.length - 1 ? .76 : 1);
      const theta = phi + (sweep + w * half) * h / r;
      const rho = r - h * (drop + (1 - depth) * .228);
      // Spread each crest to the mid-gap on either side. The axial path,
      // chevron direction and crown radius stay fixed in both directions.
      if (ride) exposure.push(Math.sign(w) * Math.PI / rows - w * half * h / r,
        -1, p === path.length - 1 ? side * .38 : 0);
      const n = positions.length / 3;
      // Keep the foot of the outer buttress inside the rounded sidewall.
      const foot = p === path.length - 1 && !depth ? t - .014 : t;
      positions.push(side * h * foot, rho * Math.cos(theta), rho * Math.sin(theta));
      return n;
    };
    const tri = (x: number, y: number, z: number) => {
      if (side > 0) indices.push(x, y, z);
      else indices.push(x, z, y);
    };
    // Each chamfer has its own normal. The faces share normals along the
    // curved length of the cleat, keeping the broad working surface smooth.
    for (let e = 0; e < edges.length - 1; e++) {
      for (let p = 0; p < path.length; p++) {
        const n = point(p, e);
        point(p, e + 1);
        if (!p) continue;
        tri(n - 2, n - 1, n); tri(n, n - 1, n + 1);
      }
    }
    for (const p of [0, path.length - 1]) {
      const n = point(p, 0);
      for (let e = 1; e < edges.length; e++) {
        const v = point(p, e);
        if (e > 1) {
          if (p) tri(n, v - 1, v);
          else tri(n, v, v - 1);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  if (ride) geo.setAttribute('wheelSweep', new THREE.Float32BufferAttribute(exposure, 3));
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function tire(k: RoadKit, a: Axle) {
  const group = new THREE.Group();
  // Tire combinations: Giti U9X OE and Mitas wide-radial fitment on 6R 185.
  // https://www.giti.com/oem/yangwang-u9x-giti
  // https://www.maskinteknik.dk/maskiner/komplette-hjul/john-deere--d773160DE-E05C-4E0F-84F6-C5C6725A3143
  const size = k.model === 'u9x' ? '325/35 ZR20 (112Y)' : a.z < 0 ? '540/65 R28' : '650/65 R38';
  const wall = new THREE.Mesh(carcass(k, a), rubber(k, size));
  wall.name = size;
  group.add(wall);
  if (k.model === 'tractor') {
    const lugs = new THREE.Mesh(chevrons(a, k.ride), k.rubber);
    lugs.name = 'Staggered traction lugs';
    group.add(lugs);
  }
  return group;
}
