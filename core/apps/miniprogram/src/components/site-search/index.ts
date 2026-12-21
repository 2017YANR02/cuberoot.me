import { getMiniProgramLocale, tr } from '../../lib/i18n';
import { listWebToolGroups } from '../../lib/web-routes';
import { isDouyinMiniProgram, miniProgramApi } from '../../lib/platform';

const destinations = [
  { page: 'timer', tab: true, zh: '计时器', en: 'Timer' },
  { page: 'tools', tab: true, zh: '工具（WCA 查询、平均计算、公式变换）', en: 'Tools (WCA lookup, average calculator, alg transforms)' },
  { page: 'account', tab: true, zh: '我的', en: 'Me' },
  { page: 'account-settings', zh: '账号管理', en: 'Account settings' },
  { page: 'privacy', zh: '隐私政策', en: 'Privacy policy' },
  { page: 'contact', zh: '联系与反馈', en: 'Contact and feedback' },
];

function matchingPages(value: string) {
  const query = value.trim().toLowerCase();
  const pages = destinations.filter(item => [item.en, item.zh, item.page].some(text => text.toLowerCase().includes(query)))
    .map(item => ({ page: item.page, title: tr(item), route: '' }));
  if (!query || isDouyinMiniProgram()) return pages;
  return pages.concat(listWebToolGroups(query).flatMap(group => group.tools
    .filter(tool => tool.action === 'web' && tool.key)
    .map(tool => ({ page: tool.id, title: tool.title, route: tool.key! }))));
}

Component({
  properties: { docked: Boolean },
  data: { open: false, selecting: false, query: '', label: '', closeLabel: '', empty: '', rows: matchingPages('') },
  lifetimes: { attached() { this.refresh(); } },
  pageLifetimes: { show() { this.refresh(); }, hide() { this.close(); } },
  methods: {
    refresh() {
      const lang = getMiniProgramLocale();
      this.setData({ label: tr({ zh: '全站搜索', en: 'Site search' }, lang),
        closeLabel: tr({ zh: '收起搜索', en: 'Close search' }, lang),
        empty: tr({ zh: '没有找到相关页面', en: 'No matching pages' }, lang) });
    },
    openSearch() {
      if (this.properties.docked) this.triggerEvent('searchchange', { open: true });
      else miniProgramApi().hideTabBar({ animation: false });
      this.setData({ open: true, query: '', rows: matchingPages('') });
    },
    close() {
      if (!this.data.open) return;
      this.setData({ open: false, selecting: false });
      if (this.properties.docked) this.triggerEvent('searchchange', { open: false });
      else miniProgramApi().showTabBar({ animation: false });
    },
    beginSelection() { this.setData({ selecting: true }); },
    endSelection() { this.setData({ selecting: false }); },
    blurred() { if (!this.data.selecting) this.close(); },
    input(event: WechatMiniprogram.Input) {
      this.setData({ query: event.detail.value, rows: matchingPages(event.detail.value) });
    },
    select(event: WechatMiniprogram.TouchEvent) {
      const route = event.currentTarget.dataset.route;
      if (route) {
        this.close();
        miniProgramApi().navigateTo({ url: '/pages/web/index?key=' + encodeURIComponent(route) });
        return;
      }
      const item = destinations.find(row => row.page === event.currentTarget.dataset.page);
      if (!item) return;
      this.close();
      const api = miniProgramApi();
      const url = '/pages/' + item.page + '/index';
      if (item.tab) api.switchTab({ url });
      else api.navigateTo({ url });
    },
  },
});
