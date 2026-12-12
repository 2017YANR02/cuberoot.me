import { readAiMetadata, type AiProduction } from './forum-ai-metadata.ts';

// Seek directly to metadata, even when moov follows a large mdat. Bound both
// bytes and seeks for malformed files with very large or many tiny boxes.
type Read = (offset: number, length: number) => Promise<Uint8Array>;
const decoder = new TextDecoder();
const uint32 = (bytes: Uint8Array, offset = 0) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset);
const isAiKey = (key: string) => /(?:^|[.:])AIGC$/i.test(key.trim());

function invalid(): never {
  throw new RangeError('Incomplete or unsupported video metadata');
}

interface Box { type: string; index: number; start: number; end: number }

async function* boxes(read: Read, offset: number, limit: number): AsyncGenerator<Box> {
  while (offset + 8 <= limit) {
    const header = await read(offset, 8);
    const type = String.fromCharCode(...header.subarray(4));
    let size = uint32(header);
    let start = offset + 8;
    if (size === 1) {
      if (start + 8 > limit) invalid();
      const wide = await read(start, 8);
      size = uint32(wide) * 2 ** 32 + uint32(wide, 4);
      start += 8;
    } else if (size === 0) size = limit - offset;
    const end = offset + size;
    if (end < start || end > limit) invalid();
    yield { type, index: uint32(header, 4), start, end };
    offset = end;
  }
  if (offset !== limit) invalid();
}

function readValues(values: Uint8Array[], named: boolean): AiProduction | null {
  for (const value of values) {
    const record = readAiMetadata(value, named);
    if (record) return record;
  }
  return null;
}

// QuickTime mdta keys use 1-based indexes into the keys table. iTunes
// free-form items instead use a name box with a four-byte version/flags prefix.
async function metadata(read: Read, start: number, end: number): Promise<AiProduction | null> {
  const keys = new Set<number>();
  const items: Box[] = [];
  for await (const box of boxes(read, start, end)) {
    if (box.type === 'keys') {
      let index = 0;
      for await (const key of boxes(read, box.start + 8, box.end)) {
        index++;
        if (key.type === 'mdta' && isAiKey(decoder.decode(await read(key.start, key.end - key.start)))) keys.add(index);
      }
    } else if (box.type === 'ilst') {
      for await (const item of boxes(read, box.start, box.end)) items.push(item);
    }
  }
  for (const item of items) {
    let named = keys.has(item.index) || isAiKey(item.type);
    const values: Uint8Array[] = [];
    for await (const field of boxes(read, item.start, item.end)) {
      if (field.type === 'name' && field.start + 4 < field.end) {
        named ||= isAiKey(decoder.decode(await read(field.start + 4, field.end - field.start - 4)));
      }
      if (field.type === 'data' && field.start + 8 < field.end) {
        values.push(await read(field.start + 8, field.end - field.start - 8));
      }
    }
    const record = readValues(values, named);
    if (record) return record;
  }
  return null;
}

const xmpId = [0xbe, 0x7a, 0xcf, 0xcb, 0x97, 0xa9, 0x42, 0xe8, 0x9c, 0x71, 0x99, 0x94, 0x91, 0xe3, 0xaf, 0xac];

async function mp4(read: Read, start: number, end: number, depth = 0): Promise<AiProduction | null> {
  if (depth > 5) throw new RangeError('Video nesting limit');
  let recognized = false;
  for await (const box of boxes(read, start, end)) {
    const size = box.end - box.start;
    if (['ftyp', 'moov', 'mdat', 'moof', 'styp'].includes(box.type)) recognized = true;
    if ((box.type === 'meta' && size < 4) || (box.type === 'uuid' && size < 16)) invalid();
    let record: AiProduction | null = null;
    if (['moov', 'trak', 'udta'].includes(box.type)) {
      record = await mp4(read, box.start, box.end, depth + 1);
    } else if (box.type === 'meta' && size >= 4) {
      // ISO meta is a FullBox, older QuickTime meta begins directly with hdlr.
      const prefix = await read(box.start, 4);
      record = await metadata(read, box.start + (uint32(prefix) === 0 ? 4 : 0), box.end);
    } else if (box.type === 'uuid' && size > 16) {
      const id = await read(box.start, 16);
      if (xmpId.every((byte, i) => byte === id[i])) record = readAiMetadata(await read(box.start + 16, size - 16));
    } else if (isAiKey(box.type) || ['XMP_', 'xml ', '©cmt', '©des', 'desc'].includes(box.type)) {
      record = readAiMetadata(await read(box.start, size), isAiKey(box.type));
    }
    if (record) return record;
  }
  if (!depth && !recognized) invalid();
  return null;
}

