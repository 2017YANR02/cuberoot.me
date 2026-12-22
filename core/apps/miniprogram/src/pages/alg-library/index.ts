import { createWallpaperMethods, wallpaperLabels, type Editor } from '../../lib/wallpaper-editor';
import { gallery, setSolid, systemScheme, refreshQueryWallpaper } from '../../douyin/wallpaper';
import { ALG_CATALOG, ALG_PUZZLES, type AlgPuzzle } from '@cuberoot/shared/alg-catalog';
import type { AlgCase, AlgFile } from '@cuberoot/shared/alg-types';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, toWcaEventId } from '@cuberoot/shared/wca-events';
import { getMiniProgramLocale, tr } from '../../lib/i18n';
import { miniProgramApi } from '../../lib/platform';
import { publicQuery } from '../../lib/public-query';
import { appendRows } from '../../lib/append-rows';

const locale = getMiniProgramLocale();
const copy = {
  title: tr({ zh: '公式库', en: 'Algorithms' }),
  search: tr({ zh: '在当前公式集中搜索名称、分组或公式', en: 'Search this set by case, group or moves' }),
  clear: tr({ zh: '清空', en: 'Clear' }),
  loading: tr({ zh: '加载中…', en: 'Loading…' }),
  retry: tr({ zh: '加载失败，点击重试', en: 'Could not load. Tap to retry.' }),
  empty: tr({ zh: '没有匹配的公式', en: 'No matching algorithms' }),
  more: tr({ zh: '查看更多', en: 'Show more' }),
  copy: tr({ zh: '复制', en: 'Copy' }),
  failed: tr({ zh: '无法复制，请长按公式', en: 'Could not copy. Press and hold the algorithm.' }),
  label: tr({ zh: '个情况', en: 'cases' }),
};
const puzzles = ALG_PUZZLES.filter(p => ALG_CATALOG[p].length);
const names = locale === 'zh' ? EVENT_DISPLAY_ZH : EVENT_DISPLAY_EN;
const puzzleNames = puzzles.map(p => names[toWcaEventId(p)] ?? p);
function setsFor(p: AlgPuzzle) {
  return ALG_CATALOG[p].map(set => tr(set, locale));
}
function normalized(s: string) {
  return s.replace(/[′’]/g, "'").replace(/[\s()·↑↓←→]/g, '');
}
function indexCase(c: AlgCase, id: number) {
  const items = c.algs.flatMap((group, i) => group.filter(a => a.alg).map((a, j) => ({
    id: i + '-' + j,
    alg: a.alg, orientation: c.oriNames?.[i] || '', source: a.source || '',
  })));
  const name = c.number ? c.name + ' (' + c.number + ')' : c.name;
  return { id, name, group: c.subgroup, items, key: normalized(name + ' ' + c.subgroup).toLowerCase(),
    moves: items.map(a => normalized(a.alg)) };
}
type Indexed = ReturnType<typeof indexCase>;
const pageSize = 18;
function filter(rows: Indexed[], query: string) {
  const q = normalized(query);
  const label = q.toLowerCase();
  return rows.flatMap(row => {
    const items = row.key.includes(label) ? row.items : row.items.filter((_, i) => row.moves[i].includes(q));
    return items.length ? [{ id: row.id, name: row.name, group: row.group, items }] : [];
  });
}

const initial = '3x3';
function displayRow({ id, name, group, items }: ReturnType<typeof filter>[number]) {
  return { id, name, group, count: items.length, alg: items[0].alg };
}
Page({
  data: {
    wallLabels: wallpaperLabels(), wallEditor: null as Editor | null, galleryOpen: false,
    accountSection: 'settings', isTimelineEntry: false, pictures: gallery().items,
    copy, puzzleNames, puzzleIndex: puzzles.indexOf(initial), sets: setsFor(initial),
    setIndex: ALG_CATALOG[initial].findIndex(s => s.slug === 'pll'),
    query: '', loading: true, failed: false, expanded: -1, total: 0,
    rows: [] as ReturnType<typeof displayRow>[],
    alternatives: [] as Indexed['items'],
  },
  ...createWallpaperMethods({ scheme: systemScheme, refresh: refreshQueryWallpaper, commit: () => true }),
  toggleGallery() { this.setData({ galleryOpen: !this.data.galleryOpen, pictures: gallery().items }); },
  solidBackground() { setSolid(); this.refreshLocale(); },
  refreshLocale() { this.setData({ galleryOpen: false, pictures: gallery().items }); },
  entries: [] as Indexed[],
  matches: [] as ReturnType<typeof filter>,
  requestId: 0,
  onShow() { if (typeof getApp === 'function') getApp<{ refreshWallpaper?(): void }>()?.refreshWallpaper?.(); },
  onLoad() {
    miniProgramApi().setNavigationBarTitle({ title: copy.title });
    void this.loadSet();
  },
  onUnload() { ++this.requestId; },
  async loadSet() {
    const token = ++this.requestId;
    const p = puzzles[this.data.puzzleIndex];
    const set = ALG_CATALOG[p][this.data.setIndex];
    this.entries = [];
    this.matches = [];
    this.setData({ loading: true, failed: false, rows: [], alternatives: [], expanded: -1, total: 0 });
    try {
      const file = await publicQuery<AlgFile>('/alg/sets/' + p + '/' + set.slug);
      if (token !== this.requestId) return;
      this.entries = file.cases.map(indexCase);
      this.search(this.data.query);
      this.setData({ loading: false });
    } catch {
      if (token === this.requestId) this.setData({ loading: false, failed: true });
    }
  },
  choosePuzzle(e: WechatMiniprogram.PickerChange) {
    const puzzleIndex = Number(e.detail.value);
    if (puzzleIndex === this.data.puzzleIndex || !puzzles[puzzleIndex]) return;
    this.setData({ puzzleIndex, sets: setsFor(puzzles[puzzleIndex]), setIndex: 0, query: '' });
    void this.loadSet();
  },
  chooseSet(e: WechatMiniprogram.PickerChange) {
    const setIndex = Number(e.detail.value);
    if (setIndex === this.data.setIndex || !this.data.sets[setIndex]) return;
    this.setData({ setIndex, query: '' });
    void this.loadSet();
  },
  input(e: WechatMiniprogram.Input) { this.search(e.detail.value); },
  clear() { this.search(''); },
  search(query: string) {
    this.matches = filter(this.entries, query);
    this.setData({ query, expanded: -1, alternatives: [], total: this.matches.length,
      rows: this.matches.slice(0, pageSize).map(displayRow) });
  },
  loadMore() {
    const start = this.data.rows.length;
    if (start >= this.matches.length) return;
    this.setData(appendRows(start, this.matches.slice(start, start + pageSize).map(displayRow)));
  },
  onReachBottom() { this.loadMore(); },
  toggle(e: WechatMiniprogram.TouchEvent) {
    const i = Number(e.currentTarget.dataset.index);
    const expanded = this.data.expanded === i ? -1 : i;
    this.setData({ expanded, alternatives: this.matches[expanded]?.items || [] });
  },
  copyAlg(e: WechatMiniprogram.TouchEvent) {
    miniProgramApi().setClipboardData({
      data: e.currentTarget.dataset.alg,
      fail: () => miniProgramApi().showToast({ title: copy.failed, icon: 'none' }),
    });
  },
});
