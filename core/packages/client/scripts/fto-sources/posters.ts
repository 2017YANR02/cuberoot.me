import assert from 'node:assert/strict';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  ftoEifStickerPermutation, ftoEifStickerState, type FtoEifStickerKey as Key,
} from '@cuberoot/shared/fto-notation';
import { toEif } from './common';
import { pairCases, pairShapes } from './pairs';
import { pdfPage, pdfWords, type PdfPixel, type PdfWord } from './pdf';
import { centers, tcpDiagram, tcpRows } from './tcp';

async function jpeg(directory: string, file: string, height: number) {
  const { data, info } = await sharp(join(directory, file), { limitInputPixels: 9e6 }).raw()
    .toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [2481, height, 3], file);
  return data;
}

const pixel = (data: Buffer): PdfPixel => (x, y) => {
  const index = 3 * (Math.floor(y) * 2481 + Math.floor(x));
  return [data[index], data[index + 1], data[index + 2]];
};

function matches(rgb: number[], ink: number) {
  const expected = [ink >> 16, ink >> 8 & 255, ink & 255];
  return rgb.every((v, i) => Math.abs(v - expected[i]) <= 40);
}

function check(rgb: number[], ink: number, label: string) {
  assert(matches(rgb, ink), label + ' expected #' + ink.toString(16).padStart(6, '0') + ', got RGB(' + rgb + ')');
}

// The two charts use one fixed font. Read the actual black connected components,
// including detached apostrophes. Bold S, H and apostrophe have separate glyphs.
// Areas are in pixels at native resolution. Mirrored delimiters share an area,
// so use the horizontal centre of mass to distinguish their two directions.
const glyphs: Record<number, string> = {
  264: '2', 293: 'U', 234: 'o', 443: 'S', 333: 'S', 454: 'H', 320: 'H',
  60: "'", 38: "'", 398: 'B', 31: ',', 371: 'R', 360: 'D', 188: 'L', 323: 'w', 252: 'F',
  191: '}{', 151: '()', 148: '()', 196: '[]',
};

function checkText(data: Buffer, x: number, y: number, width: number, bottom: number, raw: string[], label: string) {
  const ink = new Set<number>();
  for (let v = y; v <= bottom; v++) {
    for (let i = v * 2481 + x; i < v * 2481 + x + width; i++) if (data[3 * i] < 128) ink.add(i);
  }
  const lines: { top: number; chars: [number, number, string][] }[] = [];
  for (const first of ink) {
    const stack = [first];
    let count = 0, sum = 0, min = 2481, max = 0;
    while (stack.length) {
      const i = stack.pop()!;
      if (!ink.delete(i)) continue;
      min = Math.min(min, i % 2481);
      max = Math.max(max, i % 2481);
      sum += i % 2481;
      count++;
      stack.push(i - 1, i + 1, i - 2481, i + 2481);
    }
    const top = Math.floor(first / 2481);
    if (!lines.length || top - lines.at(-1)!.top > 28) lines.push({ top, chars: [] });
    const code = glyphs[count];
    assert(code, label + ' unknown glyph at ' + min + ',' + top + ' size ' + count);
    lines.at(-1)!.chars.push([min, max, code.length === 1 || 2 * sum < count * (min + max) ? code[0] : code[1]]);
  }
  // Preserve meaningful spaces, especially B R versus BR. Only the space
  // after a comma in a reorientation is omitted by the source transcription.
  const read = lines.map(line => line.chars.sort(([a], [b]) => a - b)
    .map(([left, , c], i, row) => i && left - row[i - 1][1] > 10 ? ' ' + c : c)
    .join('').replaceAll(', ', ','));
  assert.deepEqual(read, raw, label + ' printed moves');
}

// Independent probes on the 280 x 302 flat template. The 21 positions cover
// every movable sticker in the last three triples and all three fixed F edges.
const points = {
  f1: [65, 98], f2: [103, 120], f3: [140, 98], f4: [178, 120], f5: [216, 98],
  f6: [103, 164], f7: [140, 185], f8: [178, 164], f9: [140, 229],
  e1: [12, 67], e2: [21, 85], i4: [259, 85], i5: [267, 66], d7: [140, 277], d9: [140, 288],
  u5: [65, 69], u9: [216, 69], l1: [39, 112], r1: [241, 112], l9: [115, 243], r5: [165, 243],
};
const yellow = 0xffff00;
const centersInk: Record<string, number> = { e: 0x663399, i: 0xdc143c, d: 0x0000cd };
const cornerInk: Record<string, number> = { l: 0xffa500, r: 0xa9a9a9, u: 0x32cd32 };

