import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { publish } from './publish-server.mjs';

test('Android promotion and retry keep both APK addresses on one inode', async t => {
  const root = await mkdtemp(join(tmpdir(), 'cuberoot-apk-link-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = join(root, 'source'), base = join(root, 'downloads');
  await mkdir(source);
  const output = join(base, 'android');
  await mkdir(output, { recursive: true });
  const alias = join(output, 'latest.apk');
  await writeFile(alias, 'previous version');
  const name = 'CubeRoot-1.0.2-2.apk', data = Buffer.from('new APK');
  await writeFile(join(source, name), data);
  const reviewModels = await Promise.all(['bbox', 'pose'].map(async content => {
    const sha256 = createHash('sha256').update(content).digest('hex');
    const filename = `review-${sha256}.bin`;
    await writeFile(join(source, filename), content);
    return { sha256, size: content.length, url: 'https://static.cuberoot.me/downloads/android/' + filename };
  }));
  await writeFile(join(source, 'latest.json'), JSON.stringify({
    reviewModels, versionName: '1.0.2', versionCode: 2, commit: 'a'.repeat(40), size: data.length,
    sha256: createHash('sha256').update(data).digest('hex'), url: 'https://static.cuberoot.me/downloads/android/' + name,
  }));
  let requests = 0;
  let corrupt = true;
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url === reviewModels[0]!.url) return new Response('bbox');
    if (url === reviewModels[1]!.url) return new Response(corrupt ? 'bad' : 'pose');
    if (++requests === 1) throw new TypeError('fetch failed', { cause: { code: 'EAI_AGAIN' } });
    return new Response(data);
  });
  await assert.rejects(publish(source, 'android', base), /Public artifact/);
  assert.equal(await readFile(alias, 'utf8'), 'previous version');
  await assert.rejects(stat(join(output, 'latest.json')), { code: 'ENOENT' });
  corrupt = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    await publish(source, 'android', base);
    const stored = await stat(join(output, name));
    assert.equal((await stat(alias)).ino, stored.ino);
    assert.equal(stored.nlink, 2);
    assert.deepEqual(await readFile(alias), data);
    await assert.rejects(stat(alias + '.next'), { code: 'ENOENT' });
  }
  assert.equal(requests, 3);
});

test('Windows promotion preserves the old manifest on public verification failure and never downgrades', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cuberoot-publish-'));
  const source = join(root, 'source'), base = join(root, 'downloads');
  const originalFetch = globalThis.fetch;
  try {
    await mkdir(source); await mkdir(join(base, 'windows'), { recursive: true });
    const old = { versionCode: 1 };
    await writeFile(join(base, 'windows/latest.json'), JSON.stringify(old));
    const data = Buffer.from('test executable'), sha256 = createHash('sha256').update(data).digest('hex');
    const metadata = { versionCode: 2, versionName: '1.0.2', commit: 'a'.repeat(40), files: {} as Record<string, unknown> };
    for (const kind of ['installer', 'portable']) {
      const name = `CubeRoot-1.0.2-x64-${kind}.exe`;
      await writeFile(join(source, name), data);
      metadata.files[kind] = { url: `https://static.cuberoot.me/downloads/windows/${name}`, sha256, size: data.length };
    }
    await writeFile(join(source, 'latest.json'), JSON.stringify(metadata));
    globalThis.fetch = async () => new Response('wrong content');
    await assert.rejects(publish(source, 'windows', base), /Public artifact/);
    assert.deepEqual(JSON.parse(await readFile(join(base, 'windows/latest.json'), 'utf8')), old);
    globalThis.fetch = async () => new Response(data);
    await publish(source, 'windows', base);
    assert.deepEqual(JSON.parse(await readFile(join(base, 'windows/latest.json'), 'utf8')), metadata);
    await publish(source, 'windows', base);
    await writeFile(join(base, 'windows/latest.json'), JSON.stringify({ versionCode: 3 }));
    await assert.rejects(publish(source, 'windows', base), /downgrade/);
  } finally { globalThis.fetch = originalFetch; await rm(root, { recursive: true, force: true }); }
});
