import { Unzlib } from 'fflate';
import { readAiMetadata, type AiProduction } from './forum-ai-metadata.ts';

const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
const starts = (bytes: Uint8Array, prefix: string) =>
  bytes.length >= prefix.length && [...prefix].every((char, i) => bytes[i] === char.charCodeAt(0));
const xmpHeader = 'http://ns.adobe.com/xap/1.0/\0';

function invalid(): never {
  throw new RangeError('Incomplete or unsupported image metadata');
}

// Read the textual TIFF fields, never the thumbnail or the compressed picture.
// With a visitor, report each marked value (without its EXIF encoding prefix)
// so the distributor can retire old records without rewriting TIFF offsets.
export function exifAi(data: Uint8Array, visit?: (value: Uint8Array, decoded: string) => void): AiProduction | null {
  const bytes = starts(data, 'Exif\0\0') ? data.subarray(6) : data;
  const little = starts(bytes, 'II');
  if (bytes.length < 8 || (!little && !starts(bytes, 'MM'))) invalid();
  const reader = view(bytes);
  const u16 = (at: number) => reader.getUint16(at, little);
  const u32 = (at: number) => reader.getUint32(at, little);
  if (u16(2) !== 42) invalid();
  let remaining = bytes.length;
  function directory(offset: number, root: boolean): AiProduction | null {
    if (offset < 8 || offset + 2 > bytes.length) invalid();
    const count = u16(offset);
    if (count > 4096 || offset + 2 + count * 12 > bytes.length) invalid();
    let exifOffset = 0;
    for (let i = 0; i < count; i++) {
      const entry = offset + 2 + i * 12;
      const tag = u16(entry);
      if (root && tag === 0x8769) exifOffset = u32(entry + 8);
      // ImageDescription, XMP, UserComment, Windows XPComment.
      if (![0x010e, 0x02bc, 0x9286, 0x9c9c].includes(tag) || ![1, 2, 7].includes(u16(entry + 2))) continue;
      const size = u32(entry + 4);
      const start = size > 4 ? u32(entry + 8) : entry + 8;
      if (!size) continue;
      if (size > remaining || start + size > bytes.length) invalid();
      remaining -= size;
      let text = bytes.subarray(start, start + size);
      const unicode = tag === 0x9286 && starts(text, 'UNICODE\0');
      if (tag === 0x9286 && (unicode || starts(text, 'ASCII\0\0\0') || starts(text, '\0'.repeat(8)))) {
        text = text.subarray(8);
      }
      const utf16le = tag === 0x9c9c || text[0] === 0xff || (text[0] !== 0xfe && little);
      const encoding = unicode || tag === 0x9c9c ? (utf16le ? 'utf-16le' : 'utf-16be') : 'utf-8';
      const decoded = new TextDecoder(encoding).decode(text);
      const record = readAiMetadata(decoded);
      if (record) {
        if (!visit) return record;
        visit(text, decoded);
      }
    }
    return exifOffset ? directory(exifOffset, false) : null;
  }
  return directory(u32(4), true);
}

// Feed small slices so an over-limit stream stops expanding immediately
// instead of inflating the complete payload into a truncated output buffer.
function pngInflate(input: Uint8Array): Uint8Array {
  if (!input.length) throw new RangeError('Empty compressed text');
  const out = new Uint8Array(256 * 1024);
  let length = 0;
  const stream = new Unzlib(chunk => {
    if (chunk.length > out.length - length) throw new RangeError('PNG metadata limit');
    out.set(chunk, length);
    length += chunk.length;
  });
  for (let start = 0; start < input.length; start += 256) {
    stream.push(input.subarray(start, start + 256), start + 256 >= input.length);
  }
  return out.subarray(0, length);
}

