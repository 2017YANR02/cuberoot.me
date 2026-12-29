import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Recipe } from './arcade.ts';
import { createSip, handleAngle } from './coffee-sip.ts';

// Millimetres relative to the countertop, with the brew head on the centre line.
// The counter faces the corridor (+Z). All moving parts pivot in this same frame.
type XYZ = [number, number, number];
type Section = [radius: number, height: number];
const pi = Math.PI;
const red = 0xc42d25,
  redEdge = 0x831d18,
  brass = 0xefbb6a,
  silver = 0xd3dada;
const dark = 0x26252a,
  wood = 0x753823,
  milk = 0xfff7e5;
const yAxis = new THREE.Vector3(0, 1, 0);
const turn = new THREE.Quaternion();

function profile(points: Section[], sides = 36) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    sides
  );
}

function block(w: number, h: number, d: number, bevel = 0) {
  return bevel ? new RoundedBoxGeometry(w, h, d, bevel > 5 ? 2 : 1, bevel) : new THREE.BoxGeometry(w, h, d);
}

// Reuse one low-poly oval extrusion per set of flutes instead of tessellating
// hundreds of rounded boxes. Rotate the extrusion onto Z for the cup racks.
function rib(width: number, length: number, depth: number) {
  return new THREE.CylinderGeometry(1, 1, 1, 8).scale(width / 2, length, depth / 2);
}

// Batch by finish, not by part. Louvres, seams and even the individual beans
// are baked into indexed geometry once, with no Object3D traversal per detail.
class Batch {
  private xyz: number[] = [];
  private normals: number[] = [];
  private rgb: number[] = [];
  private triangles: number[] = [];
  private color = new THREE.Color();

  add(color: number, geometry: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
    const { position, normal, color: tint } = geometry.attributes;
    const base = this.xyz.length / 3;
    const c = this.color.setHex(color);
    for (let i = 0; i < position.count; i++) {
      this.xyz.push(position.getX(i) + x, position.getY(i) + y, position.getZ(i) + z);
      this.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (tint) this.rgb.push(c.r * tint.getX(i), c.g * tint.getY(i), c.b * tint.getZ(i));
      else this.rgb.push(c.r, c.g, c.b);
    }
    const index = geometry.index;
    for (let i = 0; i < (index?.count ?? position.count); i++) this.triangles.push(base + (index ? index.getX(i) : i));
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0) {
    this.add(color, block(w, h, d, bevel), x, y, z);
  }

  lathe(color: number, x: number, y: number, z: number, points: Section[], sides?: number) {
    this.add(color, profile(points, sides), x, y, z);
  }

  front(color: number, x: number, y: number, z: number, points: Section[]) {
    this.add(color, profile(points, 48).rotateX(pi / 2), x, y, z);
  }

  rod(color: number, a: XYZ, b: XYZ, r: number, r2 = r, n = 12) {
    const axis = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new THREE.CylinderGeometry(r2, r, axis.length(), n);
    this.add(
      color,
      g.applyQuaternion(turn.setFromUnitVectors(yAxis, axis.normalize())),
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2
    );
  }

  curve(color: number, points: XYZ[], r: number, n = 10) {
    const path = new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v)));
    this.add(color, new THREE.TubeGeometry(path, points.length * 4, r, n));
  }

  mesh(parent: THREE.Group, material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.rgb, 3));
    g.setIndex(this.triangles);
    material.vertexColors = true;
    const m = new THREE.Mesh(g, material);
    parent.add(m);
    return m;
  }
}

// A small, local reflection map gives chrome the alternating bright window
// and dark counter bands even in the compact room.
function reflections() {
  const w = 256,
    h = 128,
    data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const u = (i % w) / w,
      v = Math.floor(i / w) / h;
    const sun = Math.abs(Math.sin(u * 5 * pi + 0.2)) < 0.29;
    const sky = v > 0.61 ? 185 : v > 0.5 ? 35 : v > 0.32 ? 86 : 24;
    const lamp = (v > 0.71 && v < 0.79) || (v > 0.425 && v < 0.453);
    const value = lamp || (sun && v > 0.29 && v < 0.72) ? 254 : sky;
    data.set(
      [value, Math.round(value * (v > 0.5 ? 0.99 : 0.85)), Math.round(value * (v > 0.5 ? 0.96 : 0.68)), 255],
      i * 4
    );
  }
  const texture = new THREE.DataTexture(data, w, h);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

