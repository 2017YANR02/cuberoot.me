import { refreshQueryWallpaper } from './wallpaper';
import { miniProgramApi } from '../lib/platform';
import { tr } from '../lib/i18n';

App({
  refreshWallpaper: refreshQueryWallpaper,
  onLaunch() {
    const api = miniProgramApi();
    api.onWindowResize?.(refreshQueryWallpaper);
    api.onThemeChange?.(refreshQueryWallpaper);
    const tabs = [
      tr({ zh: '公式库', en: 'Algs' }),
      tr({ zh: '选手', en: 'Players' }),
      tr({ zh: '纪录', en: 'Records' }),
      tr({ zh: '词典', en: 'Glossary' }),
    ];
    tabs.forEach((text, index) => api.setTabBarItem?.({ index, text }));
  },
});
