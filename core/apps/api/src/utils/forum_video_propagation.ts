import { openAsBlob } from 'node:fs';
import { open, type FileHandle } from 'node:fs/promises';
import { hasAiMetadata } from '@cuberoot/shared/forum-ai-metadata';
import { detectVideoAiFromReader } from '@cuberoot/shared/forum-ai-video';
import { ebmlElementAt, mp4AtomAt, parseVideoByteRange, type storedVideoResponse } from './video_upload.js';

function invalid(): never {
  throw new Error('Cannot safely rewrite video metadata');
}

function u32(value: number) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

function atom(type: string | Buffer, ...parts: Buffer[]) {
  const payload = Buffer.concat(parts);
  return Buffer.concat([u32(8 + payload.length), Buffer.from(type), payload]);
}

// Carry unrelated QuickTime keys forward alongside one UTF-8 AIGC value.
// Readers like FFmpeg resolve indexes against the first mdta table they see.
interface MetadataItem { key: Buffer; data: Buffer }
function mp4Label(json: Buffer, retained: MetadataItem[]) {
  const handler = atom('hdlr', Buffer.alloc(8), Buffer.from('mdta'), Buffer.alloc(13));
  const entries = [...retained, { key: atom('mdta', Buffer.from('AIGC')), data: atom('data', u32(1), u32(0), json) }];
  const keys = atom('keys', u32(0), u32(entries.length), ...entries.map(entry => entry.key));
  const list = atom('ilst', ...entries.map((entry, i) => atom(u32(i + 1), entry.data)));
  return atom('meta', u32(0), handler, keys, list);
}

function vint(size: number, width = 1) {
  while (width <= 8 && BigInt(size) >= (1n << BigInt(7 * width)) - 1n) width++;
  if (width > 8 || size < 0) invalid();
  const bytes = Buffer.alloc(8);
  bytes.writeBigUInt64BE((1n << BigInt(7 * width)) + BigInt(size));
  return bytes.subarray(8 - width);
}

function element(id: string, ...parts: Buffer[]) {
  const payload = Buffer.concat(parts);
  return Buffer.concat([Buffer.from(id, 'hex'), vint(payload.length), payload]);
}

function webmLabel(json: Buffer, retained: Buffer[]) {
  const tag = element('67c8', element('45a3', Buffer.from('AIGC')), element('4487', json));
  return element('1254c367', ...retained, element('7373', element('63c0'), tag));
}

function voidElement(size: number) {
  const length = vint(size - 2).length;
  return Buffer.concat([Buffer.from([0xec]), vint(size - 1 - length, length), Buffer.alloc(size - 1 - length)]);
}

// Only rewrite metadata in the served representation. Equal-sized placeholders
// keep chunk and seek offsets stable. Never scan video frames or audio packets.
class VideoLayout {
  private patches: { start: number; end: number; bytes: Buffer }[] = [];
  private readonly retained: MetadataItem[] = [];
  private remaining = 1024 * 1024;
  private elements = 1024;

  constructor(private readonly file: FileHandle, private readonly size: number) {}

  private async read(start: number, end: number) {
    if (end < start || (this.remaining -= end - start) < 0) invalid();
    const bytes = Buffer.alloc(end - start);
    if ((await this.file.read(bytes, 0, bytes.length, start)).bytesRead !== bytes.length) invalid();
    return bytes;
  }

  // Work only on a bounded metadata block. Unsupported table layouts fail
  // closed rather than copying stale provenance or discarding ordinary keys.
  private preserveMdta(bytes: Buffer): boolean {
    const children = (parent: Buffer, offset: number) => {
      const parts: Buffer[] = [];
      while (offset < parent.length) {
        if (--this.elements < 0 || offset + 8 > parent.length) invalid();
        const size = parent.readUInt32BE(offset) || parent.length - offset;
        if (size < 8 || size > parent.length - offset) invalid();
        parts.push(parent.subarray(offset, offset + size));
        offset += size;
      }
      return parts;
    };
    const fields = children(bytes, bytes.readUInt32BE() === 0 ? 4 : 0);
    const field = (name: string) => fields.find(part => part.toString('latin1', 4, 8) === name);
    if (field('hdlr')?.toString('latin1', 16, 20) !== 'mdta') return false;
    if (fields.some(part => !['hdlr', 'keys', 'ilst', 'free'].includes(part.toString('latin1', 4, 8)))) invalid();
    const used = new Set<Buffer>();
    const keys = children(field('keys') ?? invalid(), 16);
    for (const entry of children(field('ilst') ?? invalid(), 8)) {
      const key = keys[entry.readUInt32BE(4) - 1] ?? invalid();
      // A malicious table could reference a very large key repeatedly.
      if (used.has(key)) invalid();
      used.add(key);
      const data = entry.subarray(8);
      if (!/(?:^|[.:])AIGC$/i.test(key.toString('utf8', 8).trim())) {
        if (hasAiMetadata(data)) invalid();
        this.retained.push({ key, data });
      }
    }
    return true;
  }

