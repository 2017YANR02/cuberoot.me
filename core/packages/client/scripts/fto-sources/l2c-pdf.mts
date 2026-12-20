// Run in core/: node --import tsx packages/client/scripts/fto-sources/l2c-pdf.mts [file.pdf]
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { renderL2cSvg } from '@cuberoot/puzzle-render-core/fto-l2c-diagram';
import { l2cDiagrams, l2cFile, l2cInk, solvedL2c } from './l2c-data';
import { l2cCases } from './l2c';
import { pdfPage, pdfWords } from './pdf';

// Probe the interiors of the triangles in reading order, independently of
// SVG element IDs and sticker coordinates in the simulator.
const sectors = [[-14, -23], [14, -23], [27, 0], [14, 23], [-14, 23], [-27, 0]];
const tips = [[-24, -41], [47, 0], [-24, 41]];
const sheetScale = 779.8 / 1000; // points per sample unit
const rows = [[4], [4, 4], [4, 4, 4], [4, 2], [4, 4, 4], [4, 4]];

type Pixel = (x: number, y: number) => number[];

function checkHex(read: Pixel, x: number, y: number, scale: number, expected: string, label: string) {
  for (const [i, mark] of Array.from(expected).entries()) {
    const [dx, dy] = [...sectors, ...tips][i];
    const rgb = read(x + scale * dx, y + scale * dy);
    const hex = mark === '?' ? '#e7e6e6' : l2cInk[mark];
    const target = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
    assert(target.every((v, c) => Math.abs(v - rgb[c]) <= 3),
      `${label} sector ${i + 1}: expected ${hex}, found RGB(${rgb})`);
  }
}

export async function verifyL2cPdf(file: string) {
  const words = pdfWords(file);
  assert.equal(words.length, rows.length, l2cFile);
  const cases = l2cCases();
  let index = 0;
  for (const [offset, counts] of rows.entries()) {
    const page = offset + 1;
    const pixel = pdfPage(file, page);
    const read: Pixel = (x, y) => pixel(x * sheetScale, y * sheetScale);
    if (page === 1) {
      checkHex(read, 93, 221, 1, solvedL2c[0] + solvedL2c[2].slice(0, 3), 'Solved top');
      checkHex(read, 93, 332, 1, solvedL2c[1] + solvedL2c[2].slice(3), 'Solved bottom');
    }
    for (const [row, columns] of counts.entries()) {
      const y = page === 1 ? 548 : 119 + row * (page === 2 ? 327 : 309);
      for (let col = 0; col < columns; col++, index++) {
        const [sourcePage, top, bottom, alg, outer = ''] = l2cDiagrams[index];
        const { id, setup } = cases[index];
        const label = `${l2cFile} p.${page} r${row + 1}c${col + 1} ${id}`;
        assert.equal(sourcePage, page, label);
        // The fourth diagram on page 4 is offset within its cell.
        const left = 95 + 163.56 * col;
        const x = page === 4 && col === 3 ? left + 12 : left;
        checkHex(read, x, y, 1, top + outer.slice(0, 3), label + ' top');
        checkHex(read, x, y + 111, 1, bottom + outer.slice(3), label + ' bottom');
        const printed = words[offset].filter(w =>
          Math.abs((w.xMin + w.xMax) / (2 * sheetScale) - left - 6) < 81
          && Math.abs((w.yMin + w.yMax) / (2 * sheetScale) - y - 198) < 31)
          .sort((a, b) => Math.abs(a.yMin - b.yMin) > 3 ? a.yMin - b.yMin : a.xMin - b.xMin)
          .map(w => w.text).join(' ');
        assert.equal(printed, alg, label);

        const { data, info } = await sharp(Buffer.from(renderL2cSvg(setup)))
          .removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const svg: Pixel = (px, py) => {
          const pos = (Math.round(py) * info.width + Math.round(px)) * info.channels;
          return [...data.subarray(pos, pos + 3)];
        };
        checkHex(svg, 111, 61, 50 / 46, top + (outer.slice(0, 3) || '???'), label + ' SVG top');
        checkHex(svg, 111, 183, 50 / 46, bottom + (outer.slice(3) || '???'), label + ' SVG bottom');
      }
    }
  }
  assert.equal(index, cases.length);
  return index;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2] ?? fileURLToPath(new URL('../../../../../.local-data/fto/2026-12-19/' + l2cFile, import.meta.url));
  void verifyL2cPdf(file).then(count => {
    console.log(`L2C: ${count} diagrams, algorithms and rendered SVGs verified`);
  });
}