function verifyPairs(image: Buffer, names: Buffer) {
  const cases = pairCases();
  const photos = [
    [242, 430], [784, 430], [232, 1137], [777, 1137], [1322, 1137], [1866, 1137],
    [221, 1894], [777, 1894], [1322, 1894], [1868, 1894], [238, 2650], [778, 2650],
  ];
  function shape(data: Buffer, x: number, y: number, scale: number, index: number) {
    const { id, mask } = pairShapes[index];
    for (const [key, [u, v]] of Object.entries(points)) {
      const rgb = pixel(data)(x + scale * u, y + scale * v);
      check(rgb, mask.includes(key) ? yellow : 0x808080, 'shape ' + id + ' ' + key);
    }
  }
  for (const [index, [x, y]] of photos.entries()) {
    shape(image, x, y, 1.36, index);
    const { id } = pairShapes[index];
    if (id === '6c') continue;
    const row = Math.floor((index + 2) / 4);
    const col = row ? (index + 2) % 4 : index;
    const item = cases.find(c => c.id === id)!;
    checkText(image, 159 + col * 545, [892, 1594, 2354, 3107][row], 529,
      [1041, 1798, 2555, 3262][row], item.algs.map(a => a.raw), '1LP ' + id);
  }
  shape(image, 1322, 429, 1.36, 9); // The separate target picture is 6c.
  // In the naming poster W precedes J/L and T precedes Z/S.
  for (const [n, letter] of [...'OVQWJLBTZSXY'].entries()) {
    shape(names, 284 + (n % 4) * 546, 436 + Math.floor(n / 4) * 394, 0.971, 'OVQJLWBZSTXY'.indexOf(letter));
  }
  const read = pixel(names);
  for (const [n, code] of [...'scabrl'].entries()) {
    const x = 284 + (n % 3) * 546, y = n < 3 ? 1695 : 2089;
    for (const [j, [u, v]] of [points.f2, points.f4, points.d7].entries()) {
      check(read(x + u * 0.971, y + v * 0.971), centersInk[centers[code][j]], 'centre code ' + code);
    }
  }
  for (const [n, colors] of ['uullrr', 'rruull', 'llrruu'].entries()) {
    const coords = [points.u5, points.u9, points.l1, points.l9, points.r1, points.r5];
    for (const [j, [u, v]] of coords.entries()) {
      check(read(284 + n * 546 + u * 0.971, 2561 + v * 0.971), cornerInk[colors[j]], 'corner code ' + '0+-'[n]);
    }
  }
}

function verifyTcpChart(data: Buffer) {
  const read = pixel(data);
  const probe = ([u, v]: number[]) => read(341 + 2.53 * u, 306 + 2.53 * v);
  const pink = ['f1', 'f2', 'f4', 'f5', 'd7', 'd9'];
  for (const [key, point] of Object.entries(points)) {
    const ink = pink.includes(key) ? 0xff1493 : ['l1', 'r1'].includes(key) ? 0x00ffff
      : 'feid'.includes(key[0]) ? yellow : 0xa9a9a9;
    check(probe(point), ink, 'TCP key ' + key);
  }
  for (const point of [[52, 148], [228, 148]]) check(probe(point), 0x00ffff, 'TCP side');
  for (const point of [[64, 244], [216, 244]]) check(probe(point), centersInk.d, 'TCP front');
  const bounds = [1186, 1320, 1452, 1584, 1717, 1837, 1957, 2077, 2197, 2320];
  // Apply the printed three-part recognition method, without looking at the moves.
  const labels = ['右右', '左左', '右左', '左右', '右无', '左无', '无右', '无左', '无无'];
  const seen = new Set<string>();
  for (const [id, raw] of tcpRows) {
    const s = tcpDiagram(id);
    const links = [s.f1 === s.f2, s.f4 === s.f5, s.d7 === s.d9].filter(Boolean).length;
    assert([0, 1, 3].includes(links), id);
    const blue = s.f2 === 'd' ? '左' : s.f4 === 'd' ? '右' : '无';
    const side = s.l1 === s.l3 ? '左' : s.r1 === s.r3 ? '右' : '无';
    const row = labels.indexOf(blue + side);
    assert(row >= 0 && !(s.l1 === s.l3 && s.r1 === s.r3), id);
    seen.add((links === 1 ? '奇' : '偶') + blue + side);
    checkText(data, links === 1 ? 1458 : 365, bounds[row] + 6, 864, bounds[row + 1] - 6, raw, 'TCP ' + id);
  }
  assert.equal(seen.size, 18);
}

