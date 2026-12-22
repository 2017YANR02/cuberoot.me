import { createRequire } from 'node:module';
import { watchStageSolverAssets } from '../../scripts/copy-stage-solver-assets.mjs';
import { installedAppOutput } from '../../scripts/installed-vite.mjs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'serve' && !isPreview ? '/' : '/app/',
  resolve: {
    alias: { '@cuberoot/timer-ui/typography.css': createRequire(import.meta.url).resolve(
      '@cuberoot/timer-ui/typography-compact.css',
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
    headers: process.env.CUBEROOT_VITE_PREVIEW_ID ? { 'X-CubeRoot-Preview': process.env.CUBEROOT_VITE_PREVIEW_ID } : undefined,
    port: 1430,
    strictPort: true,
  },
}));