  async mp4(offset = 0, limit = this.size, depth = 0): Promise<void> {
    if (depth > 5) invalid();
    while (offset < limit) {
      if (--this.elements < 0) invalid();
      const { type, dataOffset, end } = await mp4AtomAt(this.file, offset, limit) ?? invalid();
      if (offset === 0 && type !== 'ftyp') invalid();
      const container = ['moov', 'trak', 'udta'].includes(type);
      // mp4AtomAt interprets FourCC as ASCII, stripping the © high bit.
      const metadata = ['meta', 'uuid', 'XMP_', 'xml ', ')cmt', ')des', 'desc'].includes(type);
      let remove = /^aigc$/i.test(type);
      if (metadata) {
        const value = await this.read(dataOffset, end);
        remove = type === 'meta' && this.preserveMdta(value);
        // A caption mentioning AIGC is not a marker. Never erase an entire
        // mixed XMP packet, iTunes list or proprietary UUID to remove a field.
        if (!remove && type === 'meta') {
          // Respect free-form item names and key/value boundaries. A marker in
          // a non-mdta table cannot be replaced without rewriting its siblings.
          const probe = Buffer.concat([atom('ftyp', Buffer.from('isom')), atom('meta', value)]);
          if (await detectVideoAiFromReader(probe.length, async (at, n) => probe.subarray(at, at + n))) invalid();
        } else if (!remove && hasAiMetadata(value)) {
          const payload = type === 'uuid' ? value.subarray(16) : value;
          try {
            const obj = JSON.parse(payload.toString());
            if (type === 'meta' || !obj.AIGC || Object.keys(obj).length !== 1) invalid();
          } catch { invalid(); }
          remove = true;
        }
      }
      if (remove) {
        if (!metadata && (this.remaining -= end - offset) < 0) invalid();
        this.patches.push({ start: offset, end, bytes: atom('free', Buffer.alloc(end - offset - 8)) });
      } else {
        if (container) await this.mp4(dataOffset, end, depth + 1);
        // A size-zero terminal mdat otherwise swallows the appended meta.
        if (!depth && end === limit && (await this.read(offset, offset + 4)).readUInt32BE() === 0) {
          this.patches.push({ start: offset, end: offset + 4, bytes: u32(end - offset) });
        }
      }
      offset = end;
    }
  }

  private async *children(start: number, limit: number) {
    while (start < limit) {
      if (--this.elements < 0) invalid();
      const child = await ebmlElementAt(this.file, start, limit) ?? invalid();
      if (child.unknownSize || child.id === 0xbf) invalid(); // Cannot retain a stale CRC.
      yield { ...child, start };
      start = child.end;
    }
  }

  private async isAiTag(start: number, limit: number) {
    let name: string | undefined;
    let nested = false;
    let marked = false;
    for await (const field of this.children(start, limit)) {
      if (field.id === 0x45a3) {
        if (name !== undefined) invalid();
        name = (await this.read(field.dataOffset, field.end)).toString().replaceAll('\0', '').trim();
      } else if (field.id === 0x67c8) {
        nested = true;
        // Nested SimpleTags require a separate hierarchy rewrite.
        if ((await this.read(field.dataOffset, field.end)).toString().toUpperCase().includes('AIGC')) invalid();
      } else if (field.id === 0x4487 || field.id === 0x4485) {
        marked ||= hasAiMetadata(await this.read(field.dataOffset, field.end));
      }
    }
    const named = !!name && /(?:^|[.:])AIGC$/i.test(name);
    if ((named && nested) || (!named && marked)) invalid();
    return named;
  }

  private async keepTags(start: number, limit: number, retained: Buffer[]) {
    for await (const tag of this.children(start, limit)) {
      if (tag.id === 0xec) continue;
      if (tag.id !== 0x7373) invalid();
      const parts: Buffer[] = [];
      let keep = false;
      for await (const field of this.children(tag.dataOffset, tag.end)) {
        if (field.id === 0x67c8) {
          if (await this.isAiTag(field.dataOffset, field.end)) continue;
          keep = true;
        }
        parts.push(await this.read(field.start, field.end));
      }
      if (keep) retained.push(element('7373', ...parts));
    }
  }

