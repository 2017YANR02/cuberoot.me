'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { SubsetColorPicker, useSubsetSelection } from './TimerColorSubsetPicker';
import { COMP_STEP_COLORS, COMP_STEP_STAGES, minimumCompSteps, type CompStepsVariant } from './comp-steps';
import { loadScrambleStatistics, type LoadStatisticsScrambles, type ScrambleStatisticsData } from './scramble-statistics-data';
import { stageLabel, stageMenuLabel, variantLabel, VARIANT_ORDER } from '@cuberoot/shared/timer/scramble-variants';
import { toWcaEventId } from '@cuberoot/shared/wca-events';
import { etm } from '@cuberoot/shared/alg-notation';
import './scramble-statistics.css';

const CROSS_VARIANTS = VARIANT_ORDER.filter((variant): variant is CompStepsVariant =>
  ['std', 'half_xcross', 'pseudo', 'pair', 'pseudo_pair', 'eo', 'f2leo', 'pseudo_f2leo'].includes(variant));
const OTHER_GROUPS: { label: string | null; variants: CompStepsVariant[] }[] = [
  { label: 'lbl', variants: ['daisy', 'first_layer'] },
  { label: 'block', variants: ['123', '222', '223', '123x2'] },
];
const FAMILY = new Set(['333', '333oh', '333bf', '333fm', '333ft']);
export const supportsScrambleStatistics = (event: string) => FAMILY.has(toWcaEventId(event));

export interface ScrambleStatisticsProps {
  language: 'zh' | 'en';
  loadOfficial?: LoadStatisticsScrambles;
  renderLink: (href: string, label: string, content: ReactNode) => ReactNode;
  panel?: boolean;
  compId?: string | null;
  event: string;
  scramble: string;
  optimalScramble?: string;
  emptyContent?: ReactNode;
  solutionScramble?: string;
}

export default function ScrambleStatistics(props: ScrambleStatisticsProps) {
  if (!props.compId || !props.scramble.trim() || !supportsScrambleStatistics(props.event)) return props.emptyContent ?? null;
  // Remount on a different scramble so loading never shows a previous solve's numbers.
  return <StatisticsBody key={`${props.compId}:${props.scramble}`} {...props} compId={props.compId} />;
}

