import { expect, it } from 'vitest';
import { recordMatches, webLink } from '../app/[lang]/wb/records';
import type { WbRecord } from '../app/[lang]/wb/types';

const record: WbRecord = {
  country: 'United States', iso2: 'US', cuber: 'Alex', result: '1.00', format: 'single',
  resultMs: 1000, video: null, date: null, notes: null,
};

it('matches Chinese country names on individual and multinational team records', () => {
  expect(recordMatches(record, '美国')).toBe(true);
  expect(recordMatches(record, 'united states')).toBe(true);
  expect(recordMatches(record, '日本')).toBe(false);
  const team = { ...record, country: 'China & Japan', iso2: null };
  expect(recordMatches(team, '中国')).toBe(true);
  expect(recordMatches(team, '日本')).toBe(true);
  expect(recordMatches({ ...record, country: '', iso2: null }, '中国')).toBe(false);
});

it('only links to valid absolute HTTP(S) video and source URLs', () => {
  for (const value of [null, '', '//example.org', 'https://', 'data:text/plain,x', 'javascript:void(0)', 'https://user:pass@example.org']) {
    expect(webLink(value)).toBeUndefined();
  }
  expect(webLink('HTTPS://example.org/watch?v=1')).toBe('https://example.org/watch?v=1');
  expect(webLink('http://example.org/watch')).toBe('http://example.org/watch');
});
