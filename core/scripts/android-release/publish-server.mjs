/** Executed on the static host under flock. No credentials or shell interpolation. */
import { createHash } from 'node:crypto';
import { link, mkdir, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

async function fetchArtifact(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, {
        // Match ops/ci/probe-https.sh. The static host rejects Node's default user agent.
        headers: { 'User-Agent': 'CubeRoot/1.0' },
        signal: AbortSignal.timeout(120_000), cache: 'no-store', redirect: 'error',
      });
    } catch (error) {
      const code = error.cause?.code ?? error.code;
      if (attempt >= 3 || !['EAI_AGAIN', 'ENOTFOUND'].includes(code)) throw error;
      console.warn(`Artifact DNS lookup failed (${code}), retrying after attempt ${attempt}`);
      await delay(1000 * attempt);
    }
  }
}

export async function publish(directory, platform, base = '/www/wwwroot/toolkit/downloads') {
  if (!['android', 'windows'].includes(platform)) throw new Error('Invalid platform');
  const source = resolve(directory);
  const metadata = JSON.parse(await readFile(join(source, 'latest.json'), 'utf8'));
  if (!Number.isSafeInteger(metadata.versionCode) || metadata.versionCode < 1
    || !/^\d+\.\d+\.\d+$/.test(metadata.versionName) || !/^[a-f0-9]{40}$/.test(metadata.commit)) throw new Error('Invalid identity');
  const models = metadata.reviewModels ?? [];
  if (platform === 'android' && metadata.reviewModels !== undefined && (!Array.isArray(models) || models.length !== 2))
    throw new Error('Expected both review models');
  const files = platform === 'android' ? [...models, metadata] : [metadata.files?.installer, metadata.files?.portable];
  const target = join(base, platform);
  await mkdir(target, { recursive: true });
  const manifestPath = join(target, 'latest.json');
  let previous;
  try { previous = JSON.parse(await readFile(manifestPath, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (previous && previous.versionCode > metadata.versionCode) throw new Error('Refusing downgrade');
  if (previous?.versionCode === metadata.versionCode && JSON.stringify(previous) !== JSON.stringify(metadata)) throw new Error('Published version is immutable');
  for (const file of files) {
    if (!file || !/^[a-f0-9]{64}$/.test(file.sha256) || !Number.isSafeInteger(file.size) || file.size < 1) throw new Error('Invalid artifact');
    const name = basename(file.url);
    const expected = platform === 'android'
      ? (file === metadata ? `CubeRoot-${metadata.versionName}-${metadata.versionCode}.apk` : `review-${file.sha256}.bin`)
      : `CubeRoot-${metadata.versionName}-x64-${file === files[0] ? 'installer' : 'portable'}.exe`;
    if (name !== expected || file.url !== `https://static.cuberoot.me/downloads/${platform}/${expected}`) throw new Error('Invalid artifact URL');
    const data = await readFile(join(source, name));
    if (data.length !== file.size || createHash('sha256').update(data).digest('hex') !== file.sha256) throw new Error('Artifact checksum mismatch');
    const temporary = join(target, `${name}.next`);
    await writeFile(temporary, data, { mode: 0o644 });
    try { await link(temporary, join(target, name)); }
    catch (e) { if (e.code !== 'EEXIST') throw e; }
    finally { await unlink(temporary); }
    const stored = await readFile(join(target, name));
    if (createHash('sha256').update(stored).digest('hex') !== file.sha256) throw new Error('Immutable artifact conflict');
    const response = await fetchArtifact(file.url);
    if (!response.ok || createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex') !== file.sha256) throw new Error('Public artifact verification failed');
  }
  const archive = join(target, 'releases', String(metadata.versionCode));
  await mkdir(archive, { recursive: true });
  await writeFile(join(archive, 'latest.json'), JSON.stringify(metadata) + '\n', { mode: 0o644 });
  if (platform === 'android') {
    const pending = join(target, 'latest.apk.next');
    await rm(pending, { force: true });
    await link(join(target, basename(metadata.url)), pending);
    try { await rename(pending, join(target, 'latest.apk')); }
    finally {
      // On a retry POSIX rename can succeed without removing a same-inode source.
      await rm(pending, { force: true });
    }
  }
  await writeFile(join(target, 'latest.json.next'), JSON.stringify(metadata) + '\n', { mode: 0o644 });
  await rename(join(target, 'latest.json.next'), manifestPath);
  console.log(`Published ${platform} ${metadata.versionName} (${metadata.versionCode})`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await publish(process.argv[2], process.argv[3]);
