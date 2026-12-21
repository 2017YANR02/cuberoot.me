import assert from 'node:assert/strict';
import { join } from 'node:path';
import { colbtFile, lbtFile, lbtPages } from './lbt-data';
import { pdfPage, pdfWords, type PdfWord } from './pdf';

// Centres of the 36 printed triangles in each cell, in PDF points. The
// hexagonal template is relative to its upper left, the square to its centre.
const hexagon = [
  [11.6, 26.3], [23, 32.9], [34.4, 26.3], [45.7, 32.9], [57.1, 26.3],
  [23, 46], [34.4, 52.6], [45.7, 46], [34.4, 65.7],
  [34.4, 4.8], [23, 11.3], [34.4, 8.6], [45.7, 11.3], [11.7, 17.8],
  [23, 15.2], [34.4, 17.8], [45.7, 15.2], [57.1, 17.8],
  [64.5, 30.6], [53.1, 50.3], [61.1, 41.7], [64.5, 43.7], [41.8, 70],
  [49.7, 61.4], [53.1, 63.4], [61.1, 54.8], [64.4, 56.8],
  [4.3, 30.6], [4.3, 43.7], [7.7, 41.8], [15.6, 50.3], [4.3, 56.8],
  [7.7, 54.9], [15.6, 63.4], [19, 61.4], [27, 69.9],
];
const wedge = [
  [12.6, 0], [31.5, -18.9], [25.2, 0], [31.5, 18.9], [50.4, -37.8],
  [44.1, -18.9], [50.4, 0], [44.1, 18.9], [50.4, 37.8],
];
const square = [
  ...wedge, ...wedge.map(([x, y]) => [-y, x]),
  ...wedge.map(([x, y]) => [-x, y]), ...wedge.map(([x, y]) => [-y, -x]),
];
const inks: Record<string, number[]> = {
  '.': [0, 0, 0], w: [255, 255, 255], y: [255, 255, 0], r: [255, 0, 0],
  s: [128, 128, 128], b: [0, 0, 255],
};
const coInks = { ...inks, s: [170, 170, 170], b: [34, 102, 255], g: [68, 238, 0], o: [255, 128, 0] };

function captions(words: PdfWord[], cx: number, cy: number, co: boolean, wrap: boolean) {
  const relevant = words.filter(word => Math.abs((word.xMin + word.xMax) / 2 - cx) < (co ? 85 : 65.5)
    && word.yMin > cy + (co ? 75 : 31) && word.yMin < cy + (co ? 140 : 74));
  const lines: PdfWord[][] = [];
  for (const w of relevant.sort((a, b) => a.yMin - b.yMin)) {
    const line = lines.at(-1);
    if (line && w.yMin - line[0].yMin < 3) line.push(w);
    else lines.push([w]);
  }
  const result = lines.map(line => line.sort((a, b) => a.xMin - b.xMin).map(w => w.text).join(' '));
  return wrap ? [result.join(' ')] : result;
}

/** The offline audit needs the two original PDF files and Poppler. */
export function verifyLbtPdfs(archiveDirectory: string) {
  for (const file of [lbtFile, colbtFile]) {
    const path = join(archiveDirectory, file);
    const texts = pdfWords(path);
    const co = file === colbtFile;
    const ink: Record<string, number[]> = co ? coInks : inks;
    const samples = co ? square : hexagon;
    const pages = lbtPages.filter(p => p.file === file);
    assert.equal(texts.length, pages.length, file);
    if (!co) {
      // The grip, study order and exclusions come from the sheet's legends.
      const legends = texts.map(words => words.map(w => w.text).join(''));
      assert.match(legends[0], /CIF体系，黄色面为U，红色面为F.*必备技术优先学习/);
      assert.match(legends[1], /推荐进阶学习.*橙色背景.*优先考虑选取其他情况/);
      assert.match(legends[2], /好认但难遇到/);
      assert.match(legends[3], /尽量控掉或选取其他情况/);
    }
    for (const { page, rows, orange, cells } of pages) {
      const pixel = pdfPage(path, page);
      assert.equal(cells.length, rows.length * 4);
      for (const [i, [diagram, ...algs]] of cells.entries()) {
        const cx = co ? 122.9 + i % 4 * 170.07 : 101.5 + i % 4 * 130.7;
        const cy = rows[Math.floor(i / 4)];
        const label = file + '#' + page + ' cell ' + (i + 1);
        samples.forEach(([x, y], j) => {
          const rgb = pixel(cx + x - (co ? 0 : 34.4), cy + y - (co ? 0 : 39.5));
          const expected = ink[diagram[j]];
          assert(rgb.every((v, k) => Math.abs(v - expected[k]) < 12), label + ' sticker ' + (j + 1) + ' ' + rgb);
        });
        if (!co) {
          const [r, g, b] = pixel(cx - 46, cy);
          assert.equal(r > 225 && g < 217 && b < g, orange.includes(i + 1), label + ' orange');
        }
        assert.deepEqual(captions(texts[page - 1], cx, cy, co, page === 4), algs, label + ' moves');
      }
    }
  }
}
