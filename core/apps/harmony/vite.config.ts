import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { watchStageSolverAssets } from '../../scripts/copy-stage-solver-assets.mjs';
import { installedAppOutput } from '../../scripts/installed-vite.mjs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const resolve = createRequire(import.meta.url).resolve;
const pdfDownloads = readFileSync(new URL('./src/pdf-downloads.js', import.meta.url), 'utf8');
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
      alias: { '@cuberoot/timer-ui/typography.css': resolve(
        '@cuberoot/timer-ui/typography-compact.css',
      ) },
    },
    clearScreen: false,
    build: { rolldownOptions: { output: installedAppOutput } },
    plugins: [react(), {
      name: 'harmony-embedded-assets',
      configureServer(server) { watchStageSolverAssets(server.config.publicDir, server.watcher); },
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'embedded-layout.js',
          source: `(() => { const parentOrigins = ${JSON.stringify(parentOrigins)}; const styles = ${JSON.stringify(embeddedStyles)};\n${embeddedTopRow}\n${embeddedSearchOverlay}\n${embeddedPagePreview}\n${embeddedLayoutScript}\n${pdfDownloads}\n})();`,
        });
      },
    }],
    worker: { format: 'es' },
    server: {
      headers: process.env.CUBEROOT_VITE_PREVIEW_ID ? { 'X-CubeRoot-Preview': process.env.CUBEROOT_VITE_PREVIEW_ID } : undefined,
      port: 1430,
      strictPort: true,
    },
  };
});
