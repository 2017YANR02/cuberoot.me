import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { watchStageSolverAssets } from '../../scripts/copy-stage-solver-assets.mjs';
import { installedAppOutput } from '../../scripts/installed-vite.mjs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const resolve = createRequire(import.meta.url).resolve;
const fileDownloads = readFileSync(resolve('@cuberoot/app-ui/embedded-downloads.js'), 'utf8');
const brandPath = fileURLToPath(new URL('../../assets/brand/CubeRoot-mark.svg', import.meta.url));
const startupMark = () => readFileSync(brandPath, 'utf8')
  .replace('<g>', '<style>@media (prefers-color-scheme: dark) { path { fill: #fff; } }</style><g>');
const embeddedStyles = ['embedded-layout.css', 'installed-page-loading.css']
  .map(file => readFileSync(resolve('@cuberoot/app-ui/' + file), 'utf8')).join('\n');
const embeddedPagePreview = readFileSync(resolve('@cuberoot/app-ui/embedded-page-preview.js'), 'utf8');
const embeddedTopRow = readFileSync(resolve('@cuberoot/app-ui/embedded-top-row.js'), 'utf8');
const embeddedSearchOverlay = readFileSync(resolve('@cuberoot/app-ui/embedded-search-overlay.js'), 'utf8');
const embeddedLayoutScript = ['embedded-layout.js', 'table-scroll.js']
  .map(file => readFileSync(resolve('@cuberoot/app-ui/' + file), 'utf8')).join('\n');

export default defineConfig(({ command, isPreview }) => {
  const parentOrigins = ['https://localhost'];
  if ((command === 'serve' && !isPreview) || process.env.CUBEROOT_LIVE_PREVIEW === '1') {
    parentOrigins.push('http://127.0.0.1:1420', 'http://127.0.0.1:1430');
  }
  return {
    base: command === 'serve' && !isPreview ? '/' : '/app/',
    resolve: {
      // ArkWeb renders the HarmonyOS system font through system-ui; the compact variant only adds bundled SF Pro and PingFang.
      alias: { '@cuberoot/timer-ui/typography.css': resolve('@cuberoot/timer-ui/typography-system.css') },
    },
    clearScreen: false,
    build: {
      rolldownOptions: { output: installedAppOutput },
      cssTarget: ['chrome103', 'safari15', 'ios15'],
      target: 'chrome103',
    },
    plugins: [react(), {
      name: 'stage-solver-assets',
      configureServer(server) { watchStageSolverAssets(server.config.publicDir, server.watcher); },
    }, {
      name: 'startup-brand',
      configureServer(server) {
        server.watcher.add(brandPath);
        server.middlewares.use('/startup-mark.svg', (_request, response) => {
          response.setHeader('Content-Type', 'image/svg+xml');
          response.setHeader('Cache-Control', 'no-store');
          response.end(startupMark());
        });
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'startup-mark.svg', source: startupMark() });
        this.emitFile({
          type: 'asset',
          fileName: 'embedded-layout.js',
          source: `(() => { const parentOrigins = ${JSON.stringify(parentOrigins)}; const styles = ${JSON.stringify(embeddedStyles)};\n${embeddedTopRow}\n${embeddedSearchOverlay}\n${embeddedPagePreview}\n${embeddedLayoutScript}\n${fileDownloads}\n})();`,
        });
      },
    }],
    worker: { format: 'es' as const },
    server: {
      headers: process.env.CUBEROOT_VITE_PREVIEW_ID ? { 'X-CubeRoot-Preview': process.env.CUBEROOT_VITE_PREVIEW_ID } : undefined,
      port: 1430,
      strictPort: true,
    },
  };
});
