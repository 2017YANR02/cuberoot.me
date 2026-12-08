import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { extname } from 'node:path';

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
