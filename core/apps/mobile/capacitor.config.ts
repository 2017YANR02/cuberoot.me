import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'me.cuberoot.app',
  appName: 'CubeRoot',
  webDir: process.env.CUBEROOT_PUSH_ACCEPTANCE === '1' ? 'dist-push-acceptance' : 'dist',
  plugins: {
    SystemBars: {
      initialViewportFitValueHint: 'cover',
      // ViewportLayoutPlugin owns every window inset; the plugin must not apply its own.
      insetsHandling: 'disable',
    },
  },
};

export default config;
