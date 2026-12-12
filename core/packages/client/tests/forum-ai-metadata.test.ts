import { expect, it } from 'vitest';
import { assistantXmp } from '@/lib/assistant-provenance';
import { hasAiMetadata } from '@cuberoot/shared/forum-ai-metadata';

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
