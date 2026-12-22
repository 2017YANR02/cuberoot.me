import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';
import type { SystemAppearanceState } from '@cuberoot/app-ui';

const nativeAppearance = registerPlugin<{
  apply(state: SystemAppearanceState): Promise<void>;
}>('SystemAppearance');

let latestRevision = 0;

export function syncMobileSystemAppearance(state: SystemAppearanceState): void {
  if (!Capacitor.isNativePlatform()) return;
  const revision = ++latestRevision;
  const run = async () => {
    const hasNativePlugin = Capacitor.isPluginAvailable('SystemAppearance');
    // On Android, SystemAppearance atomically sets both status/nav bar icon
    // contrast and window/decor background. Calling Capacitor's SystemBars.setStyle
    // on Android overwrites decorView.backgroundColor with the OS windowBackground,
    // causing light/dark mismatches when the user overrides the system theme.
    if (!hasNativePlugin || Capacitor.getPlatform() !== 'android') {
      try {
        await SystemBars.setStyle({
          style: state.dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
        });
      } catch {
        // Optional system bar styling must not block theme sync.
      }
      if (revision !== latestRevision) return;
    }
    if (hasNativePlugin) {
      try {
        await nativeAppearance.apply(state);
      } catch {
        // Older native builds without SystemAppearance still keep SystemBars style.
      }
    }
  };
  void run();
}
