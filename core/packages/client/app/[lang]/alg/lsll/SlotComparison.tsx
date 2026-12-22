'use client';

import MoreToggle from '@/components/MoreToggle';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import PageHeading from '@/components/PageHeading';
import { FaceletsCube } from '@/components/FaceletsCube';
import { SearchInput } from '@/components/SearchInput';
import Link from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { zblsCardFacelets, zblsLibRefs } from '@/lib/lsll/class3';
import { distribution, exportSlots, findSlot, goals, masks, shortest, slots, solutions } from '@/lib/lsll/slot-htm';
import { downloadCsv } from '@/lib/scramble-dist/download';
import './slot-comparison.css';

const scopes = [slots.filter(s => !s.pure), slots].map(rows => ({
  rows, summaries: masks.map(m => distribution(rows, m)),
}));

export default function SlotComparison() {
  const t = useT();
  const [scope, setScope] = useState(0);
  const [mask, setMask] = useState(2);
  const [expanded, setExpanded] = useState(false);
  const [depth, setDepth] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [query, setQuery] = useState('');
  const { rows, summaries } = scopes[scope];
  const active = summaries.find(s => s.mask === mask)!;
  const peak = Math.max(...active.bins.map(b => b[1]));
  const filtered = rows.filter(s => depth === null || shortest(s, mask) === depth);
  const match = query.trim() ? findSlot(query) : null;
  const slot = match?.slot ?? filtered[index];
  const ref = zblsLibRefs(slot.id)?.[0];
  const names = [t('十字', 'Cross'), t('一字', 'Line'), t('L 形', 'L'), t('点形', 'Dot')];
  const label = (m: number) => m === 15 ? t('不限', 'Any') :
    names.filter((_, i) => m & goals[i]).join(' / ');
  const method = (m: number) => ({1: 'ZBLS', 2: 'ILS', 4: 'LLS', 15: 'F2L'}[m] ?? '');
  const select = (m: number, d: number | null = null) => {
    setMask(m); setDepth(d); setIndex(0);
  };
  const download = () => downloadCsv('last-slot-' + active.total + '.csv',
    'family,case,phi,scramble,' + ['cross','line','L','dot'].map(n => n+'_htm,'+n+'_auf,'+n+'_alg').join(','),
    exportSlots(rows));

  return <div className="alg-root">
    <div className="alg-cat-header">
      <PageHeading backHref="/alg/lsll" titleClassName="alg-cat-title">
        {t('末槽步数对比', 'Last slot comparison')}
      </PageHeading>
      <select className="native-select alg-view-toggle" aria-label={t('统计范围', 'Scope')} value={scope}
        onChange={e => { setScope(Number(e.target.value)); select(mask); }}>
        <option value={0}>{t('末槽未完成', 'Unsolved pair')}</option>
        <option value={1}>{t('包含已归位对子', 'Include solved pairs')}</option>
      </select>
      {process.env.NODE_ENV === 'development' && <Link className="btn-secondary slot-entry" href="/alg/lsll?cls=ils" prefetch={false}>
        {t('筛选 ILS / LLS', 'Review ILS / LLS')}
      </Link>}
      <button className="btn-secondary slot-entry" onClick={download}>{t('下载公式 CSV', 'Download CSV')}</button>
    </div>
    <div className="slot-compare">
      <p className="lsll-intro">{t(
        '底层十字和前三槽已解，末槽固定在右前方。只限定顶层棱的朝向，角块不限。起手 U 调整不计步。',
        'Cross and three slots solved, front right last. Only last-layer edge orientation is constrained. Initial AUF is free.')}</p>
      <table>
        <thead><tr>
          <th>{t('目标', 'Target')}</th><th>{t('平均 HTM', 'Mean HTM')}</th>
          <th>{t('比 ZBLS 少', 'Saved vs ZBLS')}</th><th>{t('最深', 'Max')}</th>
          <th>{t('短于 ZBLS', 'Beats ZBLS')}</th>
        </tr></thead>
        <tbody>{summaries.slice(0, expanded ? summaries.length : 5).map(s =>
          <tr key={s.mask} data-active={mask === s.mask}>
            <th scope="row"><button className="slot-mask" aria-pressed={s.mask === mask} onClick={() => select(s.mask)}>
              {method(s.mask)} {label(s.mask)}</button></th>
            <td><strong>{s.avg.toFixed(3)}</strong></td>
            <td>{s.mask === 1 ? '—' : (summaries[0].avg - s.avg).toFixed(3)}</td>
            <td>{s.max}</td><td>{s.mask === 1 ? '—' : (100 * s.wins / s.total).toFixed(1) + '%'}</td>
          </tr>)}</tbody>
      </table>
      <div className="slot-toolbar">
        <MoreToggle className="btn-secondary slot-entry" expanded={expanded} onClick={() => {
          if (expanded && ![...goals, 15].includes(mask)) select(2);
          setExpanded(!expanded);
        }}>{expanded ? t('收起组合', 'Hide combinations') : t('全部 15 种目标', 'All 15 targets')}</MoreToggle>
        <span>{t('按出现概率加权', 'Weighted by frequency')} ({rows.length} {t('种情况', 'cases')}, {active.total} {t('个状态', 'states')})</span>
      </div>

      <h2>{method(mask)} {label(mask)} {t('步数分布', 'distribution')}</h2>
      <div className="slot-bars">
        {active.bins.map(([n, count]) => <button className="slot-bin" key={n} disabled={!count} aria-pressed={depth === n && !query.trim()}
          aria-label={n + ' HTM, ' + count + ' / ' + active.total}
          onClick={() => { select(mask, n === depth ? null : n); setQuery(''); }}>
          <span>{count}</span>
          <i style={{height: count ? Math.max(2, 72 * count / peak) : 0}} />
          <strong>{n}</strong>
        </button>)}
      </div>
      <p className="lsll-intro">{t('选择表中目标切换分布。横轴为 HTM，柱上为状态数。点柱形筛选公式。', 'Choose a target in the table. Bars show state counts by HTM. Select a bar to filter cases.')}</p>
      <div className="lsll-locate">
        <SearchInput value={query} onChange={setQuery} className="lsll-locate-field" inputClassName="lsll-locate-input"
          placeholder={t("粘贴打乱，如 R U R'", "Paste a scramble, e.g. R U R'")} spellCheck={false} />
        {!query.trim() && <>
          <button className="btn-secondary slot-arrow" aria-label={t('上一个', 'Previous')} onClick={() => setIndex((index + filtered.length - 1) % filtered.length)}><ChevronLeft size={17}/></button>
          <select className="native-select" aria-label={t('末槽情况', 'Slot case')} value={index}
            onChange={e => setIndex(Number(e.target.value))}>
            {filtered.map((s,i) => <option key={s.id} value={i}>{i+1}/{filtered.length}　{s.letter} {zblsLibRefs(s.id)?.[0]?.name ?? s.code}</option>)}
          </select>
          <button className="btn-secondary slot-arrow" aria-label={t('下一个', 'Next')} onClick={() => setIndex((index + 1) % filtered.length)}><ChevronRight size={17}/></button>
        </>}
      </div>
      {query.trim() && !match ? <p role="alert">{t('请用 U R F D L B 面转，保持底层十字和另外三槽已解。', 'Use U R F D L B turns and leave the cross and other three slots solved.')}</p> :
        <div className="slot-detail">
          <FaceletsCube fd={match ? zblsCardFacelets(match.raw, false) : zblsCardFacelets(slot.id)} size={128} alt={slot.letter}/>
          <div>
            <div className="slot-toolbar">
              {ref && <Link href={`/alg/3x3/zbls/${ref.slug}`} prefetch={false}>{slot.letter} {ref.name}</Link>}
              {!match && <span>{t('示例打乱', 'Example scramble')} <code>{invertMoveString(slot.algs[0]) || '—'}</code></span>}
            </div>
            <table><tbody>{solutions(slot, match?.raw).map(({pre,body}, i) =>
              <tr key={i} data-active={!!(mask & goals[i]) && slot.lengths[i] === shortest(slot, mask)}>
                <th scope="row">{method(goals[i]) || names[i]}</th><td>{slot.lengths[i]} HTM</td>
                <td><code><span>{pre}</span> {body || t('无需转动', 'No moves')}</code></td>
              </tr>)}</tbody></table>
          </div>
        </div>}
      <p className="lsll-intro">{t('每个目标列出一条最短解。灰色起手 U 调整需执行，组合目标取其中最短的解。', 'One shortest solution per target. Perform the muted opening AUF. For combined targets take the shortest eligible solution.')}</p>
    </div>
  </div>;
}
