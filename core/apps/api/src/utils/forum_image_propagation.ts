import { crc32, inflateSync } from 'node:zlib';
import { XMLValidator } from 'fast-xml-parser';
import { DOMParser } from 'linkedom';
import { exifAi } from '@cuberoot/shared/forum-ai-image';
import { hasAiMetadata } from '@cuberoot/shared/forum-ai-metadata';

const PNG = Buffer.from('89504e470d0a1a0a', 'hex');
const XMP = Buffer.from('http://ns.adobe.com/xap/1.0/\0');
const utf8 = new TextDecoder('utf-8', { fatal: true });
const rdf = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#';
const emptyPacket = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="' + rdf + '"/></x:xmpmeta>';

function requireValid(ok: unknown): asserts ok {
  if (!ok) throw new RangeError('Cannot safely rewrite image metadata');
}

function u32(value: number, little = false) {
  const data = Buffer.alloc(4);
  if (little) data.writeUInt32LE(value); else data.writeUInt32BE(value);
  return data;
}

// Keep unrelated XMP properties, especially copyright, camera and attribution.
// Reject unsupported packets instead of appending a second independent record.
function xmp(source: Buffer | undefined, metadata?: string): Buffer {
  let endOffset = source?.length ?? 0;
  while (endOffset && source?.[endOffset - 1] === 0) endOffset--;
  requireValid(endOffset <= 256 * 1024);
  const packet = source ? utf8.decode(source.subarray(0, endOffset)) : emptyPacket;
  requireValid(!/<!DOCTYPE|<!ENTITY/i.test(packet) && XMLValidator.validate(packet) === true);
  const doc = new DOMParser().parseFromString(packet, 'text/xml');
  let root = null;
  for (const element of doc.querySelectorAll('*')) {
    if (element.nodeName === 'rdf:RDF') root = element;
    if (/(^|:)AIGC$/i.test(element.nodeName)) {
      const parent = element.parentElement;
      element.remove();
      if (parent?.nodeName === 'rdf:Description' && !parent.childNodes.length
          && [...parent.attributes].every(attr => attr.name === 'rdf:about' || attr.name.startsWith('xmlns:'))) parent.remove();
    } else for (const attr of [...element.attributes]) {
      if (/(^|:)AIGC$/i.test(attr.name)) element.removeAttribute(attr.name);
    }
  }
  requireValid(root && !hasAiMetadata(doc.documentElement.outerHTML));
  if (metadata) {
    const description = doc.createElement('rdf:Description');
    description.setAttribute('rdf:about', '');
    description.setAttribute('xmlns:cr', 'https://cuberoot.me/ns/ai/1.0/');
    const field = doc.createElement('cr:AIGC');
    // Escape XML delimiters as JSON escapes so the original field values
    // round-trip through both metadata readers and XML decoders.
    field.textContent = metadata.replaceAll('&', '\\u0026').replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
    description.appendChild(field);
    root.appendChild(description);
  }
  // Keep processing instructions (including xpacket) outside the XML root.
  const name = doc.documentElement.nodeName;
  const start = packet.indexOf('<' + name);
  const endTag = '</' + name + '>';
  const end = packet.lastIndexOf(endTag);
  const xml = doc.documentElement.outerHTML;
  const result = end < 0 ? xml : packet.slice(0, start) + xml + packet.slice(end + endTag.length);
  requireValid(XMLValidator.validate(result) === true && hasAiMetadata(result) === !!metadata);
  return Buffer.from(result);
}

// Only retire dedicated AI fields. Never discard arbitrary descriptions or
// edit TIFF pointer values to make room for a longer record.
function dedicated(data: Buffer | string) {
  const obj = JSON.parse(data.toString().replaceAll('\0', '').trim().replace(/^\uFEFF/, ''));
  requireValid(obj && Object.hasOwn(obj, 'AIGC') && Object.keys(obj).length === 1);
}

function stripExif(data: Buffer) {
  const out = Buffer.from(data);
  exifAi(out, (field, decoded) => {
    dedicated(decoded);
    field.fill(0);
  });
  return out;
}

