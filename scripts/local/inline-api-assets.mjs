import { accessSync, constants, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { delimiter, extname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The production service supplies this directory. Local API workers also need
// it to render the first frame of a lesson without a custom poster.
if (process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_DB === '1'
    && process.env.DRIVE_FFMPEG_BIN_DIR === undefined) {
  const localBin = fileURLToPath(new URL('../../.local-data/local-dev/bin', import.meta.url));
  const binary = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const candidates = [localBin, ...(process.env.PATH ?? '').split(delimiter)];
  const directory = candidates.find(dir => {
    if (!isAbsolute(dir)) return false;
    try { accessSync(join(dir, binary), constants.X_OK); return true; }
    catch { return false; }
  });
  if (directory) process.env.DRIVE_FFMPEG_BIN_DIR = directory;
  else console.warn('Local lesson posters need FFmpeg with libwebp. Set DRIVE_FFMPEG_BIN_DIR or install ffmpeg on PATH.');
}

const mimeTypes = {
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};

// Match the production bundle's data URL imports when running the API from source.
registerHooks({
  load(url, context, nextLoad) {
    const asset = new URL(url);
    const extension = extname(asset.pathname);
    if (asset.protocol === 'file:' && extension === '.css' && !asset.search) {
      // Shared React modules import styles for the browser as side effects.
      return { format: 'module', shortCircuit: true, source: '' };
    }
    const mime = mimeTypes[extension];
    if (asset.protocol !== 'file:' || asset.search !== '?inline' || !mime) {
      return nextLoad(url, context);
    }
    const data = readFileSync(asset).toString('base64');
    return { format: 'module', shortCircuit: true, source: `export default "data:${mime};base64,${data}";` };
  },
});