function drawing(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function counter(parent: THREE.Group, matte: Batch, metal: Batch, rand: () => number) {
  const x = 220;
  matte.box(0x382722, x, -855, 0, 1360, 110, 390, 6);
  matte.box(0x6a3b29, x, -431, 0, 1416, 790, 400, 12);
  metal.box(brass, x, -795, 197, 1404, 10, 10, 2);
  const flute = rib(24, 748, 22);
  for (let i = 0; i < 52; i++) {
    const sx = x - 688.5 + i * 27;
    matte.add(i % 3 === 0 ? 0x965431 : 0x86462d, flute, sx, -413, 200);
  }
  for (const dx of [-480, 0, 480]) {
    matte.box(0x573222, x + dx, -154, 210, 454, 170, 14, 5);
    matte.box(0xa9613b, x + dx, -154, 219, 446, 162, 10, 4);
    for (const s of [-1, 1]) metal.rod(brass, [x + dx + s * 64, -140, 222], [x + dx + s * 64, -140, 241], 6);
    metal.rod(brass, [x + dx - 76, -140, 242], [x + dx + 76, -140, 242], 6);
  }
  matte.box(0xd59e67, x, -21, 0, 1460, 40, 500, 8);
  metal.box(brass, x, -33, 0, 1461, 4, 501, 1.9);
  const map = drawing(1536, 512, (c) => {
    c.fillStyle = '#d59e67';
    c.fillRect(0, 0, 1536, 512);
    for (let i = 0; i < 830; i++) {
      c.strokeStyle = i % 2 ? '#66302216' : '#ffe6b91f';
      const y = rand() * 514,
        start = rand() * 1840 - 420;
      c.lineWidth = 0.4 + rand() * 1.4;
      c.beginPath();
      c.moveTo(start, y);
      c.bezierCurveTo(start + 224, y - rand() * 6, start + 350, y + rand() * 5, start + 590, y);
      c.stroke();
    }
    for (let i = 1; i < 5; i++) {
      c.fillStyle = '#52281936';
      c.fillRect(0, 102 * i, 1536, 1.3);
      c.fillStyle = '#fff7cc54';
      c.fillRect(0, 102 * i + 1.3, 1536, 1);
    }
  });
  const surface = new THREE.Mesh(block(1456, 4, 496), new THREE.MeshStandardMaterial({ map, roughness: 0.51 }));
  surface.position.set(x, -2, 0);
  surface.receiveShadow = true;
  parent.add(surface);
}

const lining: Section[] = [
  [47, 79],
  [46, 58],
  [43, 39],
  [35, 20],
  [23, 14],
];

function liquidRadius(y: number) {
  for (let i = 1; i < lining.length; i++) {
    const [r, h] = lining[i],
      [next, top] = lining[i - 1];
    if (y >= h) return THREE.MathUtils.lerp(r, next, (y - h) / (top - h));
  }
  return 0;
}

function cup(matte: Batch, metal: Batch, x: number, y: number, z: number, size: number, facing: number) {
  const body: Section[] = [
    [0, 0],
    [30, 0],
    [32, 2],
    [32, 5],
    [37, 9],
    [43, 20],
    [49, 38],
    [52, 62],
    [53, 78],
    [52, 81],
    [50, 82],
    [48, 81],
    ...lining,
    [0, 14],
  ];
  matte.add(milk, profile(body, 48).scale(size, size, size), x, y, z);
  const handle = [
    [50, 62],
    [65, 68],
    [78, 59],
    [70, 36],
    [40, 24],
  ];
  matte.curve(
    milk,
    handle.map(([u, v]) => [x + Math.cos(facing) * u * size, y + v * size, z + Math.sin(facing) * u * size]),
    6 * size
  );
  metal.add(
    brass,
    profile(
      [
        [52.82, 73],
        [53.1, 75],
      ],
      48
    ).scale(size, size, size),
    x,
    y,
    z
  );
}

function machine(matte: Batch, enamel: Batch, metal: Batch, warm: Batch) {
  for (const x of [-185, 185]) {
    for (const z of [-153, 156])
      matte.lathe(
        dark,
        x,
        0,
        z,
        [
          [0, 0],
          [23, 0],
          [25, 6],
          [24, 22],
        ],
        20
      );
  }
  enamel.box(redEdge, 0, 20, 0, 464, 23, 414, 10);
  enamel.box(red, 0, 39, 0, 476, 45, 424, 18);
  metal.box(brass, 0, 57, 0, 463, 7, 414, 3);
  matte.box(dark, 0, 60, 109, 434, 9, 166, 4);
  const drain = rib(7, 152, 4).rotateX(pi / 2);
  for (let i = -17; i <= 17; i++) metal.add(0xbec6c6, drain, i * 12, 64, 108);
  // Curved red shoulders frame a brushed-steel backsplash and the drip tray.
  enamel.box(red, 0, 231, -106, 459, 400, 200, 32);
  for (const s of [-1, 1]) {
    enamel.box(red, s * 210, 207, -62, 47, 346, 215, 20);
    metal.box(brass, s * 210, 191, 46, 4, 206, 3, 1);
    metal.box(brass, s * 226, 226, -88, 13, 355, 123, 6);
    for (let j = 0; j < 6; j++) matte.box(redEdge, s * 231, 165 + j * 18, -97, 6, 7, 84, 3);
  }
  metal.box(0x918e82, 0, 179, 0, 388, 228, 32, 12);
  const flute = rib(3, 191, 5);
  for (let j = -17; j <= 17; j++) metal.add(0xc0bdb4, flute, j * 10, 171, 16);
  matte.box(dark, 0, 291, -25, 472, 22, 344, 10);
  warm.box(0xffd37a, 0, 280, 72, 391, 6, 96, 3);
  for (const s of [-1, 1]) warm.box(0xffd37a, s * 128, 285, 146, 130, 4, 4, 1.8);
  enamel.box(red, 0, 363, -23, 480, 153, 376, 36);
  enamel.box(0xe14432, 0, 350, 149, 436, 114, 37, 18);
  metal.box(brass, 0, 300, -22, 474, 13, 369, 6);
  metal.box(brass, 0, 431, -25, 452, 9, 340, 4);
  metal.box(0x938f83, 0, 440, -27, 415, 8, 287, 4);
  const rack = rib(5, 241, 4).rotateX(pi / 2);
  for (let i = -15; i <= 15; i++) metal.add(silver, rack, 12 * i, 444, -27);
  for (const x of [-194, 194]) {
    for (const z of [-157, 96]) metal.rod(brass, [x, 443, z], [x, 479, z], 4);
    metal.rod(brass, [x, 477, -157], [x, 477, 96], 4);
  }
  metal.rod(brass, [-194, 477, -157], [194, 477, -157], 4);
  cup(matte, metal, -100, 446, -70, 0.78, pi);
  cup(matte, metal, 30, 446, -70, 0.78, 0);

  // Group head, portafilter, dual spouts and the angled steam wand.
  metal.lathe(brass, 0, 0, 102, [
    [0, 228],
    [49, 228],
    [50, 237],
    [43, 240],
    [43, 256],
    [62, 258],
    [63, 268],
    [58, 276],
    [58, 288],
    [0, 288],
  ]);
  matte.lathe(dark, 0, 0, 102, [
    [44, 240],
    [45, 244],
    [45, 250],
    [44, 252],
  ]);
  metal.lathe(silver, 0, 0, 102, [
    [0, 213],
    [20, 213],
    [37, 221],
    [48, 229],
    [49, 232],
    [0, 232],
  ]);
  for (const s of [-1, 1]) {
    metal.rod(brass, [12 * s, 219, 118], [12 * s, 200, 118], 6, 4);
    metal.rod(silver, [12 * s, 204, 118], [12 * s, 199, 118], 5);
  }
  metal.rod(silver, [-31, 232, 116], [-82, 226, 149], 11, 13);
  metal.rod(brass, [-77, 226, 146], [-88, 225, 153], 15);
  enamel.rod(wood, [-85, 225, 151], [-183, 214, 214], 14, 19, 24);
  metal.rod(brass, [-177, 215, 210], [-184, 214, 215], 20.5, 20.5, 32);
  enamel.rod(0x4c2218, [-183, 214, 214], [-187, 213, 217], 17.3, 16, 28);
  metal.lathe(brass, 162, 264, 91, [
    [0, -9],
    [15, -7],
    [18, 0],
    [16, 17],
    [0, 28],
  ]);
  metal.curve(
    silver,
    [
      [162, 264, 91],
      [158, 229, 102],
      [137, 182, 146],
      [133, 122, 147],
    ],
    6
  );
  matte.rod(dark, [152, 214, 117], [140, 185, 142], 10);
  metal.rod(brass, [133, 131, 147], [132, 114, 147], 9, 7);
  metal.front(brass, -162, 205, 20, [
    [0, 0],
    [24, 0],
    [26, 21],
    [22, 24],
    [0, 24],
  ]);
  enamel.front(wood, -162, 205, 40, [
    [0, 0],
    [21, 0],
    [23, 29],
    [19, 39],
    [0, 40],
  ]);
  metal.front(brass, -162, 205, 79, [
    [0, 0],
    [12, 0],
    [11, 4],
    [0, 5],
  ]);
}

// Print both dial faces and the 406 insignia in a single high-resolution atlas.
function gauges(parent: THREE.Group, enamel: Batch, metal: Batch) {
  const map = drawing(2048, 512, (c) => {
    for (let i = 0; i < 2; i++) {
      c.save();
      c.translate(i === 0 ? 256 : 1792, 256);
      c.fillStyle = '#fff1cc';
      c.beginPath();
      c.arc(0, 0, 254, 0, 2 * pi);
      c.fill();
      c.lineWidth = 14;
      c.strokeStyle = '#348175';
      c.beginPath();
      c.arc(0, 0, 213, pi * 1.65, pi * 1.94);
      c.stroke();
      c.strokeStyle = '#b43c26';
      c.beginPath();
      c.arc(0, 0, 213, pi * 1.96, pi * 2.22);
      c.stroke();
      c.fillStyle = c.strokeStyle = '#302d2a';
      c.font = 'bold 36px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let j = 0; j <= 30; j++) {
        const a = pi * (0.78 + (1.44 * j) / 30),
          x = Math.cos(a),
          y = Math.sin(a);
        const r = j % 5 ? 188 : 167;
        c.lineWidth = j % 5 ? 4 : 7;
        c.beginPath();
        c.moveTo(r * x, r * y);
        c.lineTo(205 * x, 205 * y);
        c.stroke();
        if (j % 5 === 0) c.fillText(String(i === 0 ? j * 0.4 : j / 10), x * 135, y * 135);
      }
      c.font = 'bold 38px serif';
      c.fillText('bar', 0, 109);
      c.restore();
    }
    c.translate(1024, 256);
    c.fillStyle = '#711c18';
    c.beginPath();
    c.ellipse(0, 0, 449, 231, 0, 0, 2 * pi);
    c.fill();
    c.strokeStyle = '#ffc673';
    c.lineWidth = 12;
    c.stroke();
    c.fillStyle = '#fff5da';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 italic 324px Georgia, serif';
    c.fillText('406', -5, 4);
  });
  const surface = new THREE.BufferGeometry();
  const xyz: number[] = [],
    uv: number[] = [],
    triangles: number[] = [];
  function face(x: number, w: number, h: number, from: number, to: number) {
    const first = xyz.length / 3;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      xyz.push(x + (w * a) / 2, 358 + (h * b) / 2, 184);
      uv.push(a === -1 ? from : to, (1 + b) / 2);
    }
    triangles.push(first, first + 1, first + 2, first + 2, first + 3, first);
  }
  face(-156, 76, 76, 0, 0.25);
  face(0, 156, 86, 0.25, 0.75);
  face(156, 76, 76, 0.75, 1);
  surface.setIndex(triangles);
  surface.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  surface.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  parent.add(new THREE.Mesh(surface, new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 })));
  metal.add(
    brass,
    profile(
      [
        [0, 0],
        [40, 0],
        [47, 5],
        [46, 15],
        [42, 19],
        [0, 19],
      ],
      64
    )
      .scale(1.6, 1, 1)
      .rotateX(pi / 2),
    0,
    358,
    164
  );
  const pointers = [];
  for (const s of [-1, 1]) {
    const x = s * 156;
    for (let j = 0; j < 3; j++) {
      const w = 54 - 9 * j;
      metal.box(brass, (105 - 5 * j - w / 2) * s, 371 - 11 * j, 171, w, 6, 8, 3);
    }
    metal.front(brass, x, 358, 161, [
      [0, 0],
      [47, 0],
      [49, 6],
      [49, 15],
      [46, 23],
      [42, 25],
      [38, 23],
      [37, 18],
    ]);
    enamel.front(dark, x, 358, 180, [
      [36, 1],
      [39, 1],
      [40, 4],
      [38, 6],
      [36, 6],
      [35, 4],
    ]);
    metal.front(brass, x, 358, 186, [
      [0, 0],
      [5, 0],
      [4, 4],
      [0, 5],
    ]);
    const needle = new Batch();
    needle.rod(redEdge, [-10, 0, 0], [28, 0, 0], 2.2, 0.7);
    const p = needle.mesh(parent, new THREE.MeshBasicMaterial());
    p.position.set(x, 358, 185);
    pointers.push(p);
  }
  return pointers;
}

