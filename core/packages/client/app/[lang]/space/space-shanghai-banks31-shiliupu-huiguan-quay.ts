import { front, length, sides, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { shangshu } from './space-shanghai-banks31-shiliupu-huiguan-shangshu';
import { office, type Office } from './space-shanghai-banks31-shiliupu-kit';

function arcade(k: Office, f: Face, w: number, h: number, n: number, door: boolean) {
  const { pier, frame, dark, glass, lobby, warm } = k;
  const span = w / n;
  for (let j = 0; j <= n; j++) {
    const x = j * span - w / 2;
    box(f, pier, x, h / 2, .123, .531, h, .408);
    box(f, pier, x, .624, .163, .716, .879, .486);
    box(f, frame, x, h - .241, .137, .792, .277, .647);
    if (j === n) break;
    const u = x + span / 2, wide = span - .528;
    const entry = door && j === Math.floor(n / 2);
    sheet(lobby, f, .216, 4.765, x + .257, x + span - .257, .046, 0, 0, 3, 1);
    sheet(glass, f, 4.81, h - .358, x + .257, x + span - .257, .046, 0, 0, 3, 1);
    box(f, dark, u, 4.809, .087, span - .447, .465, .209);
    box(f, frame, u, 4.844, .189, span - .373, .085, .123);
    for (const y of [3.385, h - 1.971]) box(f, dark, u, y, .079, wide, .074, .109);
    for (const s of [-1, 1])
      cap(f, dark, u + s * wide / 6, h / 2, .075, .093, h - .31, .112);
    if (entry) {
      k.pavingBlock(f, pier, u, .263, .81, wide + .512, 1.784);
      for (const s of [-1, 1]) {
        box(f, frame, u + s * 1.337, 1.827, .195, .121, 3.196, .279);
        frame.strut(f(u + .128 * s, 1.064, .296), f(u + .128 * s, 1.858, .296), .041, 6);
      }
      box(f, dark, u, 3.616, .872, span + .396, .313, 1.847);
      box(f, warm, u, 3.454, 1.588, span, .046, .074);
    } else {
      box(f, pier, u, .492, .118, wide + .112, .58, .325);
      sheet(dark, f, .768, .849, x + .252, x + span - .252, .246);
    }
  }
}

function northRoof(k: Office, plan: Plan, y: number) {
  const { pier, plant, roof, dark, frame } = k;
  const f = shift(front(plan[1], plan[0]), 0, -11.61);
  box(f, pier, 0, y + .438, 0, 18.338, .873, 7.121);
  box(f, frame, 0, y + .873, 0, 18.595, .144, 7.236);
  for (let ix = 0; ix < 9; ix++) for (let iz = 0; iz < 4; iz++)
    box(f, dark, (ix - 4) * 2.024, y + .947, (iz - 1.5) * 1.773, 1.971, .154, 1.702);
  for (const s of [-1, 1])
    box(f, roof, 0, y + .123, 5.476 * s, 23.151, .211, .636);
  for (let j = -1; j <= 1; j++) {
    const d = j * 4.687;
    box(f, plant, 13.684, y + .796, d, 3.826, 1.567, 4.042);
    box(f, dark, 13.684, y + 1.54, d, 3.466, .218, 3.796);
    for (const t of [-1, 0, 1]) box(f, frame, 13.684, y + 1.646, d + t * 1.142, 3.631, .127, .136);
  }
  box(f, pier, -10.329, y + 1.324, -9.799, 10.214, 2.807, 5.291);
  box(f, roof, -10.329, y + 2.789, -9.799, 10.857, .267, 5.758);
}

function wing(k: Office, north: boolean) {
  const { pier, roof, warm, frame } = k;
  const plan = k.outline(north ? 1460171664 : 1460171665);
  const top = north ? 16.936 : 9.638;
  k.foundation(plan, top - .143, pier);
  k.slab(plan, top - .161, .239, roof);
  if (north) {
    shangshu(k, plan, top);
    northRoof(k, plan, top);
    return;
  }
  // sides() normalises the winding. Match the entrance to a surveyed pair
  // of corners so a reversal cannot put the door on Huiguan Lane.
  const [start, end] = [plan[2], plan[1]];
  sides(plan, (a, b, _i, width) => {
    const f = front(a, b);
    if (width > 6) {
      const doors = a === start && b === end;
      arcade(k, f, width, top, Math.max(1, 2 * Math.floor(width / 9.879) + 1), doors);
    }
    box(f, pier, 0, top + .373, -.111, width + .122, 1.012, .324);
    box(f, frame, 0, top + .835, -.117, width + .21, .135, .473);
    box(f, warm, 0, top - .386, .174, width + .355, .068, .413);
  });
  const f = front(plan[1], plan[0]);
  const w = length(plan[0], plan[1]);
  box(f, roof, 0, top + .197, -8.157, w - 2.693, .294, 13.697);
  box(f, pier, w / 2 - 5.071, top + 2.491, -8.132, 9.756, 4.877, 13.285);
  box(f, roof, w / 2 - 5.071, top + 4.879, -8.132, 10.328, .218, 13.824);
  for (const s of [-1, 1]) {
    const u = w / 2 - 5.071 + s * 2.02;
    sheet(k.glass, f, top + 1.573, top + 3.518, u - .886, u + .886, -1.418, 0, 0, 2, 1);
  }
  k.cooling(f, -10.96, -9.96, top + .309, 2, 3.656);
}

export const eastWings: ShanghaiSite = {
  key: 'shiliupuHuiguanEast', ways: [1460171664, 1460171665],
  build(lots, material, font) {
    const k = office('Zhongshan South Road east wings', [-322.55, 2992.45], lots, material, font,
      0xd2c0a2, 0x324c5d);
    wing(k, true);
    wing(k, false);
    return k.complete();
  },
};
