import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { cmgKit, cmgWay, ends, lobby } from './space-shanghai-west-spire-kit';

// 传媒港 F1 六梯厅照片中的梯号、深色地面嵌条和黄色警示带。
// https://www.001zf.com/listing/show-1195.html
// https://www.001zf.com/images/data/1195//16043002976304_8.jpg
// 照片未标楼层。首层沿用原楼上层的 A–F 排列，按 3.09 m 梯距估算
// 号牌、按键与警示带大小。保留既有呼梯面板和门洞，警示带省略小字。
export const westRoomsCmg: ShanghaiSite = {
  key: 'westRoomsCmg', ways: [], requires: [cmgWay],
  build(lots, material, font) {
    const k = cmgKit(lots, material, font);
    const { m, plane, sign } = k;
    const y = lobby + .004;
    for (const bank of ends) for (const dir of ends) {
      // Match the wall faces and local U coordinates in lifts().
      const { f, piece } = plane(bank * 8.983 + dir * 2.13, -5.271, dir * Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        const u = dir * (i + .5) * 3.09, call = u + .99;
        const letter = String.fromCharCode((dir < 0 ? 65 : 68) + i);
        piece(m.steel, call, y + 1.865, .008, .287, .361, .028);
        piece(m.ink, call, y + 1.865, .024, .262, .336, .012);
        sign(m.ivory, f, letter, [call, y + 1.866, .027], .214, .214, .013);

        // Return the existing black panel to the stone. The illuminated
        // annulus and button sit below its small rectangular indicator.
        piece(m.steel, call, y + 1.039, .009, .178, .352, .033);
        const h = y + .984;
        const disc = (mat: typeof m.steel, r: number, back: number, front: number) => {
          const p = (j: number, d: number) =>
            f(call + r * Math.cos(j * Math.PI / 8), h + r * Math.sin(j * Math.PI / 8), d);
          for (let j = 0; j < 16; j++) {
            const a = p(j, front), b = p(j + 1, front);
            mat.quad(p(j, back), p(j + 1, back), b, a);
            mat.triangle(f(call, h, front), a, b);
          }
        };
        disc(m.steel, .041, .075, .084);
        disc(m.cool, .034, .082, .087);
        disc(m.ink, .029, .085, .09);
        const arrow = (d: number) => [
          f(call - .015, h - .007, d),
          f(call + .015, h - .007, d),
          f(call, h + .012, d),
        ] as const;
        const tip = arrow(.092), base = arrow(.088);
        m.ivory.triangle(...tip);
        for (let j = 0; j < 3; j++) {
          const next = (j + 1) % 3;
          m.ivory.quad(base[j], base[next], tip[next], tip[j]);
        }

        piece(m.ink, u, y, .278, 1.486, .004, .101);
        piece(m.gold, u, y + .002, .278, 1.371, .003, .063);
      }
    }
    const group = k.group();
    group.name = 'CMG F1 entrance lift hall indicators';
    return group;
  },
};
