import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'serve' && !isPreview ? '/' : '/app/',
  clearScreen: false,
  plugins: [react()],
  worker: { format: 'es' },
  server: {
    headers: process.env.CUBEROOT_VITE_PREVIEW_ID ? { 'X-CubeRoot-Preview': process.env.CUBEROOT_VITE_PREVIEW_ID } : undefined,
    port: 1430,
    strictPort: true,
  },
}));