function lever(parent: THREE.Group, metal: Batch) {
  const pivot = new THREE.Group();
  pivot.position.set(246, 357, -29);
  parent.add(pivot);
  metal.rod(brass, [225, 357, -29], [263, 357, -29], 34, 30, 28);
  metal.rod(dark, [263, 357, -29], [269, 357, -29], 22, 22, 20);
  const handle = new Batch();
  handle.lathe(
    brass,
    0,
    0,
    0,
    [
      [0, 14],
      [13, 16],
      [12, 49],
      [9, 51],
      [7, 137],
      [13, 140],
      [14, 148],
      [0, 148],
    ],
    24
  );
  handle.lathe(
    wood,
    0,
    0,
    0,
    [
      [0, 146],
      [13, 146],
      [16, 151],
      [15, 165],
      [19, 184],
      [21, 198],
      [19, 209],
      [13, 215],
      [0, 217],
    ],
    24
  );
  handle.rod(brass, [0, 154, 0], [0, 157, 0], 17.5, 17.5, 28);
  handle.rod(brass, [0, 212, 0], [0, 216, 0], 18.6, 15, 28);
  handle.mesh(pivot, new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.16 }));
  return pivot;
}

function grinder(parent: THREE.Group, matte: Batch, enamel: Batch, metal: Batch, rand: () => number) {
  const x = 410,
    z = -100;
  matte.box(dark, x, 8, -13, 199, 16, 334, 8);
  enamel.box(0x28554f, x, 23, -13, 202, 36, 337, 16);
  metal.box(brass, x, 37, -13, 196, 5, 333, 2);
  enamel.lathe(0x2b6159, x, 38, z, [
    [0, 0],
    [87, 0],
    [88, 10],
    [73, 28],
    [63, 76],
    [63, 111],
    [77, 134],
    [79, 198],
    [76, 215],
    [61, 223],
    [0, 223],
  ]);
  metal.front(brass, x, 216, -47, [
    [0, 0],
    [49, 0],
    [51, 24],
    [44, 34],
    [0, 34],
  ]);
  enamel.front(dark, x, 216, -14, [
    [0, 0],
    [32, 1],
    [34, 13],
    [29, 20],
    [0, 20],
  ]);
  metal.front(brass, x, 216, 6, [
    [0, 0],
    [18, 0],
    [17, 4],
    [0, 4],
  ]);
  metal.box(brass, x, 182, 6, 52, 23, 106, 5);
  metal.lathe(silver, x, 133, 47, [
    [16, 0],
    [17, 6],
    [26, 28],
    [27, 48],
    [0, 50],
  ]);
  metal.lathe(silver, x, 39.5, 54, [
    [0, 0],
    [31, 0],
    [35, 3],
    [44, 69],
    [43, 74],
    [40, 73],
    [32, 9],
    [0, 8],
  ]);
  metal.lathe(brass, x, 261, z, [
    [0, 0],
    [61, 0],
    [67, 5],
    [67, 19],
    [56, 26],
    [0, 26],
  ]);
  for (let j = 0; j < 35; j++) {
    const a = (j * pi * 2) / 35;
    matte.rod(
      0x5a4430,
      [x + 67 * Math.sin(a), 267, z + 67 * Math.cos(a)],
      [x + 67 * Math.sin(a), 276, z + 67 * Math.cos(a)],
      1.3,
      1.3,
      5
    );
  }
  const jar = new THREE.Mesh(
    profile(
      [
        [49, 283],
        [90, 317],
        [90, 422],
        [84, 431],
      ],
      48
    ),
    new THREE.MeshStandardMaterial({
      color: 0xd8f6f7,
      metalness: 0.11,
      roughness: 0.14,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    })
  );
  jar.position.set(x, 0, z);
  parent.add(jar);
  matte.lathe(0x391e18, x, 283, z, [
    [0, 0],
    [44, 0],
    [80, 37],
    [80, 101],
    [54, 107],
    [0, 114],
  ]);
  const bean = new THREE.SphereGeometry(1, 7, 4).scale(8.5, 5.45, 5.6);
  for (let k = 0; k < 8; k++) {
    const r = 83 - Math.max(0, 3 - k) * 10;
    const n = Math.floor((2 * pi * r) / 14);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.47 * (k % 2)) * 2 * pi) / n;
      const b = bean
        .clone()
        .rotateZ((rand() - 0.5) * 1.7)
        .rotateY(a);
      matte.add(
        [0x633220, 0x492419, 0x804328, 0x542618][Math.floor(rand() * 4)],
        b,
        x + r * Math.sin(a),
        293 + k * 12.8 + rand() * 3,
        z + r * Math.cos(a)
      );
    }
  }
  for (let i = 0; i < 87; i++) {
    const angle = i * 2.4,
      r = 8.5 * Math.sqrt(i);
    matte.add(
      i % 3 ? 0x643423 : 0x512319,
      bean.clone().rotateY(rand() * pi),
      x + r * Math.sin(angle),
      399 - r * 0.11 + rand() * 4,
      z + r * Math.cos(angle)
    );
  }
  for (const a of [-0.9, -0.78, 1.2]) {
    metal.rod(
      0xb3bbb5,
      [x + 90 * Math.sin(a), 330, z + 90 * Math.cos(a)],
      [x + 90 * Math.sin(a), 418, z + 90 * Math.cos(a)],
      1.3
    );
  }
  metal.lathe(brass, x, 423, z, [
    [0, 0],
    [91, 0],
    [93, 4],
    [92, 10],
    [0, 10],
  ]);
  enamel.lathe(wood, x, 431, z, [
    [0, 0],
    [92, 0],
    [89, 7],
    [66, 12],
    [21, 17],
    [0, 17],
  ]);
  metal.lathe(brass, x, 446, z, [
    [0, 0],
    [13, 0],
    [15, 11],
    [12, 16],
    [0, 17],
  ]);
}

