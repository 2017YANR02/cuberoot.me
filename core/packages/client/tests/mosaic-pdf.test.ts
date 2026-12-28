import { afterEach, expect, it, vi } from 'vitest';
import { generatePdf } from '@/app/[lang]/mosaic/_components/pdf/composer';
import { DEFAULT_PALETTE } from '@/app/[lang]/mosaic/_components/engine/palette';
import { DEFAULT_PDF_CONFIG } from '@/app/[lang]/mosaic/_components/state/types';
import { saveBlob } from '@/lib/puzzle-image/image-export';

vi.mock('@/lib/puzzle-image/image-export', () => ({ saveBlob: vi.fn() }));
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

it('prints black labels on white cells, continues past Z and dates the download locally', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 1, 3, 0, 1));
  const data = new Uint8ClampedArray(27 * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  await generatePdf({
    mosaic: { data, width: 27, height: 1, colorSpace: 'srgb' },
    miniatureDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    cubeDimen: 1,
    palette: DEFAULT_PALETTE,
    config: { ...DEFAULT_PDF_CONFIG, blockHeightCubes: 1, blockWidthCubes: 1, bwPrinter: true },
    fileName: 'black',
  });

  const [blob, filename] = vi.mocked(saveBlob).mock.calls[0];
  expect(filename).toBe('Mosaic black 2026-02-03.pdf');
  const pdf = await blob.text();
  expect(pdf).toContain('(AA) Tj');
  expect(pdf).toContain('(AA1) Tj');
  // Read actual uncompressed PDF drawing commands for each black sticker (D).
  expect(pdf.match(/1\. g\n[^\n]+ re\nB\nBT\n[^\n]+ Tf\n[^\n]+ TL\n0\. g\n[^\n]+ Td\n\(D\) Tj/g)).toHaveLength(27);
});
