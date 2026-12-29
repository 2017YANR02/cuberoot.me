import * as THREE from 'three';
import { levels, turn } from './space-shanghai-aurora-museum-kit';
import { block } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 3F, 震旦博物馆历代玉器展厅. Hongshan 玉神人兽像, 155 × 65 × 32 mm.
// https://www.auroramuseum.cn/zh/permanent-exhibitions/1009
// https://commons.wikimedia.org/wiki/File:Hongshan_Culture_Jade_Humanoid_Figure.jpg
// https://www.sohu.com/a/258339399_273954
export const auroraRoomDetail: ShanghaiSite = {
  key: 'auroraRoomDetail',
  ways: [],
  requires: [164970992, 520990198, 520990199, 520990200],
  build(lots, material) {
    const { g, finish, group } = block('Aurora Museum Hongshan figure', [-374, 1829], lots, material);
    const jade = finish('yellow green jade', 0xb3b779, .044, .28, .37);
    const patina = finish('olive recesses', 0x848950, .033, .36, .28);
    const ridge = finish('pale polish', 0xc9c88c, .065, .24, .35);
    const base = finish('charcoal plinth', 0x393a36, .064, .54, .16);
    const acrylic = regentGlass(finish('clear cradle', 0xccdede, .05, .14, .01));

    // Estimated mount between the first two platforms of the west middle case.
    // Model in millimetres from the soles, then align with the museum's axes.
    const x = -5.692 - 1.243 / 2, z = 3.657 + .178;
    const slab = levels[2] + .996 - .08 + .151 / 2;
    function place(geo: THREE.BufferGeometry, mat: THREE.Material) {
      g.add(geo.scale(.001, .001, .001).translate(x, slab + .289, z).rotateY(-turn), mat);
    }
    place(new THREE.BoxGeometry(194, 26, 156).translate(0, -278, 0), base);
    place(new THREE.BoxGeometry(142, 227, 116).translate(0, -153, 0), base);
    place(new THREE.BoxGeometry(102, 41, 72).translate(0, -19.5, 0), acrylic);

    function oval(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number,
      angle = 0, mat = jade) {
      place(new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz)
        .rotateZ(angle).translate(cx, cy, cz), mat);
    }
    // A horizontal bore below the ears passes through both sides of the head.
    const cheek = new THREE.Shape();
    cheek.absellipse(1, 89, 13.5, 22, 0, Math.PI * 2, false, 0);
    const bore = new THREE.Path();
    bore.absarc(4, 88, 2.2, 0, Math.PI * 2, true);
    cheek.holes.push(bore);
    place(new THREE.ExtrudeGeometry(cheek, { depth: 36, curveSegments: 9,
      bevelThickness: 3.8, bevelSize: 1.1, bevelSegments: 3 })
      .rotateY(Math.PI / 2).translate(-18, 0, 0), jade);
    oval(0, 101, 0, 23, 11, 12, 0, patina);
    oval(0, 79, 9.45, 13, 9, 7, 0, ridge);
    oval(0, 63, -4, 15, 13, 10);
    oval(0, 44, -5, 19, 25, 11);
    for (const s of [-1, 1]) {
      // Four tall, splayed blades and the shorter pair of pointed ears.
      function blade(points: [number, number][], depth: number) {
        const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u * s, v)));
        place(new THREE.ExtrudeGeometry(shape, { depth, bevelThickness: 2,
          bevelSize: 1, bevelSegments: 2 }).translate(0, 0, -depth / 2 - 1), jade);
      }
      blade([[1.4, 102], [2.7, 153.74], [7, 151], [10, 106]], 10);
      blade([[11, 104], [16, 148], [20, 144], [21, 100]], 8);
      blade([[18, 95], [26, 112], [32, 120], [30, 101], [21, 93]], 5);
      oval(10.5 * s, 91, 11.2, 9, 4.4, 3.1, s * .27, patina);
      oval(9.6 * s, 91, 12.8, 7.1, 3.1, 2.9, s * .27, ridge);
      // Bent knees, forearms laid across them, feet with parallel toe cuts.
      oval(16 * s, 50, -1, 7, 15, 9, s * .28);
      oval(12 * s, 33, 2, 9, 12, 12);
      oval(9 * s, 43, 9, 11, 5.8, 6.7, s * .12, ridge);
      oval(10 * s, 20, -1, 7, 15, 8, -s * .13);
      oval(10 * s, 6, 3, 8.8, 6, 12);
      for (const i of [-1, 0, 1]) {
        place(new THREE.BoxGeometry(.75, 5, 3).translate(10 * s + i * 3, 6, 13.8), patina);
      }
    }
    place(new THREE.BoxGeometry(1.7, 10, 3).rotateZ(-.37).translate(0, 43, 13), patina);
    return group();
  },
};