// EBML element IDs retain their width bit. Sizes strip it and may use
// all ones for an unknown-length Segment in streaming WebM.
async function webm(read: Read, offset: number, limit: number, depth = 0): Promise<AiProduction | null> {
  if (depth > 8) throw new RangeError('Video nesting limit');
  let named = false;
  let segment = false;
  const values: Uint8Array[] = [];
  while (offset + 2 <= limit) {
    const header = await read(offset, Math.min(12, limit - offset));
    if (header.length < 2) invalid();
    const idWidth = Math.clz32(header[0]) - 23;
    if (idWidth > 4 || idWidth >= header.length) invalid();
    const sizeWidth = Math.clz32(header[idWidth]) - 23;
    if (sizeWidth > 8 || idWidth + sizeWidth > header.length) invalid();
    let id = 0;
    for (let i = 0; i < idWidth; i++) id = id * 256 + header[i];
    const mask = 255 >> sizeWidth;
    let size = header[idWidth] & mask;
    let unknown = size === mask;
    for (let i = 1; i < sizeWidth; i++) {
      const byte = header[idWidth + i];
      unknown &&= byte === 255;
      size = size * 256 + byte;
    }
    offset += idWidth + sizeWidth;
    if (unknown && id === 0x18538067) size = limit - offset;
    else if (unknown || size > limit - offset) invalid();
    if (id === 0x18538067) segment = true;
    // Segment, Tags, Tag, SimpleTag. Skip Cluster and binary media.
    if ([0x18538067, 0x1254c367, 0x7373, 0x67c8].includes(id)) {
      const record = await webm(read, offset, offset + size, depth + 1);
      if (record) return record;
    } else if (id === 0x45a3) {
      named = isAiKey(decoder.decode(await read(offset, size)));
    } else if (id === 0x4487 || id === 0x4485) {
      values.push(await read(offset, size));
    }
    offset += size;
  }
  if (offset !== limit || (!depth && !segment)) invalid();
  return readValues(values, named);
}

/** The reader must return exactly the requested range, or reject. */
export async function readVideoAiFromReader(size: number, source: Read): Promise<AiProduction | null> {
  if (!Number.isSafeInteger(size) || size < 0) throw new RangeError('Invalid video size');
  if (size < 8) invalid();
  let budget = 1024 * 1024;
  let seeks = 1024;
  const read: Read = async (offset, length) => {
    if (--seeks < 0 || length > budget || length < 0 || offset < 0 || length > size - offset) {
      throw new RangeError('Video metadata limit');
    }
    budget -= length;
    if (!length) return new Uint8Array(0);
    const bytes = await source(offset, length);
    if (bytes.length !== length) throw new RangeError('Incomplete video read');
    return bytes;
  };
  const first = await read(0, 4);
  return uint32(first) === 0x1a45dfa3 ? webm(read, 0, size) : mp4(read, 0, size);
}

export async function detectVideoAiFromReader(size: number, source: Read): Promise<boolean> {
  return (await readVideoAiFromReader(size, source)) !== null;
}

export function detectVideoAi(file: Blob): Promise<boolean> {
  return detectVideoAiFromReader(file.size, async (offset, length) =>
    new Uint8Array(await file.slice(offset, offset + length).arrayBuffer()));
}
