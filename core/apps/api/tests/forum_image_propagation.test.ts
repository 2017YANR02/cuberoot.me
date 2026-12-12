import { expect, it } from 'vitest';
import sharp from 'sharp';
import { readImageAi } from '@cuberoot/shared/forum-ai-image';
import { markForumImage } from '../src/utils/forum_image_propagation.js';
import { propagationMetadata } from '../src/utils/forum_provenance.js';

const production = { Label: '1', ContentProducer: 'Maker', ProduceID: 'original-7', ReservedCode1: '' } as const;
const old = propagationMetadata(production, false, 'old-id')!;
const current = propagationMetadata(production, false, 'new-id')!;
const make = () => sharp({ create: { width: 23, height: 15, channels: 4, background: '#44668880' } });
const pixels = (bytes: Buffer) => sharp(bytes).raw().toBuffer();
const packet = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
  '<rdf:Description rdf:about="" xmlns:test="urn:cuberoot:test" test:Rights="preserve-me">' +
  '<test:AIGC>' + old + '</test:AIGC></rdf:Description></rdf:RDF></x:xmpmeta>';

it.each(['png', 'jpeg', 'webp'] as const)('replaces prior %s XMP without changing pixels or unrelated EXIF/XMP', async format => {
  const input = await make().withExif({ IFD0: { Artist: 'original-artist' } }).withXmp(packet).toFormat(format).toBuffer();
  expect(readImageAi(input)).toEqual(production);
  const copy = Buffer.from(input);
  const output = markForumImage(input, current);
  expect(input).toEqual(copy);
  expect(readImageAi(output)).toEqual(production);
  expect(output.includes('preserve-me')).toBe(true);
  expect(output.includes('old-id')).toBe(false);
  expect(output.toString().split('"PropagateID"')).toHaveLength(2);
  expect(output.includes('new-id')).toBe(true);
  expect((await sharp(output).metadata()).exif).toEqual((await sharp(input).metadata()).exif);
  expect(await pixels(output)).toEqual(await pixels(input));
});

it('keeps a single marker across repeated deliveries of plain images and lossless/alpha WebP', async () => {
  const samples = await Promise.all([
    make().jpeg().toBuffer(), make().png().toBuffer(), make().webp({ lossless: true }).toBuffer(),
    make().webp().toBuffer(), make().removeAlpha().webp().toBuffer(),
  ]);
  for (const sample of samples) {
    const marked = markForumImage(markForumImage(sample, old), current);
    expect(readImageAi(marked)).toEqual(production);
    expect(marked.toString().split('"PropagateID"')).toHaveLength(2);
    expect(marked.includes('old-id')).toBe(false);
    expect(await pixels(marked)).toEqual(await pixels(sample));
  }
});

it('retires an old EXIF description without removing artist data', async () => {
  const bytes = await make().withExif({ IFD0: { Artist: 'untouched', ImageDescription: old } }).jpeg().toBuffer();
  expect(readImageAi(bytes)).toEqual(production);
  const result = markForumImage(bytes, current);
  expect(result.includes('old-id')).toBe(false);
  expect(result.includes('untouched')).toBe(true);
  expect(readImageAi(result)).toEqual(production);
  expect(await pixels(result)).toEqual(await pixels(bytes));
});

it('raises errors for unreadable inputs and invalid propagation records', async () => {
  const png = await make().png().toBuffer();
  expect(() => markForumImage(png, '{}')).toThrow();
  expect(() => markForumImage(png.subarray(0, -5), current)).toThrow();
  expect(() => markForumImage(Buffer.from('not an image'), current)).toThrow();
  expect(() => markForumImage(Buffer.from('ffd8ffe1fffe', 'hex'), current)).toThrow();
});

it('round-trips XML delimiter characters in original production fields', async () => {
  const special = { ...production, ContentProducer: 'A&B <Studio>' };
  const bytes = await make().jpeg().toBuffer();
  const output = markForumImage(bytes, propagationMetadata(special, false, 'test')!);
  expect(readImageAi(output)).toEqual(special);
});

it.each(['le', 'be'])('replaces UTF-16%s EXIF comments using the decoded producer data', async endian => {
  const source = { ...production, ContentProducer: '原始制作者' };
  const value = Buffer.from('\uFEFF' + propagationMetadata(source, false, 'old-id') + '\0', 'utf16le');
  if (endian === 'be') value.swap16();
  // IFD0 with an ExifIFD pointer and one Unicode UserComment.
  const tiff = Buffer.from('49492a0008000000010069870400010000001a00000000000000010086920700000000002c00000000000000', 'hex');
  tiff.writeUInt32LE(value.length + 8, 32);
  const exif = Buffer.concat([Buffer.from('Exif\0\0'), tiff, Buffer.from('UNICODE\0'), value]);
  const marker = Buffer.from([255, 225, 0, 0]);
  marker.writeUInt16BE(exif.length + 2, 2);
  const jpeg = await make().jpeg().toBuffer();
  const input = Buffer.concat([jpeg.subarray(0, 2), marker, exif, jpeg.subarray(2)]);
  expect(readImageAi(input)).toEqual(source);
  const output = markForumImage(input, propagationMetadata(source, false, 'new-id')!);
  expect(output.includes(value)).toBe(false);
  expect(readImageAi(output)).toEqual(source);
  expect(await pixels(output)).toEqual(await pixels(input));
});