function plant(matte: Batch, enamel: Batch, metal: Batch, rand: () => number) {
  const x = -380,
    z = -70;
  enamel.lathe(0x326560, x, 0, z, [
    [0, 0],
    [62, 0],
    [64, 8],
    [77, 30],
    [83, 112],
    [87, 121],
    [83, 131],
    [75, 131],
    [73, 117],
  ]);
  metal.lathe(brass, x, 0, z, [
    [84, 117],
    [88, 119],
    [88, 123],
    [87, 125],
  ]);
  matte.lathe(0x32281f, x, 115, z, [
    [0, 0],
    [74, 0],
    [75, 4],
    [0, 7],
  ]);
  for (let i = 0; i < 31; i++) {
    const a = i * 2.4,
      r = 69 * rand();
    matte.add(
      i % 2 ? 0x886749 : 0xba906b,
      new THREE.IcosahedronGeometry(4 + rand() * 3),
      x + r * Math.cos(a),
      121,
      z + r * Math.sin(a)
    );
  }
  for (let j = 0; j < 19; j++) {
    const angle = j * 2.4,
      dx = Math.sin(angle),
      dz = Math.cos(angle);
    const spread = 119 - 4.2 * j,
      h = 170 + 6.4 * j + rand() * 28,
      width = 17 + rand() * 24;
    const length = 73 + rand() * 35;
    matte.rod(
      0x497c47,
      [x + dx * 18, 119, z + dz * 18],
      [x + dx * spread * 0.4, h, z + dz * spread * 0.4],
      2.2,
      1.5,
      6
    );
    const points: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        r = spread * (0.4 + t * 0.6),
        y = h + length * t - (130 - j * 6) * t * t;
      const w = Math.pow(Math.sin(t * pi), 0.67) * width;
      for (const k of [-1, -0.08, 0, 0.08, 1]) {
        points.push(x + dx * r - dz * w * k, y - Math.abs(k) * w * 0.29, z + dz * r + dx * w * k);
        const tint = k === 0 ? 1.9 : (k < 0 ? 0.71 : 1.07) * (0.66 + t * 0.48);
        colors.push(tint, tint, tint);
        if (i && k !== -1) {
          const n = points.length / 3 - 1;
          indices.push(n - 6, n - 1, n, n - 6, n, n - 5);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    matte.add([0x518247, 0x638f3c, 0x265c37, 0x49965c][j % 4], g);
  }
}

function service(matte: Batch, enamel: Batch, metal: Batch) {
  matte.box(wood, 740, 10, -10, 340, 19, 316, 9);
  for (const s of [-1, 1]) {
    matte.box(wood, 740 + 165 * s, 22, -10, 11, 35, 314, 5);
    matte.box(wood, 740, 21, -10 + 151 * s, 333, 29, 13, 5);
  }
  matte.box(0xeae1cb, 740, 22, -10, 309, 6, 285, 3);
  for (const dx of [-119, -106, 109, 122]) matte.box(0x416f80, 740 + dx, 25, -10, 5, 2, 279);
  for (const z of [-83, 47]) cup(matte, metal, 664, 26, z, 0.85, pi * 0.77);
  metal.lathe(0x9ca3a4, 805, 26, -65, [
    [0, 0],
    [43, 0],
    [51, 12],
    [50, 38],
    [39, 103],
    [40, 117],
    [36, 115],
    [36, 95],
    [45, 29],
    [0, 10],
  ]);
  metal.curve(
    silver,
    [
      [843, 130, -65],
      [871, 127, -65],
      [868, 75, -65],
      [853, 61, -65],
    ],
    5
  );
  enamel.box(0x336660, 796, 30, 58, 103, 11, 54, 5);
  for (const z of [46, 68]) {
    metal.rod(silver, [738, 39, z], [824, 39, z], 3);
    metal.add(silver, new THREE.SphereGeometry(1, 16, 8).scale(15, 3, 9), 832, 39, z);
  }
  // The little saucer is on the left of the drain tray, clear of the plant.
  matte.lathe(milk, -374, 0, 116, [
    [0, 0],
    [52, 0],
    [81, 10],
    [84, 15],
    [81, 17],
    [58, 9],
    [0, 7],
  ]);
  for (const s of [-1, 1]) {
    matte.add(0xc77a37, block(86, 16, 31, 7).rotateY(0.36), -374, 16, 116 + 25 * s);
    for (let i = -2; i <= 2; i++) {
      matte.add(0x7b3e24, block(4, 2, 24, 1).rotateY(0.36), -374 + i * 12, 24, 116 + 25 * s - i * 4.5);
    }
  }
}

function shade(parent: THREE.Group) {
  const g = new THREE.BufferGeometry();
  const xyz: number[] = [],
    colors: number[] = [],
    triangles: number[] = [];
  function patch(x: number, y: number, z: number, w: number, d: number, strength: number) {
    const base = xyz.length / 3,
      n = 24;
    for (let r = 0; r < 4; r++) {
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * pi) / n;
        xyz.push(x + (Math.cos(a) * r * w) / 3, y, z + (Math.sin(a) * r * d) / 3);
        colors.push(0.025, 0.013, 0.008, strength * [1, 0.92, 0.43, 0][r]);
        if (r) {
          const start = base + r * n,
            k = start + j,
            next = start + ((j + 1) % n);
          triangles.push(k - n, next, k, k - n, next - n, next);
        }
      }
    }
  }
  patch(220, -909, 0, 918, 358, 0.58);
  patch(0, 0.6, 0, 337, 251, 0.66);
  patch(-380, 0.6, -70, 122, 114, 0.67);
  patch(-374, 0.6, 116, 96, 86, 0.47);
  patch(410, 0.6, -10, 149, 230, 0.61);
  patch(740, 0.6, -10, 221, 207, 0.58);
  patch(0, 66.6, 120, 69, 68, 0.74);
  patch(410, 40, 54, 64, 60, 0.75);
  for (const z of [-83, 47]) patch(664, 26.4, z, 59, 49, 0.57);
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  g.setIndex(triangles);
  parent.add(
    new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
  );
}

