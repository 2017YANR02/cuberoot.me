import { ClientLoadStatus } from '@/components/StartupStatus';
import { useContext, useLayoutEffect, useRef, type RefObject } from 'react';
import { createSerializer } from 'nuqs';
import AppLink from '@/components/AppLink';
import { Download, ExternalLink, RotateCcw } from '@app-foundation/icons/lucide';
import MoreToggle from '@/components/MoreToggle';
import SearchInput from '@/components/SearchInput';
import { CompactSelect } from '@/components/CompactSelect';
import { FingerLocale, languageParam, useFingerT as useT } from './finger-locale';
import { laneLabel } from './labels';
import { digit, fingers, handName, roleOf, roles, techniques } from './yubi-labels';
import { atlasExamples, type AtlasExample } from './yubi-engine';
import { download, useYubiData, yubiLink, type Model } from './yubi';
import type { Api, Atlas, Placement, Row, Runtime } from './yubi-types';

const withLanguage = createSerializer({ ftLang: languageParam });
async function load(lib: Runtime, api: Api) {
  const [response, catalog] = await Promise.all([api('/api/action-lanes'), api('/api/catalog')]);
  if (!response.ok || !catalog.ok) throw Error();
  const atlas: Atlas = await response.json();
  const { rows }: { rows: Row[] } = await catalog.json();
  return { lib, atlas, examples: atlasExamples(lib, rows, atlas.rows) };
}

function Card({ row: r, max, variant, example, model }: {
  row: Placement; max: number; variant: string; example?: AtlasExample; model: Model;
}) {
  const lang = useContext(FingerLocale);
  const prep = example?.prep;
  const t = useT();
  const names = roles(t);
  const both = r.hand === 'BOTH';
  const hands = both || r.whole_cube ? ['R', 'L'] : [r.hand];
  const rg = r.move === 'REGRIP';
  return <article data-action-key={r.key}>
    <header data-side={both ? 'both' : r.hand}>
      <b>{rg ? 'RG' : r.move}</b>
      <div>
        <strong>{handName(r.hand, t)}</strong>
        {both ? hands.map(h => <div key={h}>{h} {r.holds_before[h as 'R' | 'L']} → {r.holds_after[h as 'R' | 'L']}</div>)
          : <div>{r.hold_before} → {r.hold_after}</div>}
      </div>
      <div>
        {t('动作', 'Action', '動作')} {r.duration.toFixed(2)}
        <small>{t('含回位', 'With recovery', '戻しまで')} {r.total.toFixed(2)}</small>
      </div>
    </header>
    <p>{variant}
      {r.whole_cube && <span>{t('双手转体', 'Both hands')}</span>}
      {prep && <small>{t('需预先调整手腕，例如用中指滑拨 ' + prep.move, 'Set up the wrist first, e.g. a middle-finger slide on ' + prep.move,
        '事前に手首の準備が必要です。例 ' + prep.move + ' の中指スライド')}</small>}</p>
    <div className="ya-row"><small>{t('相对时间', 'Relative time', '相対時間')}</small>
      <div className="ya-axis">{[0, .25, .5, .75, 1].map(n => <span key={n}>{(max * n).toFixed(2)}</span>)}</div>
    </div>
    {hands.flatMap(h => fingers.map(f => {
      const key = h + '.' + f;
      const events = r.lanes[key] ?? [];
      return <div className="ya-row" key={key} data-side={h}>
        <span title={key}>{laneLabel(h + digit[f], t)}</span>
        <div className="ya-lane">
          {events.length ? events.map((event, i) => {
            const role = roleOf(event);
            const detail = names[role] ?? names.preserve;
            return <span key={i} className="yf-span" data-role={role}
              title={detail + ' ' + event.start.toFixed(2) + '–' + event.end.toFixed(2) +
                (event.reason === 'terminal_home' ? t(' 回到起手', ' Back to home', ' ホームへ戻す') : '')}
              style={{ left: event.start / (max || 1) * 100 + '%', width: (event.end - event.start) / (max || 1) * 100 + '%' }}>{detail}</span>;
          }) : <small>{names.free}</small>}
        </div>
      </div>;
    }))}
    {example && <AppLink target="_blank" rel="noopener noreferrer" className="ya-demo"
      href={withLanguage(yubiLink('/sim/fingertricks', { engine: model, yPath: example.code, alg: example.exact.alg }), { ftLang: lang })}>
      {rg ? t('演示换手后接 U', 'Watch regrip then U', '持ち替えから U を再生')
        : t('演示 ' + example.exact.alg, 'Watch ' + example.exact.alg, example.exact.alg + ' を再生')}<ExternalLink size={13}/>
    </AppLink>}
    <details>
      <MoreToggle as="summary">{t('动作 ID 和定义', 'Action ID and definition', '動作IDと定義を見る')}</MoreToggle>
      <dl>
        <dt>{t('动作 ID', 'Action ID', '動作ID')}</dt><dd>{r.action_id}</dd>
        <dt>{t('配置键', 'Placement key', '配置キー')}</dt><dd>{r.key}</dd>
        {prep && <><dt>{t('准备动作示例', 'Example setup', '準備動作の例')}</dt><dd>{prep.engine_key}</dd></>}
        <dt>{t('耗时分类', 'Time class', '時間クラス')}</dt><dd>{r.d_class}</dd>
        <dt>{t('开始转层', 'Turn starts', '回転開始')}</dt><dd>{rg ? '—' : r.drive_start.toFixed(2)}</dd>
        <dt>{t('动作文件', 'Clip', '製品データ')}</dt><dd>{r.clip || '—'}</dd>
      </dl>
      <small>{t('单步结束后手指回到起手。连续转动时，回位路径和时机由下一步决定。',
        'In a sequence, recovery adapts to the next move.', '実際の手順では、次に使う位置へ向かう経路と時刻に変わります。')}</small>
    </details>
  </article>;
}

