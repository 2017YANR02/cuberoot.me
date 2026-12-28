import { watchStageSolverAssets } from '../../scripts/copy-stage-solver-assets.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { timerDeviceMenuIcons, timerDeviceMenuIconSize } from '@cuberoot/timer-ui/timer-device-menu-icons';
import { defineConfig } from 'vite';
import { installedAppOutput } from '../../scripts/installed-vite.mjs';

const resolve = createRequire(import.meta.url).resolve;
const brandPath = fileURLToPath(new URL('../../assets/brand/CubeRoot-mark.svg', import.meta.url));
const startupMark = () => readFileSync(brandPath, 'utf8')
  .replace('<g>', '<style>@media (prefers-color-scheme: dark) { path { fill: #fff; } }</style><g>');
const parentOrigins = ['capacitor://localhost', 'https://localhost'];
if (process.env.CUBEROOT_LIVE_PREVIEW === '1') parentOrigins.push('http://127.0.0.1:1420');
const embeddedStyles = ['embedded-layout.css', 'installed-page-loading.css']
  .map(file => readFileSync(resolve('@cuberoot/app-ui/' + file), 'utf8')).join('\n');
const embeddedPagePreview = readFileSync(resolve('@cuberoot/app-ui/embedded-page-preview.js'), 'utf8');
const fileDownloads = readFileSync(resolve('@cuberoot/app-ui/embedded-downloads.js'), 'utf8');
const embeddedTopRow = readFileSync(resolve('@cuberoot/app-ui/embedded-top-row.js'), 'utf8');
const embeddedSearchOverlay = readFileSync(resolve('@cuberoot/app-ui/embedded-search-overlay.js'), 'utf8');
const embeddedLayoutScript = ['embedded-layout.js', 'table-scroll.js']
  .map(file => readFileSync(resolve('@cuberoot/app-ui/' + file), 'utf8')).join('\n');

export default defineConfig({
  server: {
    headers: process.env.CUBEROOT_VITE_PREVIEW_ID ? { 'X-CubeRoot-Preview': process.env.CUBEROOT_VITE_PREVIEW_ID } : undefined,
    // Capacitor copies index.html into both native projects during a rebuild.
    watch: { ignored: ['**/apps/mobile/android/**', '**/apps/mobile/ios/**'] },
  },
  resolve: {
    alias: process.env.CUBEROOT_IOS_BUILD === '1'
      ? { '@cuberoot/timer-ui/typography.css': resolve('@cuberoot/timer-ui/typography-system.css') }
      : { '@cuberoot/timer-ui/typography.css': resolve('@cuberoot/timer-ui/typography-compact.css') },
  },
  build: {
    rolldownOptions: { output: installedAppOutput },
    // iOS is a separate CSS target from desktop Safari (e.g. -webkit-text-size-adjust).
    cssTarget: ['chrome103', 'safari15', 'ios15'],
    target: 'chrome103',
  },
  plugins: [react(), {
    name: 'startup-brand',
    transformIndexHtml(_html, { server }) {
      if (!server) return;
      return [{
        tag: 'script',
        injectTo: 'head-prepend',
        // The paired iPhone tunnel is private, but WebKit treats its HTTP origin as non-secure.
        children: `
          if (location.hostname.startsWith('[fd') && !crypto.randomUUID) {
            crypto.randomUUID = () => {
              const bytes = crypto.getRandomValues(new Uint8Array(16));
              bytes[6] = (bytes[6] & 15) | 64;
              bytes[8] = (bytes[8] & 63) | 128;
              const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
              return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
            };
          }
        `,
      }];
    },
    configureServer(server) {
      watchStageSolverAssets(server.config.publicDir, server.watcher);
      server.watcher.add(brandPath);
      server.middlewares.use('/startup-mark.svg', (_request, response) => {
        response.setHeader('Content-Type', 'image/svg+xml');
        response.setHeader('Cache-Control', 'no-store');
        response.end(startupMark());
      });
    },
    handleHotUpdate({ file, server }) {
      if (file === brandPath) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    },
    generateBundle() {
      if (process.env.CUBEROOT_IOS_BUILD === '1') {
        this.emitFile({ type: 'asset', fileName: 'home-toolbar.js', source: readFileSync(resolve('@cuberoot/app-ui/apple/home-toolbar.js'), 'utf8') });
        for (const cue of ['begin-record', 'end-record']) {
          this.emitFile({ type: 'asset', fileName: `sounds/${cue}.wav`,
            source: readFileSync(resolve(`@cuberoot/timer-ui/video/${cue}.wav`)) });
        }
        for (const [key, Icon] of Object.entries(timerDeviceMenuIcons)) {
          this.emitFile({ type: 'asset', fileName: `timer-menu-icons/device-${key}.svg`,
            source: renderToStaticMarkup(createElement(Icon, { size: timerDeviceMenuIconSize, color: 'black' })) });
        }
        this.emitFile({ type: 'asset', fileName: 'guest-tour.js', source: readFileSync(resolve('@cuberoot/app-ui/guest-tour.js'), 'utf8') });
      }
      this.emitFile({ type: 'asset', fileName: 'startup-mark.svg', source: startupMark() });
      this.emitFile({
        type: 'asset',
        fileName: 'embedded-downloads.js',
        source: `(() => { const parentOrigins = ${JSON.stringify(parentOrigins)};\n${fileDownloads}\n})();`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'embedded-layout.js',
        source: `(() => { const parentOrigins = ${JSON.stringify(parentOrigins)}; const styles = ${JSON.stringify(embeddedStyles)};\n${embeddedTopRow}\n${embeddedSearchOverlay}\n${embeddedPagePreview}\n${embeddedLayoutScript}\n})();`,
      });
    },
  }],
  worker: { format: 'es' },
});
