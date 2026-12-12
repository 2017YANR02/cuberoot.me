import { expect, it, vi } from 'vitest';
import { assistantMetadata, assistantXmp } from '@/lib/assistant-provenance';
import { detectVideoAi, detectVideoAiFromReader, readVideoAiFromReader } from '@cuberoot/shared/forum-ai-video';

const text = (value: string) => new TextEncoder().encode(value);
const size = (n: number) => new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]);
const raw = (...parts: (string | Uint8Array)[]) => new Uint8Array(parts.flatMap(part =>
  Array.from(typeof part === 'string' ? text(part) : part)));
const box = (type: string | Uint8Array, ...parts: (string | Uint8Array)[]) => {
  const body = raw(...parts);
  return raw(size(8 + body.length), type, body);
};
const record = assistantMetadata('video1');
const label = JSON.stringify(JSON.parse(record).AIGC);
const data = (value: string) => box('data', size(1), size(0), value);
const ftyp = box('ftyp', 'isom', size(0));
const readProduction = (bytes: Uint8Array) =>
  readVideoAiFromReader(bytes.length, async (offset, length) => bytes.subarray(offset, offset + length));

it('seeks to trailing MP4 mdta values without reading an extended-size media payload', async () => {
  const keys = box('keys', size(0), size(1), box('mdta', 'AIGC'));
  const list = box('ilst', box(size(1), data(label)));
  const tail = box('moov', box('udta', box('meta', size(0), keys, list)));
  const file = new Blob([ftyp, size(1), 'mdat', size(0), size(2 ** 21 + 16), new Uint8Array(2 ** 21), tail]);
  const spy = vi.spyOn(file, 'slice');
  expect(await detectVideoAi(file)).toBe(true);
  expect(spy.mock.calls.every(([a,b]) => b! <= ftyp.length + 16 || a! >= file.size - tail.length)).toBe(true);
});

it('recognizes MOV XMP, iTunes comments and custom fields', async () => {
  const freeform = box('----', box('name', size(0), 'AIGC'), data(label));
  for (const item of [
    box('XMP_', assistantXmp('video1')),
    box('meta', box('ilst', freeform)),
    box('meta', size(0), box('ilst', box(raw(new Uint8Array([169]), 'cmt'), data(record)))),
    box('AIGC', label),
  ]) {
    expect(await detectVideoAi(new Blob([ftyp, box('moov', box('udta', item))]))).toBe(true);
  }
});

it('signals incomplete checks when metadata exceeds the read budget', async () => {
  const video = new Blob([ftyp, size(8 + 2 ** 20), 'XMP_', new Uint8Array(2 ** 20)]);
  await expect(detectVideoAi(video)).rejects.toThrow(RangeError);
});

it('ignores unmarked values and media bytes', async () => {
  for (const part of [
    box('mdat', record), box('free', record), box('uuid', size(0), assistantXmp('video1')),
    box('AIGC', 'not JSON'),
    box('meta', size(0), box('ilst', box('test', data(label)))),
  ]) expect(await detectVideoAi(new Blob([ftyp, part]))).toBe(false);
});

it('signals unknown containers and invalid or truncated MP4 lengths', async () => {
  for (const file of [
    new Uint8Array(7), new Uint8Array(20), box('test', record), raw(ftyp, size(6)),
    raw(ftyp, size(1024), 'AIGC', label), raw(ftyp, size(2), 'mdat', box('AIGC', label)),
    raw(ftyp, size(1), 'mdat', size(0)), raw(ftyp, box('moov', size(1))),
  ]) await expect(detectVideoAi(new Blob([file]))).rejects.toThrow(RangeError);
});

it('detects WebM SimpleTag values in an unknown-length segment and skips clusters', async () => {
  const element = (id: number[], body: Uint8Array) =>
    raw(new Uint8Array([...id, 0x40 | body.length >> 8, body.length & 255]), body);
  const ebml = element([0x1a, 0x45, 0xdf, 0xa3], element([0x42, 0x82], text('webm')));
  const segment = new Uint8Array([0x18, 0x53, 0x80, 0x67, 0xff]);
  const tag = element([0x67, 0xc8], raw(element([0x45, 0xa3], text('AIGC')), element([0x44, 0x87], text(label))));
  const tags = element([0x12, 0x54, 0xc3, 0x67], element([0x73, 0x73], tag));
  const cluster = element([0x1f, 0x43, 0xb6, 0x75], tags);
  expect(await detectVideoAi(new Blob([ebml, segment, cluster]))).toBe(false);
  for (const file of [ebml, raw(ebml, segment, tags.subarray(0, -1)), raw(ebml, segment, cluster, size(0))]) {
    await expect(detectVideoAi(new Blob([file]))).rejects.toThrow(RangeError);
  }
  expect(await detectVideoAi(new Blob([ebml, segment, cluster, tags]))).toBe(true);
  expect(await readProduction(raw(ebml, segment, cluster, tags))).toEqual({
    Label: '1', ContentProducer: JSON.parse(label).ContentProducer, ProduceID: 'video1', ReservedCode1: '',
  });
});

it('enforces server reader limits before scheduling I/O and rejects truncated reads', async () => {
  const file = raw(ftyp, box('moov', box('udta', box('AIGC', label))));
  const read = async (offset: number, length: number) => file.subarray(offset, offset + length);
  expect(await detectVideoAiFromReader(file.length, read)).toBe(true);
  await expect(detectVideoAiFromReader(file.length, async () => size(0))).rejects.toThrow('Incomplete video read');
  const huge = raw(size(2 ** 21), 'XMP_');
  const source = vi.fn(async (offset: number, length: number) => huge.subarray(offset, offset + length));
  await expect(detectVideoAiFromReader(2 ** 21, source)).rejects.toThrow('Video metadata limit');
  expect(source.mock.calls).toEqual([[0, 4], [0, 8]]);
});

it('returns the original production fields from QuickTime keys and skips media data', async () => {
  const original = { Label: '3', ContentProducer: 'original', ProduceID: '00042', ReservedCode1: '123' };
  const keys = box('keys', size(0), size(1), box('mdta', 'AIGC'));
  const list = box('ilst', box(size(1), data(JSON.stringify({ ...original, ReservedCode2: 'ignore' }))));
  const payload = raw(ftyp, box('mdat', record));
  expect(await readProduction(payload)).toBeNull();
  expect(await readProduction(raw(payload, box('moov', box('meta', size(0), keys, list))))).toEqual(original);
});
