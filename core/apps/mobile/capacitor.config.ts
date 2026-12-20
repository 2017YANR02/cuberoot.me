import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'me.cuberoot.app',
  appName: 'CubeRoot',
  // Android's ViewportLayoutPlugin fits the entire WebView, including fixed overlays.
  plugins: { SystemBars: { insetsHandling: 'disable' } },
  webDir: process.env.CUBEROOT_PUSH_ACCEPTANCE === '1' ? 'dist-push-acceptance' : 'dist',
};

export default config;