function steam(parent: THREE.Group) {
  // Three independent tapering plumes, with soft turbulent curls in XYZ.
  const n = 24,
    sides = 8,
    wisps = 3;
  const g = new THREE.BufferGeometry();
  const pos = new THREE.Float32BufferAttribute(new Float32Array((n + 1) * sides * wisps * 3), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  const indices: number[] = [],
    rgba: number[] = [];
  for (let s = 0; s < wisps; s++) {
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j < sides; j++) {
        const t = i / n;
        const edge = Math.sin((j * 2 * pi) / sides) ** 2;
        rgba.push(1, 0.94, 0.84, Math.sin(Math.pow(t, 0.57) * pi) * (0.04 + 0.96 * edge));
        if (!i) continue;
        const start = (s * (n + 1) + i) * sides;
        const a = start + j,
          b = start + ((j + 1) % sides);
        indices.push(a - sides, a, b, a - sides, b, b - sides);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute('position', pos);
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgba, 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const mist = new THREE.Mesh(g, mat);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 72, 0), 113);
  parent.add(mist);
  return (time: number, strength: number, surface: THREE.Vector3, blow: number) => {
    mist.position.copy(surface);
    mist.position.z += 10;
    mat.opacity = strength;
    for (let s = 0; s < wisps; s++) {
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = 10 * t - time * 3.9 + s * 2.1;
        const x = (s - 1) * (15 + 19 * t) + Math.sin(a) * (3 + 12 * t) - blow * 37 * t * t;
        const z = Math.cos(a * 0.87) * (6 + 10 * t) - blow * 77 * t * t;
        const r = 1.9 + t * 9 + 1.4 * Math.cos(a * 1.66);
        for (let j = 0; j < sides; j++) {
          const angle = (j * 2 * pi) / sides;
          pos.setXYZ(
            (s * (n + 1) + i) * sides + j,
            x + r * Math.cos(angle),
            t * (97 + 13 * s),
            z + r * Math.sin(angle)
          );
        }
      }
    }
    pos.needsUpdate = true;
  };
}

