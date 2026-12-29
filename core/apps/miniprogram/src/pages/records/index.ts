import { openPlayer } from '../players/selection';
import { loadLookupNames, lookupCompetitionName } from '../../lib/lookup-competition-name';
import { WCA_ID_REGEX } from '@cuberoot/shared/wca-person';
import { countryName } from '@cuberoot/shared/country-name';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { RECORD_NOTIFICATION_EVENTS } from '@cuberoot/shared/record-notifications';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { parseWcaRecordsBundle, selectCurrentRecords, WCA_WORLD_RECORDS_PATH } from '@cuberoot/shared/wca-records';
import { getMiniProgramLocale, tr } from '../../lib/i18n';
import { miniProgramApi } from '../../lib/platform';
import { publicQuery } from '../../lib/public-query';

const scopes = ['world', 'china', 'recent'] as const;
type Scope = typeof scopes[number];
interface Recent {
  id: string; tag: string; type: 'single' | 'average'; attemptResult: number;
  eventId: string; personName: string; countryIso2: string; competitionId: string;
  competitionName?: string; competitionNameZh?: string | null;
}
const locale = getMiniProgramLocale();
const zh = locale === 'zh';
const copy = {
  title: tr({ zh: '纪录查询', en: 'Records' }),
  scopes: [tr({ zh: '世界纪录', en: 'World' }), tr({ zh: '中国纪录', en: 'China' }), tr({ zh: '近期纪录', en: 'Recent' })],
  events: [tr({ zh: '全部项目', en: 'All events' }), ...RECORD_NOTIFICATION_EVENTS.map(eventName)],
  single: tr({ zh: '单次', en: 'Single' }),
  average: tr({ zh: '平均', en: 'Average' }),
  refresh: tr({ zh: '刷新', en: 'Refresh' }),
  loading: tr({ zh: '查询中…', en: 'Loading…' }),
  failed: tr({ zh: '未能获取纪录，请稍后重试', en: 'Could not load records. Please try again.' }),
  empty: tr({ zh: '暂无符合条件的纪录', en: 'No matching records' }),
  updated: tr({ zh: 'WCA 公开赛果更新于', en: 'WCA results updated' }),
  provisional: tr({ zh: '近期纪录可能尚未正式确认', en: 'Recent records may be provisional' }),
};
function eventName(event: string) {
  return tr({ zh: EVENT_DISPLAY_ZH[event], en: EVENT_DISPLAY_EN[event] }, locale) || event;
}
function result(event: string, type: 'single' | 'average', value: number, name: string, iso2: string) {
  return {
    event, label: eventName(event), type: copy[type], value: formatWcaResult(value, event, type),
    name: displayCuberName(name, zh), region: countryName(iso2, zh),
  };
}
async function loadRecords(scope: Scope) {
  if (scope === 'recent') {
    const [{ records }] = await Promise.all([
      publicQuery<{ records: Recent[] }>('/wca/recent-records?v=2'), loadLookupNames(zh),
    ]);
    const rows = records.map(row => ({
      ...result(row.eventId, row.type, row.attemptResult, row.personName, row.countryIso2),
      id: row.id, wcaId: '', tag: row.tag,
      competition: lookupCompetitionName(row.competitionId, row.competitionName, zh, undefined, row.competitionNameZh),
    }));
    return { rows, note: copy.provisional };
  }
  const path = scope === 'world' ? WCA_WORLD_RECORDS_PATH : '/stats/records/history/country/CN.json';
  const [data] = await Promise.all([publicQuery(path), loadLookupNames(zh)]);
  const bundle = parseWcaRecordsBundle(data);
  if (!bundle) throw new Error('Invalid record history');
  const active = new Set<string>(RECORD_NOTIFICATION_EVENTS);
  // Include WR and continental marks held by Chinese competitors in the national list.
  const records = selectCurrentRecords(bundle.rows.filter(row => active.has(row.e)
    && (scope !== 'world' || row.l === 'WR') && !(row.e === '333mbf' && row.t === 'a')));
  const rows = records.map((row, index) => ({
    ...result(row.e, row.t === 's' ? 'single' : 'average', row.v, row.pn, row.pc || ''),
    id: String(index), wcaId: WCA_ID_REGEX.test(row.p) ? row.p : '', tag: '',
    competition: [row.d, lookupCompetitionName(row.c, row.cn, zh, row.d)].filter(Boolean).join(' '),
  }));
  return { rows, note: copy.updated + ' ' + bundle.updated };
}
type RecordsResult = Awaited<ReturnType<typeof loadRecords>>;
function filterRows(rows: RecordsResult['rows'], index: number) {
  return index === 0 ? rows : rows.filter(row => row.event === RECORD_NOTIFICATION_EVENTS[index - 1]);
}
Page({
  data: { copy, scope: 0, eventIndex: 0, rows: [] as RecordsResult['rows'], loading: false, error: '', note: '' },
  sequence: 0,
  allRows: [] as RecordsResult['rows'],
  onShow() { if (typeof getApp === 'function') getApp<{ refreshWallpaper?(): void }>()?.refreshWallpaper?.(); },
  onLoad() {
    miniProgramApi().setNavigationBarTitle({ title: copy.title });
    void this.load(0);
  },
  player(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id;
    if (id && this.data.scope !== 2) openPlayer(id);
  },
  onUnload() { ++this.sequence; },
  changeScope(e: WechatMiniprogram.TouchEvent) {
    const index = Number(e.currentTarget.dataset.index);
    if (scopes[index] && index !== this.data.scope) void this.load(index);
  },
  changeEvent(e: WechatMiniprogram.PickerChange) {
    const eventIndex = Number(e.detail.value);
    this.setData({ eventIndex, rows: filterRows(this.allRows, eventIndex) });
  },
  refresh() { void this.load(this.data.scope); },
  async load(scope: number) {
    const seq = ++this.sequence;
    if (scope === this.data.scope) {
      // Leave the last confirmed rows and update date readable during refresh.
      this.setData({ loading: true, error: '' });
    } else {
      this.allRows = [];
      this.setData({ scope, loading: true, rows: [], note: '', error: '' });
    }
    try {
      const { rows, note } = await loadRecords(scopes[scope]);
      if (seq !== this.sequence) return;
      this.allRows = rows;
      this.setData({ rows: filterRows(rows, this.data.eventIndex), note, loading: false });
    } catch {
      if (seq === this.sequence) this.setData({ error: copy.failed, loading: false });
    }
  },
});
