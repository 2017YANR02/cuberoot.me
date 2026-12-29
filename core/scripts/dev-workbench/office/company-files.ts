import { constants } from 'node:fs';
import { open, readFile, realpath } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { join } from 'node:path';

// Use the public /space loader without proxying the website or exposing an
// arbitrary file endpoint. Only the company export's own texture list is served.
export const companyPrefix = '/assets/space/blender-v1/';
const asset = 'company-original';
const texture = /^textures\/[a-f0-9]{24}\.png$/;
const digest = /^[a-f0-9]{64}$/;

export function companyFiles(core: string) {
  const directory = join(core, 'packages/client/public', companyPrefix);
  const manifestName = asset + '.json';
  let allowed = new Map<string, { file: string; type: string; bytes?: number }>();
  return async function serve(route: string, res: ServerResponse) {
    const name = route.slice(companyPrefix.length);
    if (name === manifestName) {
      const file = join(directory, manifestName);
      if ((await realpath(file)) !== file) throw Error('missing');
      const { asset: model, bytes, sha256, schemaVersion, textures } = JSON.parse(await readFile(file, 'utf8'));
      if (
        model !== asset ||
        !digest.test(sha256) ||
        schemaVersion !== 2 ||
        !Number.isSafeInteger(bytes) ||
        bytes < 1 ||
        bytes > 96 * 1024 * 1024 ||
        !Array.isArray(textures) ||
        textures.length > 128 ||
        textures.some((t) => typeof t !== 'string' || !texture.test(t))
      )
        throw Error('missing');
      allowed = new Map(textures.map((t) => [t, { file: t, type: 'image/png' }]));
      allowed.set(asset + '.glb?v=' + sha256, { file: asset + '.glb', type: 'model/gltf-binary', bytes });
      res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ asset, bytes, sha256, schemaVersion }));
      return;
    }
    const entry = allowed.get(name);
    if (!entry) throw Error('missing');
    const file = join(directory, entry.file);
    if ((await realpath(file)) !== file) throw Error('missing');
    const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size > 96 * 1024 * 1024 || (entry.bytes && info.size !== entry.bytes))
        throw Error('missing');
      const body = await handle.readFile();
      res.writeHead(200, { 'Content-Type': entry.type, 'Content-Length': body.length }).end(body);
    } finally {
      await handle.close();
    }
  };
}
