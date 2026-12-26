import { miniProgramApi } from '../lib/platform';
import { clearPicture, gallery, pictureView } from '../lib/native-wallpaper';
export { gallery };

const DOUYIN_CHROME = {
  light: {
    backgroundColor: '#ffffff',
    frontColor: '#000000' as const,
    color: '#626874',
    selectedColor: '#2563eb',
    borderStyle: 'white' as const,
  },
  dark: {
    backgroundColor: '#111111',
    frontColor: '#ffffff' as const,
    color: '#a3a3a3',
    selectedColor: '#87b6ff',
    borderStyle: 'black' as const,
  },
};

export function systemScheme(): 'light' | 'dark' {
  const api = miniProgramApi();
  try {
    return (api.getAppBaseInfo?.().theme ?? api.getSystemInfoSync().theme) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function syncDouyinTheme(theme?: string): 'light' | 'dark' {
  const scheme: 'light' | 'dark' = theme === 'dark' || theme === 'light' ? theme : systemScheme();
  const chrome = DOUYIN_CHROME[scheme];
  const api = miniProgramApi();
  try {
    api.setNavigationBarColor?.({ backgroundColor: chrome.backgroundColor, frontColor: chrome.frontColor });
  } catch { /* optional host API */ }
  try {
    api.setBackgroundColor?.({ backgroundColor: chrome.backgroundColor });
  } catch { /* optional host API */ }
  try {
    api.setTabBarStyle?.({
      backgroundColor: chrome.backgroundColor,
      color: chrome.color,
      selectedColor: chrome.selectedColor,
      borderStyle: chrome.borderStyle,
    });
  } catch { /* optional host API */ }
  return scheme;
}

export function refreshQueryWallpaper(event?: { theme?: string }) {
  const photos = gallery();
  const scheme = syncDouyinTheme(event?.theme);
  const selected = photos.items.find(p => p.id === photos[scheme]);
  const nativeWallpaper = selected ? pictureView(selected, scheme) : null;
  if (typeof getCurrentPages === 'function') {
    for (const page of getCurrentPages()) page.setData({ nativeWallpaper, wallScheme: scheme });
  }
}
export function setSolid() {
  clearPicture(systemScheme());
  refreshQueryWallpaper();
}
