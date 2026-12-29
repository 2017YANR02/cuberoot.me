import * as THREE from 'three';
import { block, localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Tom Shannon's 宇宙漂浮的蛋 on the pale pebble terrace by the museum entrance.
// https://www.aurora.com.tw/news-132-page369
// https://www.thepaper.cn/newsDetail_forward_1973868
// https://www.iwenbo.fun/museum/1190.html
// The exact dimensions and support are estimates. Fit the low, horizontal
// silhouette to the right of the revolving door on auroraBase's upper apron.
export const auroraFinish: ShanghaiSite = {
  key: 'auroraFinish',
  ways: [],
  requires: [164970992, 520990198, 520990199, 520990200],
  build(lots, material) {
    const { g, finish, group } = block('Aurora Museum entrance sculpture', [-365.25, 1875.75], lots, material);
    const mirror = finish('polished metal', 0xcbd6dc, .91, .106, .073);
    const stone = finish('white pebbles', 0xe5e1d6, .035, .76, .15);
    const bed = finish('gravel bed', 0xada9a0, .06, .87, .095);
    const heading = 1.16;
    const entry = localFace(-18.1, -23.64, heading);
    // Keep the back of the gravel clear of the tower column at (3.37, 2.71).
    const u = 2.55, d = 4.15, floor = 3.965;
    const centre = (h: number) => entry(u, floor + h, d);

    // Sink the bed into the original stone just below its walking surface.
    g.add(new THREE.CylinderGeometry(1, 1.015, .115, 32)
      .scale(1.13, 1, .754).rotateY(-heading), bed, centre(.033));
    for (let i = 1; i <= 128; i++) {
      const a = i * Math.PI * (3 - Math.sqrt(5)), r = Math.sqrt((i + .5) / 129);
      const x = 1.025 * r * Math.cos(a), z = .671 * r * Math.sin(a);
      if (Math.hypot(x, z) < .149) continue;
      const stoneSize = .091 + .012 * Math.sin(i * 5.1);
      const pebble = new THREE.IcosahedronGeometry(1, 0).scale(stoneSize, .046, .068)
        .rotateZ(.21 * Math.sin(a)).rotateY(-heading + a);
      g.add(pebble, stone, entry(u + x, floor + .096 + .008 * Math.cos(i), d + z));
    }
    g.add(new THREE.CylinderGeometry(.069, .09, .34, 14), mirror, centre(.216));

    // Taper the egg towards one pole. Transform the normals with the profile
    // so the reflection remains continuous at the longitude seam and poles.
    const egg = new THREE.SphereGeometry(1, 32, 18);
    const p = egg.getAttribute('position'), n = egg.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), taper = 1 - .18 * y;
      p.setXYZ(i, x * taper, y, z * taper);
      n.setXYZ(i, x, y * taper + .18 * (x * x + z * z), z);
    }
    egg.scale(.489, .908, .546).rotateZ(-Math.PI / 2 + .085).rotateY(-heading - .12);
    g.add(egg, mirror, centre(.796));
    return group();
  },
};
