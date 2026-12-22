import { createRequire } from 'node:module';
import { watchStageSolverAssets } from '../../scripts/copy-stage-solver-assets.mjs';
import { installedAppOutput } from '../../scripts/installed-vite.mjs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command, mode }) => ({
  define: command === 'serve' && mode !== 'test'
    ? { __CUBEROOT_DEV_API_ORIGIN__: 'window.location.origin' }
    : {},
  resolve: {
    alias: { '@cuberoot/timer-ui/typography.css': createRequire(import.meta.url).resolve(
      (process.env.TAURI_ENV_PLATFORM ?? process.platform) === 'darwin'
      ? '@cuberoot/timer-ui/typography-system.css'
      : '@cuberoot/timer-ui/typography-compact.css',
    ) },
  },
  clearScreen: false,
  build: { rolldownOptions: { output: installedAppOutput } },
  plugins: [react(), {
    name: 'stage-solver-assets',
    configureServer(server) { watchStageSolverAssets(server.config.publicDir, server.watcher); },
  }],
  worker: { format: 'es' },
  server: {
    port: 1420,
    strictPort: true,
    proxy: { '/v1': { target: 'https://api.cuberoot.me', changeOrigin: true } },
  },
}));
