import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

export type PdfWord = { text: string; xMin: number; yMin: number; xMax: number; yMax: number };
export type PdfPixel = (x: number, y: number) => [number, number, number];

// Poppler's word boxes and the pixel reader use points from the page's top left.
// No intermediate images or untrusted XML document types need to be loaded.
export function pdfWords(file: string): PdfWord[][] {
  const html = execFileSync('pdftotext', ['-bbox', '-enc', 'UTF-8', file, '-'], {
    encoding: 'utf8', maxBuffer: 8 << 20, stdio: 'pipe',
  });
  const pages = Array.from(html.matchAll(/<page\b[^>]*>([\s\S]*?)<\/page>/g), page => {
    const words: PdfWord[] = [];
    for (const match of page[1].matchAll(/<word xMin="([^"]+)" yMin="([^"]+)" xMax="([^"]+)" yMax="([^"]+)">([^<]*)<\/word>/g)) {
      const [, x1, y1, x2, y2, content] = match;
      const text = content.replace(/&apos;|&#39;|[\u2019\u2032]/g, "'").replaceAll('&quot;', '"')
        .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
      words.push({ text, xMin: +x1, yMin: +y1, xMax: +x2, yMax: +y2 });
    }
    assert.equal(words.length, page[1].match(/<word\b/g)?.length ?? 0, file + ' word boxes');
    return words;
  });
  assert(pages.length > 0, file + ' missing page data');
  return pages;
}

/** One-based page number. Render one page at 144 dpi, returning raw RGB at a point. */
export function pdfPage(file: string, page: number): PdfPixel {
  assert(Number.isInteger(page) && page > 0);
  const bytes = execFileSync('pdftoppm', ['-f', String(page), '-singlefile', '-r', '144', file], {
    maxBuffer: 32 << 20, stdio: 'pipe',
  });
  const header = /^P6\s+(\d+)\s+(\d+)\s+255\r?\n/.exec(bytes.toString('ascii', 0, 64));
  assert(header, file + ' malformed PPM');
  const width = +header[1], height = +header[2], start = header[0].length;
  assert.equal(start + 3 * width * height, bytes.length, file + ' pixel count');
  return (x, y) => {
    const col = Math.floor(x * 2), row = Math.floor(y * 2);
    assert(col >= 0 && col < width && row >= 0 && row < height, file + ' sample outside page ' + page);
    const i = start + 3 * (row * width + col);
    return [bytes[i], bytes[i + 1], bytes[i + 2]];
  };
}