// Dimensions and glazes follow the porcelain in coffee-art.ts. Width and
// height are independent so a mocha is taller, not a scaled-up demitasse.
const cups = {
  espresso: { width: 32 / 46, height: 32 / 42, trim: 0xbe7b32, coffee: '#6a260f' },
  latte: { width: 1, height: 1, trim: 0x31745f, coffee: '#be6d32' },
  mocha: { width: 37 / 46, height: 50 / 42, trim: 0x8a4630, coffee: '#612c1b' },
} satisfies Record<Recipe, { width: number; height: number; trim: number; coffee: string }>;

// Paint each surface once, looking straight down. Perspective comes from
// the moving liquid plane, including when viewed from the side of the bar.
function topping(kind: Recipe) {
  return drawing(256, 256, (c) => {
    c.translate(128, 128);
    const crema = c.createRadialGradient(-12, -16, 35, 0, 0, 128);
    crema.addColorStop(0, cups[kind].coffee);
    crema.addColorStop(0.77, kind === 'latte' ? '#98431a' : '#46160c');
    crema.addColorStop(0.95, '#d27a2b');
    crema.addColorStop(1, '#ffbb57');
    c.fillStyle = crema;
    c.fillRect(-128, -128, 256, 256);
    c.lineCap = 'round';
    c.fillStyle = '#fff8e7';
    if (kind === 'latte') {
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(0, 59 - i * 40);
        c.scale(1 - i * 0.24, 1 - i * 0.21);
        c.fill(new Path2D('M0 26 C-83 21 -116 -61 -75 -49 Q-49 -45 0 0 Q49 -45 75 -49 C116 -61 83 21 0 26'));
        c.restore();
      }
      c.fill(new Path2D('M0 -14 C-82 -70 -27 -100 0 -71 C27 -100 82 -70 0 -14'));
      c.fillRect(-4, -50, 8, 139);
    } else if (kind === 'mocha') {
      c.beginPath();
      c.arc(0, 0, 99, 0, 2 * pi);
      c.fill();
      c.clip();
      c.lineWidth = 10;
      for (const angle of [-pi / 4, pi / 4]) {
        c.save();
        c.rotate(angle);
        c.strokeStyle = angle < 0 ? '#5d2d1e' : '#984524';
        c.beginPath();
        for (let i = -3; i <= 3; i++) {
          c.moveTo(i * 37, -105);
          c.lineTo(i * 37, 105);
        }
        c.stroke();
        c.restore();
      }
    } else {
      c.lineWidth = 12;
      c.strokeStyle = '#f1aa47';
      c.stroke(new Path2D('M-95 -9 C-57 -115 116 -76 82 6 Q62 82 -37 50'));
      c.strokeStyle = '#da7d29';
      c.stroke(new Path2D('M-72 6 Q-33 -42 44 -20'));
      c.fillStyle = '#ffcb6b';
      for (let i = 0; i < 13; i++) {
        c.beginPath();
        c.arc(Math.sin(i) * 99, Math.cos(i) * 86, 3 + (i % 3) * 2, 0, 2 * pi);
        c.fill();
      }
    }
  });
}

