import { getMiniProgramLocale, tr } from '../../lib/i18n';
import { miniProgramApi } from '../../lib/platform';
import { publicQuery } from '../../lib/public-query';
import { appendRows } from '../../lib/append-rows';

interface Term {
  id: number;
  head: string;
  body: string;
  bodyZh: string | null;
  bodyEn: string | null;
  source: string;
}
type Section = { letter: string; entries: Term[] };
const batch = 24;
// Instant, offline lookup for common abbreviations. The full glossary comes from /wiki.
const common = [
  ['CFOP', 'Cross, F2L, OLL, PLL', '十字、前两层、顶层色向、顶层排列'],
  ['F2L', 'First Two Layers', '前两层'],
  ['OLL', 'Orientation of the Last Layer', '顶层色向'],
  ['PLL', 'Permutation of the Last Layer', '顶层排列'],
  ['DNF', 'Did Not Finish', '未完成'],
  ['DNS', 'Did Not Start', '未开始'],
  ['PB', 'Personal Best', '个人最好成绩'],
  ['PR', 'Personal Record', '个人正式比赛纪录'],
  ['WR', 'World Record', '世界纪录'],
] as const;
const shortcuts: readonly string[] = common.map(item => item[0]);
const locale = getMiniProgramLocale();
const copy = {
  title: tr({ zh: '术语词典', en: 'Glossary' }),
  search: tr({ zh: '搜索缩写、中文或英文', en: 'Search terms or abbreviations' }),
  popular: tr({ zh: '常用', en: 'Popular' }),
  all: tr({ zh: '全部', en: 'All' }),
  clear: tr({ zh: '清除', en: 'Clear' }),
  loading: tr({ zh: '正在加载词典…', en: 'Loading glossary…' }),
  retry: tr({ zh: '加载失败，点击重试', en: 'Could not load. Tap to retry' }),
  empty: tr({ zh: '没有匹配的术语', en: 'No matching terms' }),
  more: tr({ zh: '查看更多', en: 'Show more' }),
};
// Keep definitions readable without referring users to external websites.
function definition(text: string | null) {
  return (text || '').replace(/https?:\/\/\S+/gi, '').trim();
}
function normalize({sections}: {sections: Section[]}) {
  return sections.flatMap(({ letter, entries }) => entries.filter(t => t.source === 'seed' && t.head).map(t => {
    const primary = definition(locale === 'zh' ? t.bodyZh : t.bodyEn);
    const other = definition(locale === 'zh' ? t.bodyEn : t.bodyZh);
    const head = t.head.trim().replace('顶层排列 - 顶层色向', '顶层色向 - 顶层排列');
    const key = head.toLowerCase();
    const rank = shortcuts.indexOf(head.split(/[ (]/)[0]!.toUpperCase());
    return {
      letter, key, rank, search: key + ' ' + definition(t.body).toLowerCase(),
      row: { id: t.id, head, body: primary || other || definition(t.body), secondary: primary && other && other !== primary ? other : '' },
    };
  }));
}
let terms = normalize({ sections: common.map(([abbr, en, zh], i) => ({
  letter: abbr.charAt(0),
  entries: [{ id: -i - 1, source: 'seed', head: abbr + ' (' + en + ') ' + zh, body: '', bodyEn: '', bodyZh: '' }],
})) });
Page({
  matches: [] as typeof terms,
  data: {
    copy, letters: [] as string[], selected: copy.popular, query: '',
    rows: [] as typeof terms[number]['row'][], loading: false, failed: false, more: false,
  },
  onShow() { if (typeof getApp === 'function') getApp<{ refreshWallpaper?(): void }>()?.refreshWallpaper?.(); },
  onLoad() {
    miniProgramApi().setNavigationBarTitle({ title: copy.title });
    this.showTerms();
    void this.loadTerms();
  },
  async loadTerms() {
    if (this.data.loading) return;
    this.setData({ loading: true, failed: false });
    try {
      const fetched = normalize(await publicQuery<{sections: Section[]}>('/wiki/terms'));
      if (!fetched.length) throw new Error('Empty glossary');
      terms = fetched;
      this.showTerms({ loading: false, letters: [copy.popular, copy.all, ...new Set(terms.map(t => t.letter))] });
    } catch {
      this.setData({ loading: false, failed: true });
    }
  },
  showTerms(changes: { query?: string; selected?: string; loading?: boolean; letters?: string[] } = {}) {
    const { query, selected } = { ...this.data, ...changes };
    const q = query.trim().toLowerCase();
    let matches = terms;
    if (q) {
      const score = (key: string) => key === q || key.startsWith(q + ' ') ? 0 : key.startsWith(q) ? 1 : key.includes(q) ? 2 : 3;
      matches = terms.filter(t => t.search.includes(q)).sort((a,b) => score(a.key) - score(b.key));
    } else if (selected === copy.popular) {
      matches = terms.filter(t => t.rank >= 0).sort((a,b) => a.rank - b.rank);
    } else if (selected !== copy.all) {
      matches = terms.filter(t => t.letter === selected);
    }
    this.matches = matches;
    this.setData({ ...changes, rows: matches.slice(0, batch).map(t => t.row), more: matches.length > batch });
  },
  input(e: WechatMiniprogram.Input) {
    this.showTerms({ query: e.detail.value });
  },
  clear() {
    this.showTerms({ query: '' });
  },
  choose(e: WechatMiniprogram.TouchEvent) {
    this.showTerms({ selected: e.currentTarget.dataset.letter, query: '' });
    miniProgramApi().pageScrollTo?.({ scrollTop: 0, duration: 0 });
  },
  loadMore() {
    if (!this.data.more) return;
    const start = this.data.rows.length;
    const rows = this.matches.slice(start, start + batch).map(t => t.row);
    this.setData({ ...appendRows(start, rows), more: start + rows.length < this.matches.length });
  },
  onReachBottom() { this.loadMore(); },
});