function verifyHakuken(file: string) {
  const pages = pdfWords(file);
  assert.equal(pages.length, 1);
  const read = pdfPage(file, 1);
  // In this projection the D corner is above the D centre, unlike the posters.
  const at = {
    f1: [190, 212], f2: [235, 235], f4: [358, 234], f5: [404, 215], d9: [298, 455], d7: [299, 488],
    e1: [117, 160], e2: [148, 187], i4: [451, 187], i5: [480, 160], u5: [191, 161], u9: [405, 161],
    l1: [151, 235], r1: [442, 235], l9: [257, 427], r5: [337, 427],
    f3: [299, 193], f6: [235, 310], f7: [299, 354], f8: [354, 310], f9: [299, 398],
  };
  const ink: Record<string, number> = {
    f: 0xfedd58, d: 0x506ffe, i: 0xfe3030, e: 0x9c00ca, l: 0xfe8f4d, r: 0x535353, u: 0x00bf62,
  };
  const discrepancies: { id: string; shown: string }[] = [];
  const keys = Object.keys(at) as (keyof typeof at)[];
  const expected = new Map(tcpRows.map(([id]) => {
    const state = tcpDiagram(id);
    return [keys.map(k => state[k]).join(''), id];
  }));
  assert.equal(expected.size, 18);
  for (const [id, , pdf] of tcpRows) {
    const label = pages[0].find(w => w.text === id.toUpperCase());
    assert(label, 'Missing PDF label ' + id);
    const col = label.xMin > 300 ? 246.755 : 0;
    const cells = pages[0].filter(w => w.xMin > col + 123 && w.xMin < col + 298);
    for (let line = 0; line < 6; line++) {
      const words: PdfWord[] = cells.filter(w => Math.abs(label.yMin - (5 - line) * 8.652 - w.yMin) < 1);
      const raw = words.sort((a, b) => a.xMin - b.xMin).map(w => w.text).join(' ');
      assert.equal(raw, pdf[line] ?? '', 'Hakuken ' + id + ' line ' + (line + 1));
    }
    // Identify each picture from its colours alone, without trusting the caption.
    const signature = keys.map(key => {
      const [x, y] = at[key];
      const rgb = read(col + (800 + x) / 12, label.yMin - 127.71 + (960 + y) / 12);
      const colors = Object.keys(ink).filter(c => matches(rgb, ink[c]));
      assert.equal(colors.length, 1, 'Hakuken ' + id + ' ' + key + ' RGB(' + rgb + ')');
      return colors[0];
    }).join('');
    const shown = expected.get(signature);
    assert(shown, 'Unrecognized Hakuken diagram ' + id + ' ' + signature);
    if (id !== shown) discrepancies.push({ id, shown });
  }
  // Object 16 is printed twice. The chart and 1L3T independently agree on Tb+.
  assert.deepEqual(discrepancies, [{ id: 'Tb+', shown: 'Ts+' }], 'Hakuken diagram discrepancies');
  return discrepancies;
}

function verifyNotation(image: Buffer) {
  const read = pixel(image);
  const ink: Record<string, number> = {
    f: 0xdeff26, l: 0x0fcc09, r: 0xff9900, d: 0x8830e3,
    e: 0xd80f0f, i: 0x2997fd, u: 0x666666, b: 0xffffff,
  };
  const demos = ['{U,BR}', '{F,BL}', '{B,BR}', '{B,R}'];
  for (const [i, x] of [298, 542, 841, 1087, 1388, 1633, 1933, 2178].entries()) {
    const alg = i % 2 ? demos[(i - 1) / 2] : '';
    const state = ftoEifStickerState(toEif(alg));
    const coords = i === 5 ? [[0, -54], [-53, 7], [54, 2], [0, -5]] : [[0, -45], [-57, -15], [58, -15], [0, 15]];
    for (const [j, [dx, dy]] of coords.entries()) {
      const key = ((i === 5 ? 'ulrf' : 'flrd')[j] + '1') as Key;
      check(read(x + dx, 1140 + dy), ink[state[key]], 'notation ' + alg + ' ' + key);
    }
  }
  const equivalents = ['{L,R}', '{R,L}', '{BL,F}', '{BR,F}', '{U,BR}', '{U,BL}', '{F,BR}', '{BR,U}', '{BL,U}', '{F,BL}'];
  for (const [i, alg] of equivalents.entries()) {
    const old = ['T', 'Fo', 'Uo', 'Ro', 'Lo'][Math.floor(i / 2)] + (i % 2 ? "'" : '');
    assert.deepEqual(ftoEifStickerPermutation(toEif(old)), ftoEifStickerPermutation(toEif(alg)), old);
  }
}

/** Re-read all five originals. No generated SVG or algorithm is used as a pixel oracle. */
export async function verifyPosters(directory: string) {
  verifyPairs(await jpeg(directory, '一图流速通FTO-1LP-4.0.jpg', 3508), await jpeg(directory, 'FTO-1L3T-命名系统介绍.jpg', 3508));
  verifyTcpChart(await jpeg(directory, '一图流速通FTO-TCP-5.0.jpg', 2481));
  verifyNotation(await jpeg(directory, '一图流速通FTO-符号体系2.0.jpg', 2481));
  return verifyHakuken(join(directory, "Hakuken's TCP - TCP.pdf"));
}
