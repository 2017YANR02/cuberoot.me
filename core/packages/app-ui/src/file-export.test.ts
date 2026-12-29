import { describe, expect, it, vi } from 'vitest';
import { receiveEmbeddedExport, shareOrDownloadBackup } from './file-export';
import type { InstalledAppHost } from './platform';

describe('installed file export', () => {
  it.each(['json', 'csv', 'txt'])('passes lossless %s content to the host and waits for completion', async ext => {
    let finish!: () => void;
    const exportFile = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const host = { exportFile, isInstalled: () => true } as unknown as InstalledAppHost;
    const text = '中文,😀\n"R U"\n'; let complete = false;
    const operation = shareOrDownloadBackup(host, text, { filename: `test.${ext}`, mime: 'text/plain' }).then(() => { complete = true; });
    expect(exportFile).toHaveBeenCalledWith(text, `test.${ext}`, 'text/plain');
    expect(complete).toBe(false); finish(); await operation; expect(complete).toBe(true);
  });
  it('does not fall back to browser download on native cancellation or failure', async () => {
    const error = new DOMException('cancelled', 'AbortError');
    const host = { exportFile: vi.fn().mockRejectedValue(error), isInstalled: () => true } as unknown as InstalledAppHost;
    await expect(shareOrDownloadBackup(host, 'text')).rejects.toBe(error);
    host.exportFile = undefined;
    await expect(shareOrDownloadBackup(host, 'text')).rejects.toThrow('Native file export unavailable');
  });
});

it('acknowledges PDF picker cancellation separately from failure and rejects paths', async () => {
  const { MOBILE_PDF_EXPORT } = await import('@cuberoot/shared/mobile-embed');
  const port = { postMessage: vi.fn(), close: vi.fn() };
  const data = { type: MOBILE_PDF_EXPORT, pdf: new Blob(['%PDF-'], {type:'application/pdf'}), filename:'../bad.pdf' };
  const event = { data, ports: [port] } as unknown as MessageEvent;
  const save = vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError'));
  expect(receiveEmbeddedExport(event, save)).toBe(true);
  expect(save).not.toHaveBeenCalled();
  expect(port.postMessage).toHaveBeenCalledWith('error');
  data.filename = 'question.pdf';
  expect(receiveEmbeddedExport(event, save)).toBe(true);
  await Promise.resolve();
  expect(port.postMessage.mock.calls.map(([status]) => status)).toEqual(['error', 'accepted', 'cancelled']);
});

describe('embedded file downloads', () => {
  it.each([
    ['answer.pdf', 'application/pdf'], ['照片.JPG', 'image/jpeg'], ['rounds.ics', 'text/calendar'],
    ['table.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['zip.zip', 'application/zip'], ['report.csv', 'text/csv'],
  ])('delivers %s byte-for-byte with the right picker type', async (filename, mime) => {
    const port = { postMessage: vi.fn(), close: vi.fn() };
    const blob = new Blob([new Uint8Array([0, 255, 128, 12])]);
    const save = vi.fn(async (_file: Blob, _filename: string) => {});
    const event = { data: { type: 'cuberoot:mobile:file-export', filename, blob }, ports: [port] };
    expect(receiveEmbeddedExport(event as unknown as MessageEvent, save)).toBe(true);
    const [saved, name] = save.mock.calls[0];
    expect(name).toBe(filename);
    expect(saved.type).toBe(mime);
    expect(await saved.arrayBuffer()).toEqual(await blob.arrayBuffer());
    expect(port.postMessage.mock.calls.flat()).toEqual(['accepted', 'saved']);
  });

  it('refuses paths, executable names and oversized or empty data', () => {
    const blob = new Blob(['x']);
    const large = new Blob([new Uint8Array(32 * 1024 * 1024 + 1)]);
    const save = vi.fn();
    const failure = vi.fn();
    for (const [filename, file] of [['../a.csv', blob], ['bad.exe', blob], ['a.png', large], ['a.png', new Blob()]]) {
      const port = { postMessage: vi.fn(), close: vi.fn() };
      const event = { data: { type: 'cuberoot:mobile:file-export', filename, blob: file }, ports: [port] };
      expect(receiveEmbeddedExport(event as unknown as MessageEvent, save, failure)).toBe(true);
      expect(port.postMessage).toHaveBeenCalledWith('error');
    }
    expect(failure).toHaveBeenCalledTimes(4);
    expect(save).not.toHaveBeenCalled();
  });
});
