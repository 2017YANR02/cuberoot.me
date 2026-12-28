import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import {
  block, front, length, onFace, panel, wordmark, type Face, type Plan, type Point,
} from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Zhapu Road, looking west past the low sign towards the lion fountain.
// https://res.klook.com/klook-hotel/image/upload/s10akd/1mc1p12000jvm7enk3CEB.jpg
// The stone face is about 2.7 times as wide as it is tall. The 1.58 m height,
// inset from the verge and planting depths are estimates from the pickets.
function marker(g: CityGeometry, face: Face, stone: THREE.Material, bronze: THREE.Material, light: THREE.Material) {
  const half: Plan = [
    [1.48, 1.58], [1.48, 1.27], [1.56, 1.27], [1.56, 1.413], [1.826, 1.413],
    [1.826, 1.21], [1.995, 1.21], [1.995, 1.003], [2.16, 1.003], [2.16, -.025],
  ];
  const outline = [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])];
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.ExtrudeGeometry(shape, { depth: .336, bevelEnabled: false });
  onFace(g, face, body.translate(0, 0, -.336), stone);

  // The stepped bronze inlay returns around each projecting opal lantern.
  panel(g, face, [2.877, .012, .009], [0, 1.544, .003], bronze);
  for (const side of [-1, 1]) {
    const line: Plan = [
      [1.436, 1.544], [1.436, 1.223], [1.353, 1.223], [1.353, .248],
      [1.436, .248], [1.436, .04], [1.603, .04], [1.603, .248],
      [1.687, .248], [1.687, 1.223], [1.603, 1.223], [1.603, 1.374],
      [1.784, 1.374], [1.784, .04],
    ];
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1], [u, v] = line[i];
      panel(g, face, [x === u ? .011 : Math.abs(u - x) + .011, y === v ? .011 : Math.abs(v - y) - .012, .009],
        [side * (u + x) / 2, (v + y) / 2, .002], bronze);
    }
    const lamp: Face = (u, y, d = 0) => face(side * 1.52 + u, .737 + y, d);
    panel(g, lamp, [.255, .808, .058], [0, 0, .027], bronze);
    panel(g, lamp, [.193, .684, .112], [0, 0, .108], light);
    for (const s of [-1, 1]) {
      panel(g, lamp, [.256, .042, .149], [0, s * .359, .115], bronze);
      panel(g, lamp, [.022, .699, .138], [s * .108, 0, .113], bronze);
      panel(g, lamp, [.012, .758, .016], [s * .035, 0, .171], bronze);
      panel(g, lamp, [.022, .263, .041], [0, s * .448, .036], bronze);
      for (const h of [.284, .311]) panel(g, lamp, [.223, .009, .019], [0, s * h, .183], bronze);
    }
  }
}

// Two tapered strokes of the large script B behind the smaller raised capitals.
// Draw in the local 240 by 132 detail of the photograph, with Y pointing up.
function monogram(g: CityGeometry, face: Face, bronze: THREE.Material) {
  const stem = new THREE.Shape();
  stem.moveTo(54, 30);
  stem.bezierCurveTo(66, 75, 1, 70, 1, 33);
  stem.bezierCurveTo(1, 9, 17, 0, 42, 0);
  stem.bezierCurveTo(132, 0, 150, 128, 218, 128);
  stem.bezierCurveTo(233, 128, 242, 121, 237, 108);
  stem.lineTo(239, 108);
  stem.bezierCurveTo(244, 122, 235, 130, 218, 130);
  stem.bezierCurveTo(140, 130, 117, 2, 42, 2);
  stem.bezierCurveTo(16, 2, 6, 13, 6, 32);
  stem.bezierCurveTo(6, 64, 58, 74, 52, 32);
  const bowls = new THREE.Shape();
  bowls.moveTo(112, 84);
  bowls.bezierCurveTo(111, 45, 69, 46, 69, 78);
  bowls.bezierCurveTo(69, 133, 170, 151, 170, 102);
  bowls.bezierCurveTo(170, 85, 152, 68, 133, 65);
  bowls.bezierCurveTo(200, 61, 152, 3, 117, 5);
  bowls.bezierCurveTo(93, 7, 93, 52, 129, 37);
  bowls.lineTo(130, 39);
  bowls.bezierCurveTo(89, 56, 89, 4, 116, 3);
  bowls.bezierCurveTo(159, 0, 207, 58, 147, 65);
  bowls.bezierCurveTo(176, 74, 181, 93, 180, 104);
  bowls.bezierCurveTo(176, 154, 66, 133, 66, 78);
  bowls.bezierCurveTo(66, 42, 114, 43, 114, 85);
  for (const [i, stroke] of [stem, bowls].entries()) {
    const ink = new THREE.ExtrudeGeometry(stroke, { depth: .012 + i * .005, bevelEnabled: false, curveSegments: 12 });
    onFace(g, face, ink.scale(.006, .006, 1).translate(-.84, .526, -.002 - i * .002), bronze);
  }
}