function serving(parent: THREE.Group, kind: Recipe, ceramic: THREE.Material, surface: THREE.BufferGeometry) {
  const { width, height, trim, coffee } = cups[kind];
  const plate = new Batch();
  plate.lathe(
    milk,
    0,
    -6,
    0,
    [
      [0, 0],
      [45, 0],
      [70, 5],
      [72, 10],
      [70, 12],
      [45, 6],
      [0, 6],
    ],
    48
  );
  plate.lathe(
    trim,
    0,
    -6,
    0,
    [
      [67, 11.5],
      [64, 10.8],
    ],
    48
  );
  const b = new Batch();
  cup(b, b, 0, 0, 0, 1, handleAngle);
  b.lathe(
    trim,
    0,
    0,
    0,
    [
      [51.4, 55],
      [52, 60],
      [52.3, 62],
    ],
    48
  );
  b.lathe(
    trim,
    0,
    0,
    0,
    [
      [50.6, 49],
      [50.9, 51],
    ],
    48
  );
  if (kind !== 'espresso') {
    b.add(trim, new THREE.SphereGeometry(1, 16, 8).scale(5.4, 7.7, 1.5).rotateZ(0.36).rotateX(0.28), 0, 32, 47);
    b.curve(
      milk,
      [
        [-2, 27, 46.7],
        [1, 32, 48.5],
        [1, 37, 49.3],
      ],
      0.65,
      5
    );
  }
  const holder = b.mesh(parent, ceramic);
  const base = 66 + 6 * height;
  holder.position.set(0, base, 120);
  holder.scale.set(width, height, width);
  const saucer = plate.mesh(parent, ceramic);
  saucer.position.copy(holder.position);
  saucer.scale.copy(holder.scale);
  const material = new THREE.MeshStandardMaterial({ map: topping(kind), roughness: 0.36 });
  const drink = new THREE.Mesh(surface, material);
  drink.position.z = 120;
  parent.add(drink);
  return { holder, saucer, drink, width, height, base, tint: new THREE.Color(coffee) };
}

