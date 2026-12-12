import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { detectVideoAi } from '@cuberoot/shared/forum-ai-video';
import { serveMarkedVideo } from '../src/utils/forum_video_propagation.js';

let dir: string;
beforeAll(async () => {
  const scratch = fileURLToPath(new URL('../../../../.tmp/scratch/', import.meta.url));
  await mkdir(scratch, { recursive: true });
  dir = await mkdtemp(scratch + 'forum-video-propagation-');
});
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }); });

const mark = (id: string) => JSON.stringify({ AIGC: {
  Label: '1', ContentProducer: 'source', ProduceID: 'original', ReservedCode1: '',
  ContentPropagator: 'test', PropagateID: id, ReservedCode2: '',
} });
const metadata = mark('new');
const old = mark('previous');
const bytes = async (res: Response) => Buffer.from(await res.arrayBuffer());

function atom(type: string, body: Buffer) {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(body.length + 8);
  header.write(type, 4);
  return Buffer.concat([header, body]);
}

const mp4 = Buffer.concat([
  atom('ftyp', Buffer.from('isom')), atom('moov', atom('udta', atom('AIGC', Buffer.from(old)))),
  Buffer.from([0, 0, 0, 0]), Buffer.from('mdatVIDEO-FRAMES'),
]);
const webm = Buffer.concat([
  Buffer.from('1a45dfa38018538067', 'hex'),
  Buffer.from([0x80 + 100]), Buffer.from('1f43b675', 'hex'), Buffer.from([0x80 + 95]), Buffer.alloc(95),
]);

it.each([['video/mp4', mp4], ['video/quicktime', mp4], ['video/webm', webm]] as const)(
  'serves a single replaceable %s marker and complete byte ranges without modifying storage', async (mime, source) => {
    const filePath = dir + '/input';
    await writeFile(filePath, source);
    const input = { filePath, size: source.length, mime, headOnly: false };
    const full = await serveMarkedVideo(input, metadata);
    const output = await bytes(full);
    expect(full.status).toBe(200);
    expect(full.headers.get('Content-Length')).toBe(String(output.length));
    expect(output.includes(old)).toBe(false);
    expect(output.includes(metadata)).toBe(true);
    expect(await detectVideoAi(new Blob([new Uint8Array(output)]))).toBe(true);
    expect(await readFile(filePath)).toEqual(source);
    if (mime !== 'video/webm') {
      const offset = source.indexOf('mdat');
      expect(output.indexOf('mdat')).toBe(offset);
      expect(output.readUInt32BE(offset - 4)).toBe(source.length - offset + 4);
    }
    const head = await serveMarkedVideo({ ...input, headOnly: true }, metadata);
    expect(head.body).toBeNull();
    expect(head.headers.get('Content-Length')).toBe(String(output.length));
    const range = await serveMarkedVideo({ ...input, rangeHeader: 'bytes=5-' }, metadata);
    expect(range.status).toBe(206);
    expect(range.headers.get('Content-Range')).toBe(`bytes 5-${output.length - 1}/${output.length}`);
    expect(await bytes(range)).toEqual(output.subarray(5));
    const suffix = await serveMarkedVideo({ ...input, rangeHeader: 'bytes=-16' }, metadata);
    expect(await bytes(suffix)).toEqual(output.subarray(-16));
    const invalid = await serveMarkedVideo({ ...input, rangeHeader: `bytes=${output.length}-` }, metadata);
    expect(invalid.status).toBe(416);
    expect(invalid.headers.get('Content-Range')).toBe(`bytes */${output.length}`);
    await writeFile(filePath, output);
    const second = await bytes(await serveMarkedVideo({ ...input, size: output.length }, mark('next')));
    expect(second.toString().match(/PropagateID/g)).toHaveLength(1);
    expect(second.includes(mark('next'))).toBe(true);
  },
);

it('refuses malformed media rather than returning the original file', async () => {
  const filePath = dir + '/bad';
  const truncated = mp4.subarray(0, 25);
  await writeFile(filePath, truncated);
  const input = { filePath, size: truncated.length, mime: 'video/mp4', headOnly: false };
  await expect(serveMarkedVideo(input, metadata)).rejects.toThrow();
  await expect(serveMarkedVideo(input, '{}')).rejects.toThrow();
});

