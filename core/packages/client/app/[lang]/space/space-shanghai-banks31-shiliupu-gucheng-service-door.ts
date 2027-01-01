import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';
import { arch, disk } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

function symbol(k: Office, f: Face, ink: Members, blue: Members) {
  // As on the board, two square ivory pictograms follow the bilingual
  // wording. Openings retain clear air underneath the projecting sign.
  const y = 3.259;
  box(f, k.frame, 0, y, .086, 1.446, .601, .142);
  box(f, blue, 0, y, .152, 1.392, .541, .036);
  for (const u of [.097, .489]) box(f, k.pier, u, y, .176, .361, .38, .021);
  k.sign(f, k.pier, '公共厕所', -.384, y + .093, .187, .496, .132);
  k.sign(f, k.pier, 'Toilet', -.384, y - .061, .188, .288, .094);
  for (let j = 0; j < 2; j++) {
    const u = .013 + j * .16;
    disk(shift(f, u, 0), ink, y + .114, .196, .027, 8);
    sheet(ink, f, y - .044, y + .075, u - .031, u + .031, .194);
    if (j) ink.triangle(f(u - .058, y - .067, .197), f(u + .058, y - .067, .197), f(u, y + .083, .197));
    for (const s of [-1, 1]) {
      sheet(ink, f, y - .131, y - .034, u + .02 * s - .014, u + .02 * s + .014, .197);
      sheet(ink, f, y - .028, y + .067, u + .046 * s - .012, u + .046 * s + .012, .199);
    }
  }
  const g = shift(f, .489, 0);
  disk(g, ink, y + .113, .196, .034, 8);
  arch(shift(g, .042, 0), ink, y - .026, .192, .147, .073, .018, .013, 16, true);
  ink.chain([g(.005, y + .074, .212), g(-.012, y - .019, .212), g(-.082, y - .029, .212),
    g(-.132, y - .112, .212)], .027, 4);
}

function grille(m: Members, f: Face, w: number, base: number, h: number) {
  const n = Math.round(w / .082);
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * w / n - w * .5;
    m.strut(f(x, base), f(x, base + h - .181), .016, 4);
    for (const s of [-1, 1]) {
      const a = x + s * w / n;
      if (Math.abs(a) < w / 2) m.strut(f(x, base + h - .221), f(a, base + h - .051), .016, 4);
    }
  }
  for (let j = 0; j <= 2; j++) box(f, m, 0, base + j * (h - .188) / 2, 0, w, .018, .022);
}

function leaf(k: Office, f: Face, wood: Members, side: number) {
  const { frame, dark, glass } = k;
  box(f, frame, 0, 1.247, .098, .893, 2.421, .114);
  sheet(glass, f, 1.423, 2.336, -.335, .335, .163);
  grille(frame, shift(f, 0, .173), .661, 1.445, .877);
  for (const y of [.357, 1.128, 1.273]) box(f, wood, 0, y, .166, .67, .021, .019);
  const x = side * .376;
  box(f, dark, x, 1.221, .186, .076, .267, .039);
  box(f, frame, x - side * .065, 1.263, .223, .178, .038, .072);
}

export function serviceDoor(k: Office, f: Face, green: Members, deep: Members) {
  const { frame, pier, dark, roof } = k;
  const blue = k.add(k.finish('Washroom blue', 0x174778, .111, .564, .184));
  const red = k.add(k.finish('Coir runner', 0xab2c36, .029, .891, .042));
  const ink = k.add(k.finish('Fired enamel', 0xe7e7d8, .156, .529, .163));
  symbol({ ...k, pier: ink }, f, dark, blue);
  const address = shift(f, 3.712, .072);
  box(address, ink, 0, 2.611, 0, .496, .326, .078);
  box(address, green, 0, 2.611, .042, .461, .289, .035);
  k.sign(address, ink, '333', 0, 2.667, .073, .399, .137);
  k.sign(address, ink, '人民路', 0, 2.535, .073, .285, .079);

  // The relief is shallow. The old city lot stays closed to characters.
  sheet(dark, f, .004, 2.467, -.926, .926, -.531);
  box(f, roof, .202, 1.023, -.502, .822, 2.108, .034);
  box(f, frame, .239, 1.071, -.472, .153, .219, .119);
  box(f, red, .202, 2.189, -.445, .137, .169, .052);
  for (const s of [-1, 1]) {
    leaf(k, shift(f, s * 1.372, .021), deep, s);
    box(f, frame, s * .924, 1.409, .054, .049, 2.861, .127);
    const g = shift(f, 2.685 * s, 0);
    box(g, deep, 0, 3.042, .088, 1.423, .304, .263);
    sheet(dark, g, 1.891, 2.931, -.539, .539, .041);
    for (const t of [-1, 1]) {
      const open = shift(g, t * .532, .068, -t * (s < 0 ? 1.388 : 1.139));
      const pane = shift(open, -t * .184, 0);
      box(pane, dark, 0, 2.412, 0, .368, 1.045, .044);
      box(pane, k.glass, 0, 2.412, .025, .304, .961, .038);
      box(pane, frame, 0, 2.412, -.022, .318, .963, .036);
    }
    sheet(k.glass, g, 1.917, 2.898, -.172, .172, .076);
    box(g, deep, 0, 1.891, .052, 1.169, .056, .173);
    if (s > 0) {
      box(g, ink, -.302, 1.427, .051, .356, .611, .052);
      sheet(green, g, 1.392, 1.696, -.45, -.153, .083);
      for (let j = 0; j < 3; j++) cap(g, green, -.313, 1.217 + .05 * j, .091, .248, .014, .014);
    }
  }
  box(f, frame, 0, 2.695, .064, 1.896, .518, .117);
  sheet(k.glass, f, 2.496, 2.894, -.902, .902, .126);
  grille(frame, shift(f, 0, .164), 1.806, 2.516, .383);
  box(f, frame, 0, 2.453, .119, 1.911, .044, .173);
  k.pavingBlock(f, pier, 0, .042, .768, 2.113, 2.637);
  box(f, red, 0, .056, .557, 1.854, .027, 2.146);
  box(f, frame, -.881, .079, .597, .072, .044, 2.249);
}