function extraction(parent: THREE.Group) {
  const ceramic = new THREE.MeshStandardMaterial({ roughness: 0.36 });
  const surface = new THREE.CircleGeometry(1, 48).rotateX(-pi / 2);
  const points = surface.getAttribute('position') as THREE.BufferAttribute;
  const unit = points.array.slice();
  points.setUsage(THREE.DynamicDrawUsage);
  surface.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.3);
  let tilted = false;
  const sip = createSip(parent);
  const menu = {
    espresso: serving(parent, 'espresso', ceramic, surface),
    latte: serving(parent, 'latte', ceramic, surface),
    mocha: serving(parent, 'mocha', ceramic, surface),
  };
  const orders = Object.values(menu);
  const streams = new Batch(),
    drops = new Batch();
  for (const x of [-12, 12]) {
    streams.lathe(
      0xa84d16,
      x,
      0,
      0,
      [
        [0, 0],
        [5, 0],
        [3, 0.02],
        [1.74, 0.045],
        [2.58, 1],
      ],
      12
    );
    streams.lathe(
      0xe89a48,
      x,
      0,
      0,
      [
        [5, 0.002],
        [4.4, 0.014],
        [3.6, 0.018],
      ],
      12
    );
    streams.rod(0xe89a48, [x + 0.47, 0, 1.6], [x + 0.52, 1, 2.31], 0.47, 0.66, 6);
    drops.add(0x884011, new THREE.SphereGeometry(3.2, 12, 8).scale(1, 1.52, 1), x);
  }
  const flow = streams.mesh(parent, new THREE.MeshStandardMaterial({ roughness: 0.19 }));
  const drip = drops.mesh(parent, new THREE.MeshStandardMaterial({ roughness: 0.21 }));
  const mist = steam(parent);
  return (time: number, t: number, kind: Recipe, seconds: number, reduced: boolean) => {
    const order = menu[kind];
    const { holder, drink, width, height, base, tint } = order;
    for (const item of orders) item.holder.visible = item.saucer.visible = item.drink.visible = item === order;
    const consumed = sip(holder, base, seconds, reduced, t >= 0 && t < 1);
    const idle = t < 0;
    const fill = idle ? 1 : THREE.MathUtils.smoothstep(t, 0.13, 0.9);
    const level = 15 + 64 * fill - consumed;
    const tilt = holder.rotation.x;
    const cos = Math.cos(tilt);
    const y = holder.position.y + level * height * cos;
    const radius = width * (liquidRadius(level) + 0.2);
    drink.visible = fill > 0;
    drink.position.set(holder.position.x, y, holder.position.z + level * height * Math.sin(tilt));
    drink.scale.setScalar(radius);
    // Intersect the horizontal surface with the actual flared cup lining.
    // Only the shared rim moves. The painted topping stays on the same UVs.
    if (tilt || tilted) {
      const slope = Math.tan(tilt) / height;
      for (let i = 0; i < points.count; i++) {
        const u = unit[3 * i],
          v = unit[3 * i + 2];
        let r = radius;
        if (tilt) for (let j = 0; j < 3; j++) r = width * (liquidRadius(level + v * r * slope) + 0.2);
        points.setXYZ(i, (u * r) / radius, 0, (v * r) / (radius * cos));
      }
      points.needsUpdate = true;
      tilted = !!tilt;
    }
    drink.rotation.y = (1 - fill) * 0.54;
    // Reveal the topping only as the pour settles. No per-frame texture uploads.
    const reveal = idle ? 1 : THREE.MathUtils.smoothstep(t, 0.858, 1);
    drink.material.color.setScalar(reveal);
    drink.material.emissive.copy(tint).multiplyScalar(0.7 * (1 - reveal));
    const start = THREE.MathUtils.smoothstep(t, 0.08, 0.155);
    const stop = THREE.MathUtils.smoothstep(t, 0.8, 0.865);
    const bottom = 200 - (200.2 - y) * start;
    const length = 200 - (200 - y) * stop - bottom;
    flow.visible = t > 0.08 && t < 0.865 && length > 0.1;
    flow.position.set(0, bottom, 118);
    flow.scale.y = Math.max(0.1, length);
    flow.scale.x = 1 + 0.025 * Math.sin(51 * time);
    flow.scale.z = 0.94 + 0.1 * Math.sin(32 * time);
    const d = (t - 0.865) / 0.051;
    drip.visible = d >= 0 && d <= 1;
    drip.position.set(0, 195 - d * d * (195 - y), 118);
    const blow = reduced
      ? 0
      : THREE.MathUtils.smoothstep(seconds, 1.3, 1.48) - THREE.MathUtils.smoothstep(seconds, 1.65, 1.95);
    mist(time, seconds >= 0 ? 0.21 : idle ? 0.21 : fill * 0.39, drink.position, blow);
  };
}

export function createCafe() {
  const object = new THREE.Group();
  object.position.set(-24.1, 0.91, 3.79);
  object.scale.setScalar(0.001);
  let seed = 406;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const matte = new Batch(),
    enamel = new Batch(),
    metal = new Batch(),
    warm = new Batch();
  counter(object, matte, metal, rand);
  machine(matte, enamel, metal, warm);
  const needles = gauges(object, enamel, metal);
  const arm = lever(object, metal);
  grinder(object, matte, enamel, metal, rand);
  plant(matte, enamel, metal, rand);
  service(matte, enamel, metal);
  shade(object);
  const pour = extraction(object);
  const envMap = reflections();
  const light = new THREE.MeshBasicMaterial();
  const lamp = new THREE.PointLight(0xffb456, 0.025, 0.39);
  lamp.position.set(0, 249, 180);
  object.add(lamp);
  matte.mesh(object, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.73 }));
  enamel.mesh(
    object,
    new THREE.MeshStandardMaterial({ roughness: 0.26, metalness: 0.11, envMap, envMapIntensity: 0.42 })
  );
  metal.mesh(
    object,
    new THREE.MeshStandardMaterial({ roughness: 0.21, metalness: 0.76, envMap, envMapIntensity: 1.22 })
  );
  warm.mesh(object, light);
  function tick(time: number, brew: number, recipe: Recipe = 'latte', seconds = -1, reduced = false) {
    const ramp = (from: number, to: number) => THREE.MathUtils.smoothstep(brew, from, to);
    const pull = ramp(0, 0.13) - ramp(0.8, 0.97);
    const pressure = ramp(0.05, 0.19) - ramp(0.8, 0.94);
    arm.rotation.x = 0.071 + pull * 1.482;
    needles[0].rotation.z = -pi * (0.812 + pressure * (1.06 + 0.009 * Math.sin(time * 35)));
    needles[1].rotation.z = -pi * (1.489 - 0.275 * pressure + 0.012 * Math.sin(time * 2));
    light.color.setScalar(0.76 + pressure * 0.61);
    lamp.intensity = 0.025 + pressure * 0.019;
    pour(time, brew, recipe, seconds, reduced);
  }
  tick(0, -1);
  return { object, tick };
}
