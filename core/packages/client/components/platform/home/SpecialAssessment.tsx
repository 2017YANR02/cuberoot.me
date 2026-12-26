'use client';

import { useState, type FormEvent } from 'react';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { formatMs } from '@cuberoot/shared/timer/stats';
import { SlidersHorizontal } from '@app-foundation/icons/lucide';
import SettingsDialog from '@/components/SettingsDialog';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { formatWcaResult } from '@/lib/wca-format-result';
import { parseSpecialEntry, type SpecialEvent, type SpecialResult } from '@/lib/platform-special-assessment';
import './special-assessment.css';

type Props = {
  eventId: SpecialEvent;
  result?: SpecialResult;
  loading?: boolean;
  onChange(result: SpecialResult | undefined): boolean;
};

export function SpecialAssessmentButton(props: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const title = props.eventId === '333fm' ? t('最少步成绩', 'Fewest Moves result') : t('多盲成绩', 'Multi-Blind result');
  return <div className="study-stage">
    <button type="button" className="study-stage-edit" aria-haspopup="dialog" disabled={props.loading} onClick={() => setOpen(true)}>
      <SlidersHorizontal size={16} aria-hidden />{title}
    </button>
    {open && <SettingsDialog label={title} heading panelClassName="study-level-dialog" onClose={() => setOpen(false)}>
      <SpecialAssessment {...props} />
    </SettingsDialog>}
  </div>;
}

export function SpecialAssessment({ eventId, result, onChange, loading }: Props) {
  const t = useT();
  const [mode, setMode] = useState<'view' | 'edit' | 'clear'>('view');
  const [error, setError] = useState('');
  const fmc = eventId === '333fm';
  const previous = result?.eventId === eventId ? result : undefined;
  const multi = previous?.eventId === '333mbf' ? previous : undefined;
  const changeMode = (next: typeof mode) => { setMode(next); setError(''); };
  const apply = (next: SpecialResult | undefined) => {
    if (onChange(next)) changeMode('view');
    else setError(t('本机记录未更新，请重试。', 'Could not update the result on this device. Please try again.'));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entry = parseSpecialEntry(eventId, new FormData(event.currentTarget));
    if (entry.ok) return apply(entry.result);
    const messages = {
      moves: t('请输入 1 到 80 之间的整数步数。', 'Enter a whole number from 1 to 80.'),
      attempted: t('尝试个数至少为 2。', 'Enter 2 or more for the number of cubes attempted.'),
      solved: t('请输入实际成功个数。', 'Enter the number of cubes solved.'),
      'solved-exceeds-attempted': t('成功个数不能超过尝试个数。', 'Solved cannot exceed attempted.'),
      time: t('请填写分和秒，用时须大于零，秒数为 0 到 59。', 'Enter a positive duration in minutes and seconds, with seconds from 0 to 59.'),
      limit: t('每个魔方限时 10 分钟，总时限最多 60 分钟。', 'Allow 10 minutes per attempted cube, up to 60 minutes in total.'),
      dnf: t('本次为 DNF，请录入一次有效成绩。', 'This attempt is a DNF. Enter a valid result.'),
    };
    setError(messages[entry.error]);
  };
  const field = (name: string, label: string, initial?: number) => <label>
    {label}
    <input name={name} inputMode="numeric" autoComplete="off" className="platform-field-control"
      defaultValue={initial} required />
  </label>;
  const cancel = <button type="button" className="platform-home-secondary" onClick={() => changeMode('view')}>
    {t('取消', 'Cancel')}
  </button>;
  return <section className="study-stage study-special" aria-busy={loading}>
    {loading ? <SkeletonBlock />
      : previous && mode !== 'edit' ? <div className="study-stage-details">
        <div className="study-stage-score">
          <strong>{previous.eventId === '333fm'
            ? <>{formatWcaResult(previous.moves, '333fm', 'single')}<span>{t('步', 'moves')}</span></>
            : <>{previous.points}<span>{t('净分', 'net points')}</span></>}
          </strong>
          <small className="platform-inline-facts">
            {multi && <span>{multi.solved}/{multi.attempted} {formatMs(multi.seconds * 1000, 0)}</span>}
            <time dateTime={previous.measuredAt}>{toLocalIsoDate(new Date(previous.measuredAt))}</time>
          </small>
        </div>
        <div>
          <p>{mode === 'clear' ? t('清除本机保存的这次成绩？', 'Clear this result from this device?')
            : t('最近录入的单次成绩，仅保存在本机。', 'Last single result entered. Saved on this device only.')}</p>
          <div className="study-intro-actions">
            {mode === 'clear' ? <>
              <button type="button" className="platform-button" onClick={() => apply(undefined)}>{t('确认清除', 'Confirm removal')}</button>
              {cancel}
            </> : <>
              <button type="button" className="platform-button" onClick={() => changeMode('edit')}>{t('更新成绩', 'Update result')}</button>
              <button type="button" className="platform-home-secondary" onClick={() => changeMode('clear')}>{t('清除成绩', 'Clear result')}</button>
            </>}
          </div>
        </div>
      </div> : <div className="study-intro">
        <p>{fmc ? t('录入最近一次有效解法的步数，用于推荐课程。仅保存在本机。',
          'Enter the move count of a recent valid solution for course recommendations. Saved on this device only.')
          : t('录入最近一次有效成绩，按成功个数减去失败个数计算净分。仅保存在本机。',
            'Enter a recent valid attempt. Net points equal solved minus missed. Saved on this device only.')}</p>
        <form className="study-special-entry" onSubmit={submit} onInput={() => setError('')}>
          <div className="study-special-fields">
            {fmc ? field('moves', t('步数', 'Moves'), previous?.eventId === '333fm' ? previous.moves : undefined) : <>
              {field('solved', t('成功个数', 'Solved'), multi?.solved)}
              {field('attempted', t('尝试个数', 'Attempted'), multi?.attempted)}
              <fieldset>
                <legend>{t('罚时前用时', 'Time before penalties')}</legend>
                <div>
                  {field('minutes', t('分', 'Min'), multi && Math.floor(multi.seconds / 60))}
                  {field('seconds', t('秒', 'Sec'), multi && multi.seconds % 60)}
                </div>
              </fieldset>
            </>}
          </div>
          <div className="study-intro-actions">
            <button type="submit" className="platform-button platform-button-primary">{t('保存成绩', 'Save result')}</button>
            {previous && cancel}
          </div>
        </form>
      </div>}
    {error && <p className="study-stage-error" role="alert">{error}</p>}
  </section>;
}