function pngChunk(type: string, data: Buffer) {
  const payload = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), payload, u32(crc32(payload))]);
}

function png(bytes: Buffer, metadata: string): Buffer {
  const output = [PNG];
  let compressed = 4, chunks = 8192;
  let budget = 1024 * 1024;
  for (let p = 8; p < bytes.length;) {
    requireValid(--chunks >= 0);
    const size = bytes.readUInt32BE(p);
    const type = bytes.toString('latin1', p + 4, p + 8);
    const end = p + size + 12;
    requireValid(end <= bytes.length && (p !== 8 || (type === 'IHDR' && size === 13)));
    const data = bytes.subarray(p + 8, end - 4);
    const chunk = bytes.subarray(p, end);
    requireValid(crc32(chunk.subarray(4, -4)) === chunk.readUInt32BE(chunk.length - 4));
    p = end;
    if (['eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(type)) requireValid((budget -= size) >= 0);
    if (type === 'eXIf') output.push(pngChunk(type, stripExif(data)));
    else if (['tEXt', 'iTXt', 'zTXt'].includes(type)) {
      const keyEnd = data.indexOf(0);
      requireValid(keyEnd > 0 && keyEnd <= 79);
      const key = data.toString('latin1', 0, keyEnd);
      if (key.toUpperCase() === 'AIGC') continue;
      let at = keyEnd + 1;
      const zipped = type === 'zTXt' || (type === 'iTXt' && data[at] === 1);
      if (type === 'iTXt') {
        requireValid(data[at] <= 1 && data[at + 1] === 0);
        const lang = data.indexOf(0, at + 2);
        at = data.indexOf(0, lang + 1) + 1;
        requireValid(lang >= 0 && at > 0);
      } else if (type === 'zTXt') requireValid(data[at++] === 0);
      let value = data.subarray(at);
      if (zipped) {
        requireValid(compressed-- > 0 && value.length <= 16384);
        value = inflateSync(value, { maxOutputLength: 256 * 1024 });
      }
      if (!hasAiMetadata(value)) output.push(chunk);
      else if (key === 'XML:com.adobe.xmp') {
        output.push(pngChunk('iTXt', Buffer.concat([Buffer.from(key + '\0\0\0\0\0'), xmp(value)])));
      } else dedicated(value);
    } else output.push(chunk);
    if (type === 'IHDR') output.push(pngChunk('iTXt', Buffer.from('AIGC\0\0\0\0\0' + metadata)));
    if (type === 'IEND') {
      requireValid(size === 0 && p === bytes.length);
      return Buffer.concat(output);
    }
  }
  throw new RangeError('Missing IEND');
}

function jpeg(bytes: Buffer, metadata: string): Buffer {
  const parts = [bytes.subarray(0, 2)];
  let existing: Buffer | undefined;
  let insert = 1, chunks = 8192;
  let budget = 1024 * 1024;
  for (let p = 2; p + 2 <= bytes.length;) {
    requireValid(--chunks >= 0);
    const start = p;
    requireValid(bytes[p++] === 255);
    while (bytes[p] === 255) p++;
    const marker = bytes[p++];
    const length = marker === 0xd9 ? 0 : bytes.readUInt16BE(p);
    requireValid(marker && (marker === 0xd9 || length >= 2) && p + length <= bytes.length);
    if (marker === 0xda || marker === 0xd9) {
      const xml = xmp(existing, metadata);
      const header = Buffer.from([255, 225, 0, 0]);
      header.writeUInt16BE(2 + XMP.length + xml.length, 2);
      parts.splice(insert, 0, header, XMP, xml);
      parts.push(bytes.subarray(start));
      return Buffer.concat(parts);
    }
    if (marker === 0xe1 || marker === 0xfe) requireValid((budget -= length) >= 0);
    const data = bytes.subarray(p + 2, p + length);
    p += length;
    if (marker === 0xe1 && data.subarray(0, XMP.length).equals(XMP)) {
      requireValid(!existing);
      existing = data.subarray(XMP.length);
    } else if (marker === 0xe1 && data.toString('latin1', 0, 35).startsWith('http://ns.adobe.com/xmp/extension/')) {
      throw new RangeError('Unsupported extended XMP');
    } else if (marker === 0xe1 && data.toString('latin1', 0, 6) === 'Exif\0\0') {
      parts.push(bytes.subarray(start, p - data.length), stripExif(data));
      insert = parts.length;
    } else if (marker === 0xfe && hasAiMetadata(data)) dedicated(data);
    else {
      parts.push(bytes.subarray(start, p));
      if (marker === 0xe0) insert = parts.length;
    }
  }
  throw new RangeError('Missing JPEG data');
}

function webpChunk(type: string, data: Buffer) {
  return Buffer.concat([Buffer.from(type), u32(data.length, true), data, Buffer.alloc(data.length % 2)]);
}

// A simple VP8/VP8L file needs the extended header before adding XMP.
function extended(type: string, data: Buffer) {
  const header = Buffer.alloc(10);
  if (type === 'VP8L') {
    requireValid(data[0] === 0x2f);
    const bits = data.readUInt32LE(1);
    header[0] = (bits >>> 24) & 0x10;
    header.writeUIntLE(bits & 0x3fff, 4, 3);
    header.writeUIntLE((bits >>> 14) & 0x3fff, 7, 3);
  } else {
    requireValid(type === 'VP8 ' && data.readUIntLE(3, 3) === 0x2a019d);
    header.writeUIntLE((data.readUInt16LE(6) & 0x3fff) - 1, 4, 3);
    header.writeUIntLE((data.readUInt16LE(8) & 0x3fff) - 1, 7, 3);
  }
  return header;
}

function webp(bytes: Buffer, metadata: string): Buffer {
  requireValid(bytes.readUInt32LE(4) + 8 === bytes.length);
  let header: Buffer | undefined;
  let existing: Buffer | undefined;
  const parts: Buffer[] = [];
  let budget = 1024 * 1024;
  for (let p = 12; p < bytes.length;) {
    requireValid(parts.length <= 8192);
    const type = bytes.toString('latin1', p, p + 4);
    const length = bytes.readUInt32LE(p + 4);
    const end = p + 8 + length + length % 2;
    requireValid(end <= bytes.length);
    const data = bytes.subarray(p + 8, p + 8 + length);
    if (type === 'XMP ' || type === 'EXIF') requireValid((budget -= length) >= 0);
    if (type === 'VP8X') {
      requireValid(p === 12 && length === 10);
      header = Buffer.from(data);
    } else if (type === 'XMP ') {
      requireValid(!existing);
      existing = data;
    } else if (type === 'EXIF') parts.push(webpChunk(type, stripExif(data)));
    else {
      header ??= extended(type, data);
      parts.push(bytes.subarray(p, end));
    }
    p = end;
  }
  requireValid(header);
  header[0] |= 4;
  const body = Buffer.concat([Buffer.from('WEBP'), webpChunk('VP8X', header), ...parts, webpChunk('XMP ', xmp(existing, metadata))]);
  return Buffer.concat([Buffer.from('RIFF'), u32(body.length, true), body]);
}

/** Keep encoded pixels intact, including animation. Only the returned file changes. */
export function markForumImage(bytes: Uint8Array, metadata: string): Buffer {
  requireValid(bytes.length <= 8 * 1024 * 1024 && metadata.length <= 16384 && hasAiMetadata(metadata));
  requireValid(JSON.parse(metadata).AIGC?.PropagateID);
  const input = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  if (input.subarray(0, 8).equals(PNG)) return png(input, metadata);
  if (input.readUInt16BE(0) === 0xffd8) return jpeg(input, metadata);
  if (input.toString('latin1', 0, 4) === 'RIFF' && input.toString('latin1', 8, 12) === 'WEBP') return webp(input, metadata);
  throw new RangeError('Unsupported image');
}
