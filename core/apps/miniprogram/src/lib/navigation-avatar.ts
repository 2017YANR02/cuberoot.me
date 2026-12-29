import { tabBar } from '../app.json';
import { sessionAvatarUrl } from '@cuberoot/shared/account-avatar';
import { getStoredSession, type SessionUser } from './auth';
import { isDouyinMiniProgram, miniProgramApi } from './platform';
import { SITE_ORIGIN } from './runtime-config';

export function miniProgramAvatar(user?: SessionUser) {
  return sessionAvatarUrl(user, SITE_ORIGIN, true);
}

// WeChat's system tab bar accepts a local icon up to 40 KB. An 81px RGBA
// thumbnail fits even before PNG compression and preserves the circular mask.
async function createTabIcon(url: string): Promise<string> {
  const api = miniProgramApi();
  const canvas = api.createOffscreenCanvas({ type: '2d', width: 81, height: 81 });
  const image = canvas.createImage();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = reject;
    image.src = url;
  });
  const side = Math.min(image.width, image.height);
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.arc(40.5, 40.5, 40.5, 0, 2 * Math.PI);
  ctx.clip();
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 81, 81);
  return new Promise((resolve, reject) => api.canvasToTempFilePath({
    canvas, fileType: 'png', success: result => resolve(result.tempFilePath), fail: reject,
  }));
}

// Only the App entry calls this function, so all pages share the active request.
const accountIndex = tabBar.list.findIndex(tab => tab.pagePath === 'pages/account/index');
let target: { url: string; scheme: string } | undefined;
export function syncNavigationAvatar(scheme: 'light' | 'dark') {
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  if (!page || accountIndex < 0 || !tabBar.list.some(tab => tab.pagePath === page.route)) return;
  if (isDouyinMiniProgram()) {
    page.selectComponent?.('#bottom-nav')?.refreshAvatar?.();
    return;
  }
  const url = miniProgramAvatar(getStoredSession()?.user);
  if (target?.url === url && (url || scheme === target.scheme)) return;
  const previous = target;
  const current = target = { url, scheme };
  if (!url && !previous) return;
  const api = miniProgramApi();
  const fallback = 'assets/tabbar/user-round' + (scheme === 'dark' ? '-dark' : '');
  // Clear the previous account immediately, including while its successor loads.
  api.setTabBarItem({ index: accountIndex, iconPath: fallback + '.png', selectedIconPath: fallback + '-selected.png',
    fail: () => { if (target === current && !url) target = undefined; } });
  if (!url) return;
  const retry = () => { if (target === current) target = undefined; };
  void createTabIcon(url).then(path => {
    if (target === current) api.setTabBarItem({ index: accountIndex, iconPath: path, selectedIconPath: path, fail: retry });
  }).catch(retry);
}