/** Check embedded metadata in the original file before the upload pipeline re-encodes it. */
export function readImageAi(bytes: Uint8Array): AiProduction | null {
  const reader = view(bytes);
  let remaining = 1024 * 1024;
  let chunks = 8192;
  let compressed = 4;
  let incomplete = false;
  function pngTextAi(type: string, data: Uint8Array): AiProduction | null {
    const keyEnd = data.indexOf(0);
    if (keyEnd < 1 || keyEnd > 79) invalid();
    const aiKey = String.fromCharCode(...data.subarray(0, keyEnd)).toUpperCase() === 'AIGC';
    let at = keyEnd + 1;
    if (type === 'iTXt') {
      if (data[at] > 1 || data[at + 1] !== 0) invalid();
      const langEnd = data.indexOf(0, at + 2);
      if (langEnd < 0) invalid();
      at = data.indexOf(0, langEnd + 1) + 1;
      if (!at) invalid();
    } else if (type === 'zTXt' && data[at++] !== 0) invalid();
    let text: Uint8Array = data.subarray(at);
    if (type === 'zTXt' || (type === 'iTXt' && data[keyEnd + 1] === 1)) {
      if (text.length > 16384 || compressed-- <= 0) {
        incomplete = true;
        return null;
      }
      try { text = pngInflate(text); } catch {
        incomplete = true;
        return null;
      }
    }
    return readAiMetadata(text, aiKey);
  }

  if (starts(bytes, '\x89PNG\r\n\x1a\n') || (starts(bytes, 'RIFF') && starts(bytes.subarray(8), 'WEBP'))) {
    const png = bytes[0] === 0x89;
    const end = png ? bytes.length : 8 + reader.getUint32(4, true);
    let p = png ? 8 : 12;
    if (end > bytes.length || end <= p) invalid();
    while (p < end) {
      if (p + 8 > end || --chunks < 0) invalid();
      const type = String.fromCharCode(...bytes.subarray(p + (png ? 4 : 0), p + (png ? 8 : 4)));
      const size = reader.getUint32(p + (png ? 0 : 4), !png);
      const start = p + 8;
      p = start + size + (png ? 4 : size % 2);
      if (p > end) invalid();
      if (png && type === 'IEND') {
        if (size || incomplete) invalid();
        return null;
      }
      if (!(png ? ['iTXt', 'tEXt', 'zTXt', 'eXIf'] : ['XMP ', 'EXIF']).includes(type)) continue;
      if ((remaining -= size) < 0) break;
      const data = bytes.subarray(start, start + size);
      const record = type === 'EXIF' || type === 'eXIf' ? exifAi(data)
        : type === 'XMP ' ? readAiMetadata(data) : pngTextAi(type, data);
      if (record) return record;
    }
    if (png || remaining < 0) invalid(); // No IEND, or metadata budget exhausted.
    return null;
  } else if (starts(bytes, '\xff\xd8')) {
    for (let p = 2; p + 2 <= bytes.length && chunks-- > 0;) {
      if (bytes[p++] !== 0xff) invalid();
      while (bytes[p] === 0xff) p++;
      const marker = bytes[p++];
      if (marker === 0xd9) return null;
      if (!marker || p + 2 > bytes.length) invalid();
      const length = reader.getUint16(p);
      if (length < 2 || p + length > bytes.length) invalid();
      if (marker === 0xda) return null; // Image data follows the SOS header.
      const data = bytes.subarray(p + 2, p + length);
      p += length;
      if (marker !== 0xe1 && marker !== 0xfe) continue;
      if ((remaining -= length) < 0) break;
      const record = (marker === 0xfe ? readAiMetadata(data) : null)
        ?? (starts(data, xmpHeader) ? readAiMetadata(data.subarray(xmpHeader.length)) : null)
        ?? (starts(data, 'Exif\0\0') ? exifAi(data) : null);
      if (record) return record;
    }
  }
  return invalid();
}

export function detectImageAi(bytes: Uint8Array): boolean {
  return readImageAi(bytes) !== null;
}
