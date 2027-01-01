import assert from 'node:assert/strict';
import test from 'node:test';
import { ipNumber, rangeCidrs, countryConfig, downloadCountry } from './update-cn-ranges.ts';

test('an unpublished January database falls back to December without relabelling it', async () => {
  const now = new Date('2027-01-01T00:01:00Z');
  const urls = [];
  const result = await downloadCountry(now, async url => {
    urls.push(url);
    return urls.length === 1 ? new Response(null, { status: 404 }) : new Response('data');
  });
  assert.deepEqual(urls.map(url => url.split('/').pop()), ['dbip-country-lite-2027-01.csv.gz', 'dbip-country-lite-2026-12.csv.gz']);
  assert.equal(result.month, '2026-12');
  assert.equal(new TextDecoder().decode(result.compressed), 'data');
});

test('country download stops on server errors or a missing previous month', async () => {
  for (const status of [503, 404]) {
    let calls = 0;
    await assert.rejects(downloadCountry(new Date('2027-01-01T00:01:00Z'), async () => {
      calls++;
      return new Response(null, { status });
    }), new RegExp(`HTTP ${status}`));
    assert.equal(calls, status === 404 ? 2 : 1);
  }
});

test('CIDRs cover exact IPv4 boundaries without exempting neighbours', () => {
  assert.deepEqual(rangeCidrs('1.0.1.1', '1.0.1.6'), ['1.0.1.1/32', '1.0.1.2/31', '1.0.1.4/31', '1.0.1.6/32']);
  assert.deepEqual(rangeCidrs('0.0.0.0', '255.255.255.255'), ['0.0.0.0/0']);
});
test('IPv6 supports compressed, mapped and non-aligned ranges', () => {
  assert.deepEqual(rangeCidrs('240e::', '240e:ffff:ffff:ffff:ffff:ffff:ffff:ffff'), ['240e:0:0:0:0:0:0:0/16']);
  assert.deepEqual(rangeCidrs('::1', '::6'), ['0:0:0:0:0:0:0:1/128', '0:0:0:0:0:0:0:2/127', '0:0:0:0:0:0:0:4/127', '0:0:0:0:0:0:0:6/128']);
  assert.equal(ipNumber('::ffff:1.0.1.1').value, ipNumber('::ffff:100:101').value);
  assert.throws(() => rangeCidrs('1.1.1.2', '1.1.1.1'));
  assert.throws(() => rangeCidrs('1.1.1.1', '::1'));
});
test('truncated or malformed downloads cannot replace the allowlist', () => {
  assert.throws(() => countryConfig('<html>Error</html>', '2026-09'));
  assert.throws(() => countryConfig('1.0.1.0,1.0.1.255,CN\n', '2026-09'));
});