function StatisticsBody({ compId, scramble, optimalScramble, solutionScramble = scramble, panel, loadOfficial, language, renderLink, emptyContent }: ScrambleStatisticsProps & { compId: string }) {
  const isZh = language === 'zh';
  const tr = (text: { zh: string; en: string }) => text[language];
  const subset = useSubsetSelection('cn');
  const [data, setData] = useState<ScrambleStatisticsData | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setData(null);
    loadScrambleStatistics(compId, scramble, loadOfficial).then(result => {
      if (!cancelled) setData(result);
    }).catch(() => {
      if (!cancelled) setData({ steps: {}, failed: true });
    });
    return () => { cancelled = true; };
  }, [compId, scramble, loadOfficial, attempt]);

  const optimal = optimalScramble || data?.optimalScramble;
  const wholeSteps = optimal ? etm(optimal) : null;
  const hasStages = data && Object.values(data.steps).some(values => values.some(value => value >= 0));
  const hideWhenEmpty = emptyContent !== undefined;
  if (hideWhenEmpty && !hasStages && wholeSteps === null) return data ? emptyContent : null;
  const valueFor = (variant: CompStepsVariant, index: number) =>
    minimumCompSteps(data?.steps[variant], index, subset.selectedColors);
  const missing = hasStages && (Object.keys(COMP_STEP_STAGES) as CompStepsVariant[])
    .some(variant => variant !== 'half_xcross' && COMP_STEP_STAGES[variant].some((_, index) => valueFor(variant, index) === null));
  const renderValue = (variant: CompStepsVariant | '333', index = 0) => {
    const whole = variant === '333';
    const value = whole ? wholeSteps : valueFor(variant, index);
    if (value === null && variant !== 'half_xcross') return <span className="scramble-statistics-missing" aria-label={tr({ zh: '暂无统计数据', en: 'Statistics unavailable' })}>—</span>;
    const stage = whole ? '333' : COMP_STEP_STAGES[variant][index];
    const params = new URLSearchParams({ hints: 'true', scramble: solutionScramble, stage });
    params.set('compId', compId);
    if (scramble !== solutionScramble) params.set('statisticsScramble', scramble);
    if (whole && optimal) {
      params.set('optimal', optimal);
    } else if (!whole) {
      const color = subset.selectedColors.find(c => data?.steps[variant]?.[6 * index + COMP_STEP_COLORS.indexOf(c)] === value);
      params.set('subset', subset.subsetKey);
      if (color) params.set('bottom', color);
    }
    const display = value ?? tr({ zh: '求解', en: 'Solve' });
    return renderLink(`/timer?${params}`, `${variantLabel(variant, isZh)} ${stageMenuLabel(stage, isZh)} ${display}`, <b>{display}</b>);
  };

  const header = (
      <div className="scramble-statistics-header">
        <span>{tr({ zh: '最少步', en: 'Fewest Moves' })}</span>
        {(wholeSteps !== null || hasStages) && <span className="scramble-statistics-whole scramble-statistics-summary-metric"><span>{variantLabel('333', isZh)}</span>{renderValue('333')}</span>}
        {hasStages && (['eoline', 'dr'] as const).flatMap(variant => COMP_STEP_STAGES[variant].map((stage, index) =>
          <span className="scramble-statistics-summary-metric" key={`${variant}:${stage}`}>
            <span>{stageLabel(stage, isZh)}</span>{renderValue(variant, index)}
          </span>,
        ))}
      </div>
  );

  return (
    <section className={panel ? 'scramble-statistics scramble-statistics-panel' : 'scramble-statistics'} aria-label={tr({ zh: '打乱统计', en: 'Scramble statistics' })} aria-busy={!data}>
      {!hasStages && header}
      {!hideWhenEmpty && !data && <p className="scramble-statistics-status" role="status">{tr({ zh: '统计加载中…', en: 'Loading statistics…' })}</p>}
      {hasStages && <>
        <table className="scramble-statistics-matrix">
          <thead><tr>
            <th scope="col" aria-label={tr({ zh: '类型', en: 'Type' })}>
              <SubsetColorPicker sel={subset} language={language} />
            </th>
            {COMP_STEP_STAGES.std.map((stage, index) => <th scope="col" key={stage} aria-label={stageLabel(stage, isZh)}>
              {index === 0 ? stageLabel(stage, isZh) : 'X'.repeat(index)}
            </th>)}
          </tr></thead>
          <tbody>{CROSS_VARIANTS.map(variant => <tr key={variant}>
            <th scope="row">{variantLabel(variant, isZh)}</th>
            {COMP_STEP_STAGES.std.map((_, index) => <td key={index}>
              {index < COMP_STEP_STAGES[variant].length
                ? renderValue(variant, index)
                : <span aria-label={tr({ zh: '不适用', en: 'Not applicable' })}>—</span>}
            </td>)}
          </tr>)}</tbody>
        </table>
        {header}
        <dl className="scramble-statistics-other">
          {OTHER_GROUPS.map(group => <div className={`scramble-statistics-group${group.label ? '' : ' is-ungrouped'}`} key={group.label ?? 'other'}>
            <dt className={group.label ? undefined : 'sr-only'}>{group.label
              ? variantLabel(group.label, isZh)
              : tr({ zh: '其他类型', en: 'Other types' })}</dt>
            <dd><dl className="scramble-statistics-metrics">
              {group.variants.flatMap(variant => COMP_STEP_STAGES[variant].map((stage, index) => <div key={`${variant}:${stage}`}>
                <dt>{stageLabel(stage, isZh)}</dt><dd>{renderValue(variant, index)}</dd>
              </div>))}
            </dl></dd>
          </div>)}
        </dl>
      </>}
      {!hideWhenEmpty && data && !data.failed && !hasStages && <p className="scramble-statistics-status">
        {data.pending
          ? tr({ zh: '等站长跑完这场比赛的打乱统计，这里就会显示结果。', en: 'Results will appear here once the site admin runs the scramble statistics for this competition.' })
          : tr({ zh: '此打乱暂无阶段统计', en: 'Stage statistics are not yet available for this scramble' })}
      </p>}
      {missing && !data?.failed && <p className="scramble-statistics-status">{tr({ zh: '— 暂无统计数据', en: '— Statistics unavailable' })}</p>}
      {data?.failed && (!hideWhenEmpty || hasStages) && <p className="scramble-statistics-status" role="status">
        {tr({ zh: '部分统计加载失败', en: 'Some statistics could not be loaded' })}
        {' '}<button type="button" className="scramble-statistics-retry" onClick={() => setAttempt(value => value + 1)}>{tr({ zh: '重试', en: 'Retry' })}</button>
      </p>}
    </section>
  );
}
