import assert from 'node:assert/strict';
import { join } from 'node:path';
import { toEif } from './common';
import { pdfPage, pdfWords, type PdfWord } from './pdf';
import { currentBook, diagramBook, l3tEntries } from './l3t-data';
import { readDiagram, solution } from './l3t-state';
import { pairShapes } from './pairs';
import { recognitionMarks } from '../../lib/fto-recognition';
import type { FtoEifStickerKey as Key } from '@cuberoot/shared/fto-notation';

export { pdfPage, pdfWords, type PdfWord, type PdfPixel } from './pdf';

// Pixel centres on the 600 by 528 reference image, in l3t-state.ts slot order. A
// diagram is located by its own name in the PDF, not by its formula position.
const probes = [
  [194,121], [240,154], [360,154], [406,121], [300,248], [300,307],
  [129,84], [95,66], [505,66], [471,84], [300,415], [300,375],
  [182,68], [418,68], [145,141], [260,342], [455,141], [340,342],
  [300,62], [190,232], [410,232], [300,115], [240,225], [360,225],
  // The six edges beside the U, L and R centres and three outer tips.
  [217,50], [385,47], [139,181], [212,317], [461,184], [385,320],
  [53,41], [545,40], [300,462],
];
// The external sheet uses a different colour scheme to the web player.
const ink: Record<string, number[]> = {
  f: [242,206,99], u: [120,120,120], l: [91,160,78], r: [245,143,44],
  d: [177,124,159], e: [224,87,89], i: [80,120,164],
};
const x = (w: PdfWord) => (w.xMin + w.xMax) / 2;
const compact = (s: string) => s.replace(/\s/g, '');
function readCell(words: PdfWord[]) {
  return words.sort((a, b) => Math.abs(a.yMin - b.yMin) < 2 ? a.xMin - b.xMin : a.yMin - b.yMin)
    .map(w => w.text).join(' ').normalize('NFKC');
}

// PDF wraps differ from option breaks. Recover each printed run from the
// word boxes and check its parsed moves too: B R and BR differ by a space.
function checkLines(cell: string, expected: readonly string[], ref: string) {
  assert.equal(compact(cell), compact(expected.join('')), ref);
  const words = cell.split(/\s+/);
  for (const line of expected) {
    const length = compact(line).length;
    let actual = '';
    while (words.length && compact(actual).length < length) actual += ' ' + words.shift();
    assert.equal(compact(actual), compact(line), ref);
    assert.equal(toEif(actual), toEif(line), ref);
  }
  assert.equal(words.length, 0, ref);
}

// 2026 uses one recognition key per family. Check yellow, pink, cyan,
// green and blue separately from the full-colour individual cases.
const top = [
  [122,117], [145,128], [168,117], [191,128], [214,117],
  [145,156], [168,169], [191,156], [168,197],
  [89,99], [100,97], [236,97], [246,98], [160,224], [168,233],
];
const topSlots = ['f1','f2','f3','f4','f5','f6','f7','f8','f9','e1','e2','i4','i5','d7','d9'];
const sideProbes: [Key, number, number][] = [
  ['d1',121,206], ['d2',138,211], ['d4',198,211], ['d5',215,206], ['d6',144,220], ['d8',192,220],
  ['l1',107,126], ['l3',115,148], ['l4',129,166], ['l8',138,188], ['l9',153,206],
  ['r1',230,126], ['r2',207,166], ['r3',222,148], ['r5',184,206], ['r6',199,188],
];
const beta6Choices: Record<string, string[]> = {
  'Vc+': ["R' U' R' L R L' U R L R' L' B' R B"],
  'Va-': ["[U'] R U R B' R' B U' R B' R' B L R L' R", "L U L R' L' R U' L' R' L R B L' B'"],
  Vs0: ["{R, D} D' R' U' H S U R D"],
};

