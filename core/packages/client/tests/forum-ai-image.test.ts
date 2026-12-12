import { describe, expect, it } from 'vitest';
import { zlibSync } from 'fflate';
import { assistantMetadata, assistantXmp } from '@/lib/assistant-provenance';
import { detectImageAi, readImageAi } from '@cuberoot/shared/forum-ai-image';

const text = (s: string) => new TextEncoder().encode(s);
const join = (...fields: Uint8Array[]) => new Uint8Array(fields.flatMap(field => Array.from(field)));
const n32 = (value: number, little = false) => {
  const arr = new Uint8Array(4);
  new DataView(arr.buffer).setUint32(0, value, little);
  return arr;
};
const png = (type: string, data: Uint8Array) => join(
  Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), n32(data.length), text(type), data, n32(0),
  n32(0), text('IEND'), n32(0),
);
const jpeg = (data: Uint8Array, marker = 0xe1) =>
  join(Uint8Array.of(255, 216, 255, marker), n32(data.length + 2).subarray(2), data, Uint8Array.of(255, 217));
const webp = (type: string, data: Uint8Array) => {
  const body = join(text('WEBP' + type), n32(data.length, true), data, new Uint8Array(data.length % 2));
  return join(text('RIFF'), n32(body.length, true), body);
};
const json = assistantMetadata('forum_1');
const xmp = text(assistantXmp('11223344-1122-3344-5566-001122334455'));
const comment = text('ASCII\0\0\0' + json + '\0');
// IFD0 with an ExifIFD pointer, then the UserComment entry.
const tiff = join(
  text('II*\0'), n32(8, true), Uint8Array.of(1, 0, 0x69, 0x87, 4, 0), n32(1, true), n32(26, true), n32(0),
  Uint8Array.of(1, 0, 0x86, 0x92, 7, 0), n32(comment.length, true), n32(44, true), n32(0), comment,
);

describe('image AIGC metadata before re-encoding', () => {
  it('reads PNG text, international text and compressed text', () => {
    expect(detectImageAi(png('tEXt', text('Comment\0' + json)))).toBe(true);
    expect(detectImageAi(png('tEXt', text('AIGC\0' + JSON.stringify(JSON.parse(json).AIGC))))).toBe(true);
    expect(detectImageAi(png('iTXt', join(text('XML:com.adobe.xmp\0\0\0en\0Title\0'), xmp)))).toBe(true);
    expect(detectImageAi(png('zTXt', join(text('Comment\0\0'), zlibSync(text(json)))))).toBe(true);
    expect(detectImageAi(png('iTXt', join(text('Comment\0\x01\0\0\0'), zlibSync(text(json)))))).toBe(true);
  });

  it('reads compressed text across stream slices and enforces compressed block limits', () => {
    const payload = zlibSync(text(json + ' '.repeat(1000)), { level: 0 });
    const data = join(text('Comment\0\0'), payload);
    expect(detectImageAi(png('zTXt', data))).toBe(true);
    expect(() => detectImageAi(png('zTXt', join(text('Comment\0\0'), new Uint8Array(16385))))).toThrow(RangeError);
    const plain = png('zTXt', join(text('Comment\0\0'), zlibSync(text('plain'))));
    expect(() => detectImageAi(join(plain.subarray(0, -12), ...Array(4).fill(plain.subarray(8, -12)), plain.subarray(-12)))).toThrow(RangeError);
  });

  it('reads XMP and Exif user comments from JPEG and WebP, including sliced arrays', () => {
    expect(detectImageAi(jpeg(join(text('http://ns.adobe.com/xap/1.0/\0'), xmp)))).toBe(true);
    expect(detectImageAi(jpeg(join(text('Exif\0\0'), tiff)))).toBe(true);
    expect(detectImageAi(webp('EXIF', tiff))).toBe(true);
    expect(detectImageAi(join(text('unused'), webp('XMP ', xmp)).subarray(6))).toBe(true);
  });

  it('ignores image data in known containers', () => {
    expect(detectImageAi(png('IDAT', xmp))).toBe(false);
    expect(detectImageAi(webp('VP8 ', xmp))).toBe(false);
    expect(detectImageAi(jpeg(xmp, 0xda))).toBe(false);
    expect(detectImageAi(jpeg(text('ordinary'), 0xfe))).toBe(false);
  });

  it('signals unknown containers, truncated chunks, invalid TIFF offsets and oversized inflated data', () => {
    for (const bytes of [
      new Uint8Array(0), text('unrecognized'), jpeg(xmp, 0xfe).subarray(0, -8),
      Uint8Array.of(255, 216, 255, 225, 0, 1), webp('EXIF', tiff).subarray(0, -2),
      png('IDAT', xmp).subarray(0, -12), png('tEXt', text('missing delimiter')),
      png('eXIf', join(text('II*\0'), n32(0xffffffff), xmp)),
    ]) expect(() => detectImageAi(bytes)).toThrow(RangeError);
    expect(() => detectImageAi(png('zTXt', join(text('AIGC\0\0'), xmp)))).toThrow(RangeError);
    expect(() => detectImageAi(png('zTXt', join(text('AIGC\0\0'), zlibSync(text(json + ' '.repeat(300000))))))).toThrow(RangeError);
  });
});

it('extracts the production record from compressed PNG and nested EXIF without returning distribution fields', () => {
  const expected = { Label: '1', ContentProducer: JSON.parse(json).AIGC.ContentProducer, ProduceID: 'forum_1', ReservedCode1: '' };
  expect(readImageAi(png('zTXt', join(text('Comment\0\0'), zlibSync(text(json)))))).toEqual(expected);
  expect(readImageAi(jpeg(join(text('Exif\0\0'), tiff)))).toEqual(expected);
  expect(readImageAi(webp('EXIF', tiff))).toEqual(expected);
  expect(readImageAi(png('IDAT', xmp))).toBeNull();
});