function verge(g: CityGeometry, face: Face, bronze: THREE.Material, leaf: THREE.Material) {
  // Keep the hedge behind the stone and ease the last pickets around the
  // corner of the lawn. The visitor drive remains clear on the right.
  const height = 1.824;
  const hedge = new THREE.BoxGeometry(5.93, height, .924, 24, 5, 4);
  const p = hedge.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const variation = Math.sin(17.21 * x + 31.48 * y + 11.63 * z);
    const roll = y > .86 ? .11 * Math.pow(z / .462, 4) : 0;
    // Fade the vertical variation to zero at the buried bottom edge.
    p.setXYZ(i, x, y - roll + .027 * variation * (y / height + .5), z + .036 * variation);
  }
  onFace(g, face, hedge.translate(-1.517, height / 2 - .02, -.878), leaf);
  const turn: Plan = [[2.098, .637]];
  for (let i = 1; i <= 7; i++) {
    const a = i * Math.PI / 14;
    turn.push([2.098 + .771 * Math.sin(a), -.134 + .771 * Math.cos(a)]);
  }
  const post = (x: number, d: number) => panel(g, face, [.029, .381, .029], [x, .168, d], bronze);
  for (let i = 1; i <= 38; i++) post(2.098 - i * .174, .637);
  for (const [x, d] of turn) post(x, d);
  for (let i = 1; i <= 7; i++) post(2.869, -.134 - i * .174);
  const rails: Plan = [[-4.514, .637], ...turn, [2.869, -1.352]];
  rails.forEach(([x, d], i) => {
    if (!i) return;
    const [u, v] = rails[i - 1];
    for (const y of [.073, .224]) g.beam(face(u, y, v), face(x, y, d), .023, bronze);
  });
}

export const bellagioStreet: ShanghaiSite = {
  key: 'bellagioZhapuSign',
  ways: [],
  requires: [744266710],
  build(lots, material, font) {
    const { g, finish, group } = block('Bellagio Zhapu entrance sign', [-1597, 712], lots, material);
    // East edge of lawn way/744266716 in the hotel's unrotated origin,
    // already on the city grid. The lawn is 10 cm below the building datum.
    const a: Point = [92.3, 1.3], b: Point = [92.8, 26.4];
    const edge = front(a, b), centre = length(a, b) / 2 - 3.25;
    const face: Face = (u, y, d = 0) => edge(centre + u, y - .1, d - .94);
    const stone = heritageFinish(finish('warm granite', 0xd0b999, .05, .66, .082), 'granite');
    const bronze = heritageFinish(finish('patinated bronze', 0x382e2b, .59, .38, .032), 'bronze');
    const light = finish('opal lanterns', 0xffdf9a, .08, .31, 2.26);
    const leaf = finish('clipped box', 0x355132, .025, .85, .131);
    marker(g, face, stone, bronze, light);
    monogram(g, face, bronze);
    const lettering = { weight: 0, curveSegments: 2 };
    wordmark(g, face, font, 'BELLAGIO', [0, .754, -.001], 1.935, .174, bronze, { ...lettering, depth: .032, spacing: .374 });
    wordmark(g, face, font, 'BY MGM', [.764, .579, -.001], .376, .063, bronze, { ...lettering, depth: .02 });
    panel(g, face, [1.938, .012, .019], [0, .479, .008], bronze);
    wordmark(g, face, font, 'SUNING 苏宁', [0, .315, -.001], 1.108, .122, bronze, { ...lettering, depth: .025 });
    verge(g, face, bronze, leaf);
    return group();
  },
};
