import { miniProgramApi } from '../lib/platform';
import { tr } from '../lib/i18n';

App({
  onLaunch() {
    const api = miniProgramApi();
    const tabs = [
      tr({ zh: '公式库', en: 'Algs' }),
      tr({ zh: '选手', en: 'Players' }),
      tr({ zh: '纪录', en: 'Records' }),
      tr({ zh: '词典', en: 'Glossary' }),
    ];
    tabs.forEach((text, index) => api.setTabBarItem?.({ index, text }));
  },
});
