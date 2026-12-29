import { CircleGeometry, CylinderGeometry } from 'three';
import { ribbon } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { face, pitch, signs, taikooSite, type Site } from './space-shanghai-qiantan-taikoo-kit';

// Stone House gallery arches and metal ceilings, photographed by Bishan
// https://m.winshang.com/news692721.html
// WAC 2025 Commercial Catalog, p. 41, shows the recessed lights at the void.
// Use the column grid and the dark soffit recess in atriumFloors(). The
// arch rise, bronze return and lamp spacing are estimates within those bays.
const atrium = face(604, 548, .428);

function galleryArch({ g, m }: Site, a: number, b: number, v: number, ceiling: number) {
  // The tails die inside the existing round piers. Keep the crown just
  // below the slab and the back of the spandrel hidden in the soffit.
  const radius = (b - a) / 2 - .26;
  const profile = Array.from({ length: 13 }, (_, i) => {
    const angle = Math.PI * i / 12;
    return { u: (a + b) / 2 - radius * Math.cos(angle), rise: 1.05 * Math.sin(angle) };
  });
  const curve = (depth: number, lift: number) => profile.map(({ u, rise }) =>
    atrium(u, ceiling - 1.32 + rise + lift, v + depth));
  for (const side of signs) {
    const top = profile.map(({ u }) => atrium(u, ceiling + .012, v + side * .18));
    const lip = curve(side * .18, .078);
    const edge = curve(side * .21, 0);
    ribbon(g, side > 0 ? top : lip, side > 0 ? lip : top, m.white);
    ribbon(g, side > 0 ? lip : edge, side > 0 ? edge : lip, m.bronze);
  }
  ribbon(g, curve(.21, 0), curve(-.21, 0), m.bronze);
}

export const southTaikooDetail: ShanghaiSite = {
  key: 'qiantanStoneGalleryArches',
  ways: [],
  requires: [1206370537, 1206370536, 1206364719],
  build(lots, material, font) {
    const site = taikooSite(lots, material, font);
    const { g, m } = site;
    g.group.name = 'Qiantan Stone House gallery arches';
    m.white.name = g.group.name + ' spandrels';
    m.bronze.name = g.group.name + ' bronze returns';
    m.night.name = g.group.name + ' downlights';
    for (const level of pitch.slice(1, 4)) {
      for (const side of signs) {
        // The diagonal shopfront cuts into the north-east column line.
        const columns = side < 0 ? [-29, -18, -7.5, 7.5] : [-18, -7.5, 7.5, 18, 29];
        for (let i = 1; i < columns.length; i++) {
          galleryArch(site, columns[i - 1], columns[i], side * 10.15, level - .761);
        }
        // The existing dark recess ends 0.82 m below the deck. Only the
        // bezel and lens project through it, leaving the light slot clear.
        for (let i = -4; i <= 4; i++) {
          const v = side * (6.43 + .148 + 1.25);
          g.add(new CylinderGeometry(.151, .103, .052, 8, 1, true), m.bronze,
            atrium(i * 2.55, level - .839, v));
          g.add(new CircleGeometry(.104, 8).rotateX(Math.PI / 2), m.night,
            atrium(i * 2.55, level - .865, v));
        }
      }
    }
    return site.group();
  },
};
