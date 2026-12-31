// Run before MySQL or workspace installation. Import the very same bytes on a miss.
import { createHash } from 'node:crypto';
import { appendFileSync, createWriteStream, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

export const ZIP_FILENAME = 'wca-developer-database-dump.zip';
const EXPORT_URL = 'https://www.worldcubeassociation.org/wst/' + ZIP_FILENAME;

export async function downloadExport(destPath: string): Promise<string> {
  const start = Date.now();
  console.log(`Downloading ${EXPORT_URL}`);
  const response = await fetch(EXPORT_URL);
  if (!response.ok || !response.body) throw new Error(`Download failed: HTTP ${response.status}`);
  const digest = createHash('sha256');
  await pipeline(response.body, async function* (chunks) {
    for await (const chunk of chunks) {
      digest.update(chunk);
      yield chunk;
    }
  }, createWriteStream(destPath, { flags: 'wx' }));
  const size = statSync(destPath).size;
  if (!size) throw new Error('Empty WCA export');
  console.log(`Downloaded ${(size / 1024 / 1024).toFixed(0)} MB in ${(Date.now() - start) / 1000}s`);
  return digest.digest('hex');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { GITHUB_OUTPUT, RUNNER_TEMP } = process.env;
  if (!GITHUB_OUTPUT || !RUNNER_TEMP) throw new Error('Expected a GitHub Actions runner');
  const path = resolve(RUNNER_TEMP, ZIP_FILENAME);
  const digest = await downloadExport(path);
  appendFileSync(GITHUB_OUTPUT, `dump_sha256=${digest}\npath=${path}\n`);
}
