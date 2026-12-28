import { takePlayer } from './selection';
import { localizeCity } from '@cuberoot/shared/city-localize';
import { loadLookupNames, lookupCompetitionName } from '../../lib/lookup-competition-name';
import { countryName } from '@cuberoot/shared/country-name';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { formatDateRangeIso } from '@cuberoot/shared/iso-date';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { WCA_ID_REGEX } from '@cuberoot/shared/wca-person';
import { getMiniProgramLocale, tr } from '../../lib/i18n';
import { miniProgramApi } from '../../lib/platform';
import { publicQuery } from '../../lib/public-query';
import { appendRows } from '../../lib/append-rows';

interface Match { wcaId: string; name: string; iso2: string }
interface Best { best: number; world_rank: number | null }
interface PersonPage {
  profile: {
    person: { name: string; country_iso2: string };
    personal_records: Record<string, { single?: Best; average?: Best }>;
  };
  comps: { id: string; name: string; city: string; country_iso2?: string; start_date: string; end_date: string }[];
}

const locale = getMiniProgramLocale();
const zh = locale === 'zh';
const copy = {
  title: tr({ zh: '选手查询', en: 'Players' }),
  placeholder: tr({ zh: '选手姓名或 WCA ID', en: 'Name or WCA ID' }),
  search: tr({ zh: '查询', en: 'Search' }),
  clear: tr({ zh: '清空', en: 'Clear' }),
  examples: tr({ zh: '查询示例', en: 'Examples' }),
  source: tr({ zh: '数据来自 WCA 公开赛果', en: 'Data from WCA results' }),
  short: tr({ zh: '请输入至少两个字符', en: 'Enter at least two characters' }),
  loading: tr({ zh: '查询中…', en: 'Searching…' }),
  empty: tr({ zh: '未找到选手，请核对姓名或 WCA ID', en: 'No matches. Check the name or WCA ID.' }),
  error: tr({ zh: '未能获取数据，请核对输入或稍后重试', en: 'Could not load results. Check your query or retry later.' }),
  retry: tr({ zh: '重试', en: 'Retry' }),
  back: tr({ zh: '返回搜索结果', en: 'Back to results' }),
  best: tr({ zh: '个人最佳', en: 'Personal bests' }),
  event: tr({ zh: '项目', en: 'Event' }),
  single: tr({ zh: '单次', en: 'Single' }),
  average: tr({ zh: '平均', en: 'Average' }),
  world: tr({ zh: '世界排名', en: 'World rank' }),
  competitions: tr({ zh: '参赛记录', en: 'Competitions' }),
  more: tr({ zh: '查看更多', en: 'Show more' }),
};
const examples: Match[] = [
  { name: 'Xuanyi Geng (耿暄一)', wcaId: '2023GENG02', iso2: 'CN' },
  { name: 'Max Park', wcaId: '2012PARK03', iso2: 'US' },
  { name: 'Feliks Zemdegs', wcaId: '2009ZEMD01', iso2: 'AU' },
];
function identity(item: Match) {
  return { wcaId: item.wcaId, name: displayCuberName(item.name, zh), region: countryName(item.iso2, zh) };
}
function historyRow(comp: PersonPage['comps'][number]) {
  return {
    id: comp.id,
    name: lookupCompetitionName(comp.id, comp.name, zh, comp.start_date),
    detail: [formatDateRangeIso(comp.start_date, comp.end_date), localizeCity(comp.city, zh, comp.country_iso2)].filter(Boolean).join(' '),
  };
}
function summarize(id: string, profile: PersonPage['profile'], comps: PersonPage['comps']) {
  const bests = WCA_EVENT_ORDER.flatMap(event => {
    const pr = profile.personal_records[event];
    if (!pr) return [];
    return [{
      event, label: tr({ zh: EVENT_DISPLAY_ZH[event], en: EVENT_DISPLAY_EN[event] }, locale),
      single: formatWcaResult(pr.single?.best ?? 0, event, 'single'),
      average: formatWcaResult(pr.average?.best ?? 0, event, 'average'),
      singleRank: pr.single?.world_rank || '—', averageRank: pr.average?.world_rank || '—',
    }];
  });
  return { ...identity({ wcaId: id, name: profile.person.name, iso2: profile.person.country_iso2 }),
    bests, history: comps.slice(0, 10).map(historyRow), historyCount: comps.length };
}

const initial = {
  loading: false, notice: '', retry: false, selected: '',
  matches: [] as ReturnType<typeof identity>[], detail: null as ReturnType<typeof summarize> | null,
};
Page({
  data: { copy, examples: examples.map(identity), query: '', ...initial },
  competitions: [] as PersonPage['comps'],
  sequence: 0,
  onLoad() { miniProgramApi().setNavigationBarTitle({ title: copy.title }); },
  onShow() {
    if (typeof getApp === 'function') getApp<{ refreshWallpaper?(): void }>()?.refreshWallpaper?.();
    const id = takePlayer();
    if (!id) return;
    this.setData({ ...initial, query: id });
    void this.lookup(id);
    miniProgramApi().pageScrollTo?.({ scrollTop: 0, duration: 0 });
  },
  onUnload() { ++this.sequence; },
  input(e: WechatMiniprogram.Input) {
    ++this.sequence;
    this.setData({ ...initial, query: e.detail.value });
  },
  clear() {
    ++this.sequence;
    this.setData({ ...initial, query: '' });
  },
  back() {
    ++this.sequence;
    this.setData({ ...initial, matches: this.data.matches });
  },
  select(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id;
    if (!WCA_ID_REGEX.test(id)) return;
    if (!this.data.matches.length) this.setData({ query: id });
    void this.lookup(id);
  },
  search() { void this.lookup(); },
  retry() { void this.lookup(this.data.selected); },
  async lookup(selected = '') {
    const seq = ++this.sequence;
    const q = selected || this.data.query.trim();
    if (q.length < 2) {
      this.setData({ ...initial, notice: copy.short });
      return;
    }
    this.setData({ ...initial, loading: true, selected, matches: selected ? this.data.matches : [] });
    try {
      const id = q.toUpperCase();
      if (WCA_ID_REGEX.test(id)) {
        const [response] = await Promise.all([
          publicQuery<PersonPage>('/wca/person-page?wcaId=' + id), loadLookupNames(zh),
        ]);
        if (seq !== this.sequence) return;
        this.competitions = response.comps.slice().sort((a, b) => b.start_date.localeCompare(a.start_date));
        this.setData({ detail: summarize(id, response.profile, this.competitions), loading: false });
      } else {
        const people = await publicQuery<Match[]>('/recon/search-solvers?q=' + encodeURIComponent(q));
        if (seq !== this.sequence) return;
        const matches = people.filter(p => WCA_ID_REGEX.test(p.wcaId)).map(identity);
        this.setData({ matches, loading: false, notice: matches.length ? '' : copy.empty });
      }
    } catch {
      if (seq === this.sequence) this.setData({ loading: false, retry: true, notice: copy.error });
    }
  },
  showMore() {
    const detail = this.data.detail;
    if (!detail || detail.history.length >= detail.historyCount) return;
    const start = detail.history.length;
    this.setData(appendRows(start, this.competitions.slice(start, start + 20).map(historyRow), 'detail.history'));
  },
});