const blank = { hand: '', hold: '', move: '', query: '' };
type Filter = typeof blank & { shared: boolean };
export default function YubiAtlas({ api, filter, set, model, scroll }: { scroll: RefObject<number>; api?: Api; model: Model; filter: Filter; set(value: Filter): void }) {
  const t = useT();
  const { data, error, retry } = useYubiData(load, api);
  const { shared } = filter;
  const region = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const panel = region.current;
    if (!panel) return;
    panel.scrollTop = scroll.current;
    return () => { scroll.current = panel.scrollTop; };
  }, [data, scroll]);
  if (error) return <div className="ft-blank" role="alert">{t('无法加载指法图鉴', 'Unable to load atlas', '一覧を読み込めませんでした')}
    <button data-finger-control data-ft-button onClick={retry}>{t('重试', 'Retry')}</button></div>;
  if (!data) return <ClientLoadStatus />;
  const { atlas, lib, examples } = data;
  const variants: Record<string, string> = {
    ...techniques(t),
    CW: t('顺时针', 'Clockwise', '時計回り'), CCW: t('逆时针', 'Counterclockwise', '反時計回り'),
    CW_CW: t('顺时针两次', 'Twice clockwise', '時計回りに2回'), CCW_CCW: t('逆时针两次', 'Twice counterclockwise', '反時計回りに2回'),
    double: t('双指连拨', 'Two-finger double flick', '2本指のダブルフリック'), regrip: t('换手', 'Regrip'),
    hold_only: t('仅变换握姿', 'Hold change only', 'ホールド変更のみ'),
    manual_both_wrists: t('双手转腕插值', 'Two-wrist interpolation', '両手首の補間'),
  };
  const query = filter.query.trim().toLowerCase();
  const matches = lib.filterActions(atlas.rows, filter);
  const rows = query ? lib.filterActions(atlas.rows, { ...filter, query: '' }).filter(r =>
    matches.includes(r) || variants[r.variant]?.toLowerCase().includes(query)) : matches;
  const common = Math.max(1, ...rows.map(r => r.total));
  const names = roles(t);
  function selector(key: 'hand' | 'move' | 'hold', label: string, values: string[]) {
    const items = ['', ...values].map(value => ({ value, label: !value ? t('全部', 'All', 'すべて')
      : key === 'hand' ? handName(value, t) : value === 'REGRIP' ? names.regrip : value }));
    return <div><span>{label}</span><CompactSelect ariaLabel={label} value={filter[key]}
      label={items.find(k => k.value === filter[key])!.label} items={items} onChange={value => set({ ...filter, [key]: value })}/></div>;
  }
  const fit = t('单独比例', 'Fit each action', '個別の時間軸');
  const whole = t('统一比例', 'Shared scale', '共通の時間軸');
  return <section ref={region} className="ft-atlas">
    <header><h2>{t('手指分工与约束', 'Finger roles and constraints', '指の役割と制約')}</h2>
      <output>{rows.length} / {atlas.count} {t('种配置', 'placements', '配置')}</output>
    </header>
    <div className="ya-filters">
      <SearchInput ariaLabel={t('搜索指法', 'Find finger tricks', '指遣いを検索')} value={filter.query} onChange={query => set({ ...filter, query })}
        placeholder={t('搜索动作 ID 或技巧', 'Search by action ID or technique', '動作IDや技法を検索')}/>
      {selector('hand', t('手别', 'Hand', '手'), ['L', 'R', 'BOTH'])}
      {selector('move', t('转动', 'Turn', '回転'), [...new Set(atlas.rows.map(r => r.move))].sort())}
      {selector('hold', t('起手', 'Starting hold', '開始ホールド'), ['B_CW', 'U', 'F', 'D', 'B_CCW'])}
      <CompactSelect ariaLabel={t('时间比例', 'Time scale', '時間軸')} value={shared ? 'shared' : 'fit'} label={shared ? whole : fit}
        items={[{ value: 'fit', label: fit }, { value: 'shared', label: whole }]} onChange={v => set({ ...filter, shared: v === 'shared' })}/>
      <button data-finger-control data-ft-button onClick={() => set({ ...blank, shared })}><RotateCcw size={15}/>{t('清空筛选', 'Clear filters', '絞り込み解除')}</button>
      <button data-finger-control data-ft-button disabled={!rows.length} onClick={() => download('yubi-gui-action-lanes.json', { ...atlas, rows, count: rows.length })}>
        <Download size={15}/>{t('导出结果', 'Export results', '表示中のデータを書き出す')}</button>
    </div>
    <div className="yf-legend">{['driving', 'supporting', 'repositioning', 'anchor', 'wrist_motion', 'regrip', 'recovery', 'free'].map(k =>
      <span key={k}><i className="yf-span" data-role={k}/>{names[k]}</span>)}</div>
    <p>{t('每种起手单独计算，从准备完成到手指回位。转体时也显示另一只手的轨道，默认从 F 起手。',
      'Each starting hold is shown separately, from ready pose through recovery. For rotations the opposite hand starts at F.',
      '各開始ホールドの準備姿勢から回復までを表示します。全体回転では反対の手も F から始めます。')}</p>
    {!rows.length && <p>{t('没有匹配的指法', 'No matching placements', '条件に一致する配置がありません。')}</p>}
    <div className="ya-grid">{rows.map(r => <Card key={r.key} row={r} variant={variants[r.variant] ?? r.variant} example={examples?.get(r.key)} model={model} max={shared ? common : r.total}/>)}</div>
  </section>;
}