function checkBeta(folder: string, prior: boolean) {
  const name = prior ? 'FTO-1L3T-2026-beta6.pdf' : currentBook;
  const path = join(folder, name);
  const book = pdfWords(path);
  const offset = prior ? 1 : 0;
  assert.equal(book.length, 11 + offset);
  for (const [i, shape] of pairShapes.entries()) {
    const pixels = pdfPage(path, Math.min(i + 1, 11) + offset);
    const dy = i === 11 ? 333.4 : i === 0 && !prior ? 61.25 : 0;
    const yellow = topSlots.filter((_, j) => {
      const [r, g, b] = pixels(top[j][0], top[j][1] + dy);
      return r >= 220 && g >= 220 && b <= 20;
    });
    assert.deepEqual(yellow.sort(), shape.mask, name + ' yellow ' + shape.id);
    const letter = 'OVQJLWBZSTXY'[i];
    const { highlights } = recognitionMarks(letter);
    const probes: [Key, number, number][] = topSlots.map((key, j) => [key as Key, top[j][0], top[j][1]]);
    for (const [key, px, py] of probes.concat(sideProbes)) {
      const fill = highlights[key] ?? (shape.mask.includes(key) ? '#ffff00' : '#808080');
      const rgb = pixels(px, py + dy);
      const target = [1, 3, 5].map(j => Number.parseInt(fill.slice(j, j + 2), 16));
      assert(rgb.every((v, j) => Math.abs(v - target[j]) <= 24), name + ' ' + letter + ' marker ' + key + ' ' + rgb);
    }
  }

  let rows = 0;
  const failed: string[] = [];
  for (const [id, page, , samples, choices] of l3tEntries) {
    const words = book[page - 1 + offset];
    // Four labels on the V page of beta6 incorrectly used Z, fixed in 6.2.
    const tag = prior && ['Va0', 'Vs+', 'Vs-', 'Vs0'].includes(id) ? 'Z' + id.slice(1) : id;
    const label = words.find(w => w.text === tag);
    assert(label, id + ' ' + name);
    // Names with a third line (e.g. the 3-cycle caption) sit 9 pt higher.
    const cy = label.yMin + (['Ob0', 'Oc0', 'Oa0', 'Os+', 'Os-'].includes(id) ? 18 : 9);
    const cell = words.filter(w => Math.abs(w.yMin - cy) < 17.5
      && (x(label) < 300 ? x(w) > 84 && x(w) < 297 : x(w) > 343));
    const ref = name + '#' + (page + offset);
    const lines = prior ? beta6Choices[id] ?? choices : choices;
    checkLines(readCell(cell), lines, ref + ' ' + id);
    const state = readDiagram(id, samples);
    for (const raw of lines) {
      if (!solution(state, raw, ref)) failed.push(id);
      rows++;
    }
  }
  assert.deepEqual(failed, ['Zs+'], name);
  return { name, rows, failed };
}

function checkBook(folder: string, version: string) {
  const name = 'FTO-L3T ' + version + '.pdf';
  const path = join(folder, name);
  const book = pdfWords(path);
  assert.equal(book.length, 18, name);
  const failed: string[] = [];
  let rows = 0;
  for (let p = 2; p <= book.length; p++) {
    const words = book[p - 1];
    const pixel = pdfPage(path, p);
    for (const [id, , q, samples, , alg] of l3tEntries) {
      if (p !== q) continue;
      // Until 2.2, two entries in the J/L section repeated the Z/S IDs.
      const tag = Number(version) < 2.2 && id === 'Jr+' ? 'Zr+'
        : Number(version) < 2.2 && id === 'Ll-' ? 'Sl-' : id;
      const label = words.find(w => w.text.endsWith(tag));
      assert(label, id + ' ' + name);
      const left = x(label) < 421;
      const cell = words.filter(w => w.yMin > label.yMin + 25 && w.yMin < label.yMin + 152
        && (left ? x(w) > 196 && x(w) < 420 : x(w) > 593 && x(w) < 818));
      const source = name + '#' + p;
      const ref = source + ' ' + id;
      const raw = readCell(cell);
      assert(raw.length, ref);
      if (name === diagramBook) checkLines(raw, [alg], ref);
      const anchors = [...samples.slice(18, 21)].map(c => c + c).join('') + 'eid';
      const colors = samples + anchors;
      assert.equal(probes.length, colors.length);
      for (const [i, [px, py]] of probes.entries()) {
        const rgb = pixel((left ? 24 : 421) + px * 0.2834, label.yMin + 12.7 + py * 0.2834);
        const expected = ink[colors[i]];
        assert(expected && rgb.every((n, j) => Math.abs(n - expected[j]) <= 32),
          ref + ' sticker ' + (i + 1) + ' got ' + rgb.join(',') + ', expected ' + expected);
      }
      if (!solution(readDiagram(id, samples), raw, source)) failed.push(id);
      rows++;
    }
  }
  assert.equal(rows, 179, name);
  return { name, rows, failed };
}

/** Replay every printing. Only the two separately curated tables 2.8 and 6.2
 * supply live candidates. Earlier revisions remain reproducible evidence. */
export function verifyL3tPdfs(archiveDirectory: string) {
  // Number of printed solutions that do not match their figure as-is.
  // Some work from a different starting grip. They remain excluded.
  const editions = {
    '1.0': 20, '1.1': 21, '2.0': 24, '2.1': 22, '2.2': 19,
    '2.3': 17, '2.4': 15, '2.5': 15, '2.6': 14, '2.8': 11,
  };
  return [
    checkBeta(archiveDirectory, false), checkBeta(archiveDirectory, true),
    ...Object.entries(editions).map(([version, count]) => {
      const book = checkBook(archiveDirectory, version);
      assert.equal(book.failed.length, count, book.name + ' ' + book.failed.join(' '));
      return book;
    }),
  ];
}