it('handles a streaming WebM segment with an eight-byte unknown length', async () => {
  const filePath = dir + '/stream.webm';
  const source = Buffer.concat([webm.subarray(0, 9), Buffer.from('01ffffffffffffff', 'hex'), webm.subarray(10)]);
  await writeFile(filePath, source);
  const output = await bytes(await serveMarkedVideo({ filePath, size: source.length, mime: 'video/webm', headOnly: false }, metadata));
  expect(output.readBigUInt64BE(9)).toBe((1n << 56n) + BigInt(output.length - 17));
  expect(await detectVideoAi(new Blob([new Uint8Array(output)]))).toBe(true);
});

it('fails closed on oversized metadata, even for HEAD', async () => {
  const filePath = dir + '/oversize.mp4';
  const source = Buffer.concat([atom('ftyp', Buffer.from('isom')), atom('AIGC', Buffer.alloc(1024 * 1024 + 1))]);
  await writeFile(filePath, source);
  await expect(serveMarkedVideo({ filePath, size: source.length, mime: 'video/mp4', headOnly: true }, metadata)).rejects.toThrow();
});

it('keeps captions mentioning AIGC and refuses to erase unrelated XMP fields', async () => {
  const filePath = dir + '/caption.mp4';
  const caption = Buffer.from('Introduction to AIGC');
  const source = Buffer.concat([atom('ftyp', Buffer.from('isom')), atom('desc', caption)]);
  const input = { filePath, size: source.length, mime: 'video/mp4', headOnly: false };
  await writeFile(filePath, source);
  expect((await bytes(await serveMarkedVideo(input, metadata))).includes(caption)).toBe(true);
  const mixed = Buffer.concat([source, atom('XMP_', Buffer.from(`<title>Other</title><cr:AIGC>${old}</cr:AIGC>`))]);
  await writeFile(filePath, mixed);
  await expect(serveMarkedVideo({ ...input, size: mixed.length }, metadata)).rejects.toThrow();
});

it('preserves WebM sibling tags and redirects the original Tags index without moving the cluster', async () => {
  const filePath = dir + '/index.webm';
  const ebml = (id: string, ...parts: Buffer[]) => {
    const body = Buffer.concat(parts);
    return Buffer.concat([Buffer.from(id, 'hex'), Buffer.from([0x40 + (body.length >> 8), body.length & 255]), body]);
  };
  const field = (key: string, value: string) => ebml('67c8', ebml('45a3', Buffer.from(key)), ebml('4487', Buffer.from(value)));
  const title = field('TITLE', 'AIGC discussion');
  const tags = ebml('1254c367', ebml('7373', title, field('AIGC', old)));
  const index = (pos: number) => ebml('114d9b74', ebml('4dbb',
    ebml('53ab', Buffer.from('1254c367', 'hex')), ebml('53ac', Buffer.from([pos]))));
  const seek = index(index(0).length);
  const cluster = ebml('1f43b675', Buffer.from('frames'));
  const source = Buffer.concat([ebml('1a45dfa3'), ebml('18538067', seek, tags, cluster)]);
  await writeFile(filePath, source);
  const result = await bytes(await serveMarkedVideo({ filePath, size: source.length, mime: 'video/webm', headOnly: false }, metadata));
  expect(result.indexOf(cluster)).toBe(source.indexOf(cluster));
  expect(result.includes(title)).toBe(true);
  expect(result.includes(old)).toBe(false);
  const pointer = result.indexOf(Buffer.from('53ac', 'hex'));
  expect(pointer).toBeGreaterThan(0);
  expect(result.readUIntBE(pointer + 3, result[pointer + 2] & 0x7f)).toBe(source.length - 12);
  expect(result.readUInt32BE(source.length)).toBe(0x1254c367);
  expect(result.toString('hex').match(/114d9b74/g)).toHaveLength(1);
});
