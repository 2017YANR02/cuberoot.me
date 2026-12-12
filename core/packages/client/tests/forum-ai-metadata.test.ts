import { expect, it } from 'vitest';
import { assistantXmp } from '@/lib/assistant-provenance';
import { hasAiMetadata, readAiMetadata } from '@cuberoot/shared/forum-ai-metadata';

it('recognizes the existing assistant XMP, XML-escaped fields and keyed records', () => {
  const xmp = assistantXmp('01234567-89ab-cdef-0123-456789abcdef');
  expect(hasAiMetadata(xmp)).toBe(true);
  const nested = JSON.stringify({ AIGC: '{"Label":"1"}' });
  expect(hasAiMetadata('<x:AIGC>' + nested + '</x:AIGC>')).toBe(true);
  expect(hasAiMetadata(new TextEncoder().encode(xmp.replaceAll('"', '&quot;')))).toBe(true);
  expect(hasAiMetadata('<x:AIGC>{"Label":"2"}</x:AIGC>')).toBe(true);
  expect(hasAiMetadata('{"Label":3}', true)).toBe(true);
  expect(hasAiMetadata(JSON.stringify({ AIGC: '{"Label":"1"}' }))).toBe(true);
});

it('ignores unrelated labels, invalid values, incomplete and oversized metadata', () => {
  for (const value of ['AIGC', '{"Label":"1"}', '{"AIGC":{"Label":true}}', '{"AIGC":{"Label":"0"}}',
    '{"AIGC":{"Label":"1"', ' '.repeat(1024 * 1024) + '{"AIGC":{"Label":1}}']) {
    expect(hasAiMetadata(value)).toBe(false);
  }
});

it('limits repeated invalid record parsing in a single metadata field', () => {
  expect(() => hasAiMetadata(' AIGC:{bad}'.repeat(300))).toThrow(RangeError);
});

it('keeps only production fields and normalizes numeric labels without inventing missing data', () => {
  const producer = { Label: '2', ContentProducer: '生成方 A&B', ProduceID: '0003', ReservedCode1: '01+' };
  const nested = JSON.stringify({ AIGC: JSON.stringify({ ...producer, ContentPropagator: 'old', PropagateID: 'abc' }) });
  const xml = '<cr:AIGC>' + nested.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '</cr:AIGC>';
  expect(readAiMetadata(xml)).toEqual(producer);
  expect(readAiMetadata('{"AIGC":{"Label":3,"ProduceID":{},"ContentProducer":null}}')).toEqual({
    Label: '3', ContentProducer: '', ProduceID: '', ReservedCode1: '',
  });
  expect(readAiMetadata('{"AIGC":{"Label":0}}')).toBeNull();
});

it('decodes XMP identifiers once and leaves JSON strings untouched', () => {
  const json = '{"AIGC":{"Label":"1","ProduceID":"A&lt;B&#x4E2D;&#33;&amp;lt;"}}';
  expect(readAiMetadata('<x:AIGC>' + json + '</x:AIGC>')?.ProduceID).toBe('A<B中!&lt;');
  expect(readAiMetadata(json)?.ProduceID).toBe('A&lt;B&#x4E2D;&#33;&amp;lt;');
});
