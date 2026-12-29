import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { cmgKit, cmgWay, ends, lobby, street } from './space-shanghai-west-spire-kit';
import { fronds } from './space-shanghai-west-spire-garden';

// 沿用传媒港 F1 的园区入口参考图，通高玻璃、不锈钢转门、外开边门和盆栽。
// https://cngcmg021.51cbd.com/static/picture/0d9cd2d836d7eb6d6629a8b098e7e433.jpg
// 构件随原入口的 1.668 m 转门半径和 1.134 m 门扇放样。五金、接缝及花器尺寸为估算。
export const westShoreCmg: ShanghaiSite = {
  key: 'westShoreCmg', ways: [], requires: [cmgWay],
  build(lots, material, font) {
    const k = cmgKit(lots, material, font);
    const { m, plane, drum } = k;
    const z = -13.7, radius = 1.668, lintel = lobby + 3.48;
    const { f, piece } = plane(0, z, Math.PI);

    // Follow the existing 32-sided fascia exactly. The rolled lower seam
    // and the shadow gap sit between its stainless skin and dark soffit.
    const lip = (i: number, h: number, r: number) => {
      const a = i * Math.PI / 16;
      return f(Math.sin(a) * r, lintel + h, Math.cos(a) * r);
    };
    for (let i = -8; i < 8; i++) {
      m.ink.strut(lip(i, -.225, radius + .036), lip(i + 1, -.225, radius + .036), .027);
      m.edge.strut(lip(i, -.202, radius + .055), lip(i + 1, -.202, radius + .055), .021);
      if (Math.abs(i % 4) === 2) {
        m.ink.strut(lip(i, -.19, radius + .054), lip(i, .079, radius + .054), .009);
      }
    }
    drum(m.steel, 0, lintel - .368, z, .157, .122, 16);
    drum(m.ink, 0, lintel - .407, z, .117, .069, 16);

    for (const side of ends) {
      // The open leaves run along v. Return each pull to the glass through
      // two small bosses. Keep the full-height gap to the rotating wings.
      const u = side * 2.994;
      piece(m.steel, u + side * .065, lobby + 1.086, .863, .034, .693, .035);
      for (const h of [.826, 1.346]) {
        const y = lobby + h;
        m.steel.strut(f(u - .069, y, .863), f(u + .069, y, .863), .026, 8);
        m.ink.strut(f(u - .019, y, .863), f(u + .019, y, .863), .061, 8);
      }
      for (const h of [.191, 3.102]) {
        const y = lobby + h;
        piece(m.steel, u, y, .102, .058, .134, .205);
        piece(m.steel, side * 3.06, y, .033, .146, .137, .083);
        drum(m.ink, -u, y, z - .036, .042, .178, 8);
        for (const t of [-1, 1]) {
          m.ink.strut(f(u - .035, y, .137 + t * .035), f(u + .035, y, .137 + t * .035), .018, 6);
        }
      }
      // Retainers on the outward ends of the two waist rails. The
      // existing door mat and threshold remain uninterrupted below.
      piece(m.ink, u, lobby + 1.067, 1.176, .066, .088, .016);
      piece(m.steel, u, lobby + 1.067, 1.188, .047, .065, .012);

      // Stand clear of the 6.85 m threshold and the F1 address totem.
      const x = side * 4.19, v = z - .726;
      drum(m.ink, x, street + .035, v, .215, .071);
      drum(m.steel, x, street + .337, v, .305, .542, 16, .216);
      drum(m.edge, x, street + .614, v, .311, .032, 16);
      drum(m.ink, x, street + .633, v, .281, .019, 16);
      fronds(k, x, street + .637, v, .97, 21);
    }
    const result = k.group();
    result.name = 'CMG F1 Longwen Road entrance fittings';
    return result;
  },
};