  // Replace only the Tags index. Preserve all other Seek entries byte-for-byte
  // and use adjacent reserved Void bytes if the new position needs more room.
  private async updateSeek(start: number, dataOffset: number, end: number, segmentStart: number) {
    const entries: Buffer[] = [];
    for await (const entry of this.children(dataOffset, end)) {
      if (entry.id === 0xec) continue;
      if (entry.id !== 0x4dbb) invalid();
      let target = '';
      for await (const field of this.children(entry.dataOffset, entry.end)) {
        if (field.id === 0x53ab) target = (await this.read(field.dataOffset, field.end)).toString('hex');
      }
      if (!target || target === '114d9b74') invalid();
      if (target !== '1254c367') entries.push(await this.read(entry.start, entry.end));
    }
    let position = u32(this.size - segmentStart);
    while (position.length > 1 && !position[0]) position = position.subarray(1);
    const index = () => element('114d9b74', ...entries, element('4dbb',
      element('53ab', Buffer.from('1254c367', 'hex')), element('53ac', position)));
    let head = index();
    if (head.length > end - start) {
      const padding = await ebmlElementAt(this.file, end, this.size) ?? invalid();
      if (padding.id !== 0xec || padding.unknownSize || padding.end - end > 4096) invalid();
      end = padding.end;
    }
    if (head.length === end - start - 1) {
      position = Buffer.concat([Buffer.alloc(1), position]);
      head = index();
    }
    if (head.length > end - start) invalid();
    if (head.length < end - start) head = Buffer.concat([head, voidElement(end - start - head.length)]);
    this.patches.push({ start, end, bytes: head });
  }

  async webm(json: Buffer) {
    let offset = 0;
    let segmentStart = 0;
    let indexed = false;
    let tagBudget = 1024 * 1024;
    const retained: Buffer[] = [];
    while (offset < this.size) {
      if (--this.elements < 0) invalid();
      const { id, dataOffset, end, unknownSize } = await ebmlElementAt(this.file, offset, this.size) ?? invalid();
      if (!offset && id !== 0x1a45dfa3) invalid();
      if (id === 0x18538067) {
        if (segmentStart || end !== this.size) invalid();
        segmentStart = dataOffset;
        this.patches.push({ start: offset + 4, end: dataOffset, bytes: Buffer.alloc(0) });
        offset = dataOffset;
        continue;
      }
      if (unknownSize || id === 0xbf) invalid();
      if (segmentStart && id === 0x1254c367) {
        if ((tagBudget -= end - offset) < 0) invalid();
        await this.keepTags(dataOffset, end, retained);
        this.patches.push({ start: offset, end, bytes: voidElement(end - offset) });
      }
      if (segmentStart && id === 0x114d9b74) {
        if (indexed) invalid();
        await this.updateSeek(offset, dataOffset, end, segmentStart);
        indexed = true;
      }
      offset = end;
    }
    if (!segmentStart) invalid();
    const label = webmLabel(json, retained);
    const segment = this.patches[0];
    segment.bytes = vint(this.size - segmentStart + label.length, segmentStart - segment.start);
    return label;
  }

  render(original: Blob, label: Buffer, webm: boolean) {
    if (!webm) label = mp4Label(label, this.retained);
    const parts: BlobPart[] = [];
    let offset = 0;
    for (const { start, end, bytes } of this.patches) {
      if (start < offset) invalid();
      parts.push(original.slice(offset, start), new Uint8Array(bytes));
      offset = end;
    }
    parts.push(original.slice(offset), new Uint8Array(label));
    return new Blob(parts);
  }
}

export async function serveMarkedVideo(input: Parameters<typeof storedVideoResponse>[0], metadata: string): Promise<Response> {
  const { filePath, size, mime, headOnly, rangeHeader } = input;
  if (Buffer.byteLength(metadata) > 256 * 1024 || !hasAiMetadata(metadata) || !['video/mp4', 'video/quicktime', 'video/webm'].includes(mime)) invalid();
  const original = await openAsBlob(filePath);
  if (original.size !== size || !size) invalid();
  const webm = mime === 'video/webm';
  let label = Buffer.from(metadata);
  const file = await open(filePath, 'r');
  const layout = new VideoLayout(file, size);
  try {
    if (webm) label = await layout.webm(label);
    else await layout.mp4();
  } finally {
    await file.close();
  }
  const output = layout.render(original, label, webm);
  const range = parseVideoByteRange(rangeHeader, output.size);
  const headers = new Headers({
    'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store', 'Content-Type': mime,
  });
  if (rangeHeader && !range) {
    headers.set('Content-Range', `bytes */${output.size}`);
    return new Response(null, { status: 416, headers });
  }
  const start = range?.start ?? 0;
  const end = range?.end ?? output.size - 1;
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${output.size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(headOnly ? null : output.slice(start, end + 1).stream(), { status: range ? 206 : 200, headers });
}
