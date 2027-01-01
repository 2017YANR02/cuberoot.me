import { CylinderGeometry, SphereGeometry } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { ferryRooms } from './space-shanghai-banks31-nanmatou-plan';
import { ferryShore, landing } from './space-shanghai-banks31-nanmatou-docks';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

// Path 914661638 meets way 71118319 at the ferry gate. There is no building
// polygon there. The block north of it and the Nanpu viaduct stay intact.
export const ferrySite: ShanghaiSite = {
  key: 'nanmatouFerry', ways: [],
  build(lots, material, font) {
    const k = landing('Nanmatou Road Ferry', lots, material, ...ferryShore, ferryShore[0], true);
    const { g, m, frame, face, box, bridge, pontoon, guard } = k;
    const red = k.finish('Station lacquer', 0xbd3325, .16, .38, .53);
    // Three small pontoons, with uncovered steel walkways at the ends and
    // blue awnings over the north queues. The middle ramp follows the path.
    pontoon(-35.2, -23.96, 23.27, 8.41);
    pontoon(-1.5, -24.41, 22.4, 9.19);
    pontoon(21.47, -24.05, 22.73, 8.28);
    for (const [u, width] of [[-43.23, 3.44], [-27.7, 3.28], [-8.81, 3.81], [.08, 5.73],
      [16.64, 4.52], [22.38, 4.53], [29.97, 3.61]]) {
      bridge(u, width, -20, .182, u > 14 && u < 26 ? m.blue : undefined, u === .08 ? -1.29 : -.41);
      if (u === .08 || u === -8.81) {
        for (const s of [-1, 1]) {
          const at = (t: number, h: number) =>
            frame(u + width * s / 2 - (u === .08 ? 1.29 : .41) * t, .182 + t * .832 + h, -20 * t);
          for (let i = 0; i < 10; i++)
            m.trim.strut(at(i / 10, i % 2 ? .16 : 1.05), at((i + 1) / 10, i % 2 ? 1.05 : .16), .063);
        }
      }
    }
    for (const [a, b] of [[-41.2, -29.59], [-25.8, -10.91], [-6.66, -3.02],
      [3.14, 14.14], [19.16, 19.86], [24.9, 27.96], [32, 34.44]]) guard(a, .32, b, .32, .18);
    k.footing(-5.86, .47, 80.63, 1.28, .182);
    box(m.deck, -5.86, .021, -.694, 80.58, .332, 1.363);
    for (const x of [-46.07, -24.33, -12.16, 9.22, 10.89, 32.17]) {
      m.dark.strut(frame(x, -1.71, -22.66), frame(x, 2.84, -22.66), .391, 8);
      m.white.strut(frame(x, 2.81, -22.66), frame(x, 3.13, -22.66), .427, 8);
      m.edge.strut(frame(x, 3.13, -22.66), frame(x, 3.29, -22.66), .427, 8);
    }
    // The public through-walk (730934057) ramps up beneath this wing.
    // Its surface reaches 2.22 m above local ground below the north wall.
    // Set out the soffit from this height and keep both routes free of posts.
    const soffit = 4.95, base = soffit + .38;
    k.footing(1.79, 10.66, 25.84, 11.97, .122);
    k.footing(-.31, 2.88, 20.85, 3.58, .122);
    k.footing(-.25, 16.88, 19.97, 1.34, .1225);
    for (const [i, [u,v,w,d,h]] of ferryRooms.entries()) {
      if (i % 2) k.footing(u, v, w, d, .115);
      box(i === 2 ? m.vault : m.floor, u, v, h / 2, w, d, h);
    }
    const booth = face(9.58, 16.57, 4.87, 16.57);
    sheet(m.glass, booth, 1.23, 2.84, -1.77, 1.78, .04, 0, 0, 3, 1);
    for (const u of [5.49, 7.24, 8.99]) box(m.white, u, 16.64, 2.04, .062, .1, 1.72);
    box(m.white, 7.24, 16.64, 1.17, 4.04, .33, .148);
    // One-storey wing to the left of the gate. Its back wall runs beside
    // the high walk while the street corner stays clear of the service road.
    box(m.trim, -13.43, 11.18, 3.53, 5.85, 8.89, .26);
    for (const u of [-14.88, -12.06]) {
      box(m.dark, u, 15.39, 1.47, 2.63, .13, 2.72);
      box(m.trim, u, 15.47, 1.47, .087, .092, 2.72);
    }
    box(m.blue, -12.88, 15.58, 3.05, 4.19, .233, .411);
    box(m.floor, -13.28, 16.04, 2.75, 4.78, 1.21, .136);
    sheet(m.glass, face(-16.2, 15.22, -16.2, 7.01), .92, 2.79, -3.8, 3.8, 0, 0, 0, 6, 1);
    box(m.dark, -7.83, 15.42, 1.51, 3.96, .127, 2.81);
    box(m.trim, -7.83, 15.52, 1.51, .107, .148, 2.81);
    box(m.floor, -7.83, 16.11, 2.92, 4.41, 1.47, .157);
    const canopy = face(-5.61, 16.58, -10.05, 16.58);
    box(m.blue, -7.83, 16.52, 3.23, 4.44, .134, .513);
    printSign(g, canopy, font, '出口', [0, 3.22, .034], .991, .333, m.white.material);
    for (const u of [-10.39, -5.23, 4.73, 9.46]) {
      for (const v of [1.21, 16.34]) box(m.floor, u, v, soffit / 2, .513, .601, soffit);
    }
    box(m.white, -.4, 8.835, soffit + .19, 21.43, 15.91, .38);
    for (const x of [-4.36, -2.29, 3.01, 4.12]) {
      box(m.trim, x, 13.23, .629, .349, 1.68, 1.047);
      box(m.dark, x, 13.23, 1.17, .368, 1.69, .092);
      box(m.blue, x, 13.46, 1.458, .263, .192, .594);
      box(m.light, x, 13.566, 1.617, .137, .037, .087);
    }
    for (const x of [-3.42, .34, 3.91]) box(m.light, x, 10.95, soffit - .039, .11, 7.39, .079);
    // Hanging entrance board, lanterns and canopy frame seen in the
    // entrance photograph. The centre of the gangway stays unobstructed.
    box(m.floor, 3.96, 16.18, 1.78, .507, .622, 3.51);
    box(m.blue, 3.96, 16.505, 2.694, .756, .086, .517);
    printSign(g, face(4.34, 16.56, 3.58, 16.56), font, '进口',
      [0, 2.697, .021], .59, .256, m.white.material);
    for (const x of [-4.47, -2.16, 2.33, 4.51]) {
      box(m.trim, x, 16.45, 3.46, .069, .069, .841);
      g.add(new SphereGeometry(.304, 10, 5).scale(1, 1.26, 1), red, frame(x, 3.05, 16.45));
      box(m.vault, x, 16.45, 2.62, .065, .068, .264);
    }
    // Two-storey low wing and the service doors beneath the wider eaves.
    const wing = face(25.36, 13.06, 10.01, 13.06);
    sheet(m.glass, wing, 3.911, 5.98, -7.1, 7.1, .061, 1, 0, 12, 1);
    for (const x of [13.42, 18.41, 23.2]) box(m.dark, x, 13.1, 1.582, 3.97, .124, 2.94);
    box(m.trim, 17.66, 9.66, 6.89, 15.86, 7.36, .28);
    guard(10.26, 13.07, 25.36, 13.07, 7.03);
    // Four office levels, a recessed curved blue-green curtain wall inside
    // the champagne portal and a stack of copper-coloured plant grilles.
    const top = 17.61;
    const side = face(-10.28, 15.37, -10.28, 1.34);
    const river = face(-10.28, 1.34, 9.62, 1.34);
    const north = face(9.62, 1.34, 9.62, 15.37);
    sheet(m.glass, river, base, top, -9.95, 9.95, 0, 0, 0, 15, 4);
    for (const f of [side, north]) sheet(m.glass, f, base, top, -7.015, 7.015, 0, 1, 0, 10, 4);
    box(m.garden, -7.48, 15.13, (top + base) / 2, 5.62, 1.04, top - base);
    for (let i = 0; i < 3; i++) {
      const y = base + 1.24 + i * 4.1;
      box(m.garden, -10.32, 8.41, y, .247, 14.26, 2.375);
      box(m.floor, -7.5, 15.71, y + 2.22, 5.88, .147, 1.61);
      for (const h of [y - 1.21, y + 1.22]) {
        box(m.white, -10.32, 8.43, h, .371, 14.37, .113);
        box(m.white, -7.51, 15.762, h, 5.97, .237, .13);
      }
    }
    const bow = (n: number, y: number, d = 0) => frame(-4.69 + n * 14.31 / 12, y,
      15.37 + Math.sin(Math.PI * n / 12) * 1.372 + d);
    for (let j = 0; j < 12; j++) {
      m.glass.quad(bow(j + 1, base), bow(j + 1, top), bow(j, top), bow(j, base), j + 1, 0, j, 4);
      m.dark.strut(bow(j, base, .045), bow(j, top, .045), .066);
      for (let i = 1; i < 8; i++) {
        const y = base + i * (top - base) / 8;
        m.trim.strut(bow(j, y, .058), bow(j + 1, y, .058), .053);
      }
      if (j === 5 || j === 9) {
        const y = base + (j === 5 ? 3 : 5) * (top - base) / 8;
        m.glass.quad(bow(j + 1, y, .382), bow(j + 1, y + 1.35, .081),
          bow(j, y + 1.35, .081), bow(j, y, .382));
        m.trim.strut(bow(j, y, .38), bow(j + 1, y, .38), .085);
      }
    }
    for (const x of [-3.21, 9.11]) box(m.vault, x, 16.24, (top + base) / 2, .91, 1.87, top - base);
    box(m.vault, 2.95, 16.23, 17.47, 13.27, 1.92, 1.69);
    box(m.floor, -.31, 8.71, 17.68, 20.19, 14.83, .241);
    box(m.trim, -1, 5.46, 18.46, 8.25, 4.51, 1.44);
    for (const u of [-8.84, -7.11]) for (const v of [8.12, 9.89])
      m.dark.strut(frame(u, 17.72, v), frame(u, 19.28, v), .103);
    g.add(new CylinderGeometry(1.11, 1.13, .186, 16), m.dark.material, frame(-7.97, 19.29, 9));
    g.add(new SphereGeometry(1.04, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      m.white.material, frame(-7.97, 19.36, 9));
    // Keep the photographed PIER wording and the two different sign levels.
    const sign = base - .862;
    box(m.blue, -.44, 16.91, sign, 19.9, .283, 1.73);
    box(m.edge, -.44, 17.073, sign - .708, 19.94, .074, .256);
    const entry = face(9.51, 17.081, -10.39, 17.081);
    printSign(g, entry, font, '南码头渡口', [-3.54, sign + .091, .028], 6.88, .921, m.white.material);
    printSign(g, entry, font, 'NAN MA TOU PIER', [4.39, sign + .015, .028], 6.16, .493, m.white.material);
    box(m.dark, -.37, 16.794, sign - 1.084, 9.72, .211, .462);
    for (let i = 0; i < 7; i++) box(m.light, .89 + .53 * i, 16.908, sign - 1.055, .291, .041, .088);
    for (const x of [-1.74, .09, 2.7, 5.77, 7.94]) box(m.dark, x, 16.62, 18.84, .066, .103, 1.31);
    box(m.dark, 3.14, 16.644, 18.63, 10.61, .134, .114);
    printSign(g, face(9.6, 16.721, -3.68, 16.721), font, '上海轮渡  南码头渡口',
      [.04, 18.954, .022], 10.39, .964, m.blue.material);
    return k.group();
  },
};
