'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Bluetooth, Check, Play } from 'lucide-react';
import type { Solve } from '@cuberoot/shared/timer';
import { WEEKLY_ARENA_SLOTS, type WeeklyArenaActiveAttempt, type WeeklyArenaAttempt, type WeeklyArenaMe, type WeeklyArenaResult } from '@cuberoot/shared/weekly-arena';
import { useState, type ReactNode } from 'react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { ArenaCountdown, ArenaLocalCube, ArenaReadout, SmartScramble, type ArenaCube, type Readout } from './CompetitionArenaParts';
import { CompetitionGestureGuide } from './CompetitionGestureGuide';
import { CompetitionDnfButton } from './CompetitionPriority';
import type { CompetitionIntermissionAdvance } from './CompetitionStageReplay';
import { weeklyAttemptTime, weeklySeconds, weeklyTime } from './WeeklyArenaBoard';

export type WeeklyFeedback = { result: WeeklyArenaResult; replay: Solve | null };

export function WeeklyArenaStage({ cube, active, nextAt, nextNumber, readout, project, me, loggedIn, accountHref, showProgress, progressError, historical, inGrace, busy, error, feedback, advance, advancing, onEndInterrupted, onReplay, onShowReplay, confirmRestore, testMode = false }: {
  testMode?: boolean;
  progressError?: ReactNode;
  cube: ArenaCube; active: WeeklyArenaActiveAttempt | null; nextAt: number | null; nextNumber?: number; readout: Readout; project: string; me: WeeklyArenaMe | null;
  loggedIn: boolean; accountHref: string; showProgress: boolean; historical: boolean; inGrace: boolean; busy: boolean; error: string; feedback: WeeklyFeedback | null;
  advance?: CompetitionIntermissionAdvance; advancing: boolean;
  onEndInterrupted(): void; onReplay(id: string, number: number): void; onShowReplay(solve: Solve, number: number): void; confirmRestore: boolean;
}) {
  const t = useT();
  const [recent, setRecent] = useState(false);
  const connected = cube.cube.status.connected;
  const canPlay = !historical || inGrace;
  const entry = me?.entry;
  const slots = recent ? me?.recentAttempts ?? [] : me?.top20Attempts ?? [];
  const highlight = feedback?.result.enteredTop20 ? feedback.result.attempt.attemptId : null;
  const completed = feedback?.result;
  const rankDelta = completed?.rankDelta ?? 0;
  const places = Math.abs(rankDelta);
  const previous = me?.recentAttempts.find(item => item.attemptId === completed?.attempt.attemptId)
    ?? completed?.attempt ?? me?.recentAttempts[0];
  const replay = previous?.invalidated ? null : feedback?.replay;
  const immediateReplay = readout.stage === 'finished' ? cube.recap : null;
  const currentReplay = active ? immediateReplay : replay;
  const replayAttempt = active ?? completed?.attempt;
  const replaySource = canPlay && !advancing && readout.stage === 'finished' && currentReplay && replayAttempt
    ? { key: replayAttempt.attemptId, solve: currentReplay, number: replayAttempt.attemptNumber, nextAt, keepOpenAfterNextScramble: true }
    : null;
  const cutoff = entry?.qualified ? entry.top20CutoffCs : null;
  const improvement = completed?.deltaMeanCs ?? 0;
  const after = completed?.me.entry;
  const timing = readout.stage === 'running' || readout.stage === 'inspecting' || readout.stage === 'confirming';
  const canAbandon = active && cube.phase?.kind === 'running' && cube.moves > 0;

  function slot(attempt: WeeklyArenaAttempt | undefined, index: number) {
    const key = recent && attempt ? `recent-${attempt.attemptId}` : `top-${index}`;
    const best = !recent && index === 0 && !!attempt;
    const threshold = !recent && index === WEEKLY_ARENA_SLOTS - 1;
    const mark = recent ? attempt?.attemptNumber : index + 1;
    const content = <><span>{attempt?.invalidated
      ? <><span className="sr-only">#{mark} </span>{t('已剔除', 'Excluded')}</>
      : `#${mark}`}{best && <span className="weekly-slot-hint"> {t('最快', 'Best')}</span>}
      {threshold && attempt && <span className="weekly-slot-hint"> {t('门槛', 'Cutoff')}</span>}</span>
      <strong>{attempt ? weeklyAttemptTime(attempt, project) : '—'}</strong></>;
    const attrs = {
      className: 'weekly-slot', 'data-best': best || undefined, 'data-cutoff': threshold && !!attempt || undefined,
      'data-hit': attempt?.attemptId === highlight || undefined, 'data-empty': !attempt || undefined,
    };
    return attempt?.hasReplay && !attempt.invalidated
      ? <button key={key} type="button" {...attrs} disabled={timing}
          aria-label={t(`复盘第 ${attempt.attemptNumber} 把`, `Replay solve ${attempt.attemptNumber}`)}
          onClick={() => onReplay(attempt.attemptId, attempt.attemptNumber)}>{content}</button>
      : <div key={key} {...attrs}>{content}</div>;
  }

  return <section className="weekly-stage" data-stage={readout.stage} aria-label={t('智能魔方赛台', 'Smart cube arena')}>
    <div className="weekly-stage-play">
      <div className="weekly-stage-center">
        {!canPlay ? <div className="weekly-gate">
          <h2>{t('历史周次', 'Past week')}</h2>
          <p>{t('可查看所选周的成绩和 3D 复盘。', 'View the selected week\'s results and 3D replays.')}</p>
        </div> : !loggedIn || !connected ? <div className="weekly-gate" data-entry>
          <h2>{testMode ? t('测试智能三阶', 'Test smart 3×3') : t('加入擂台赛', 'Join the Weekly Arena')}</h2>
          {loggedIn ? <button type="button" className="competition-primary" onClick={() => cube.openDevice(true, true)}>
            <Bluetooth aria-hidden size={16} />{t('连接智能魔方', 'Connect smart cube')}
          </button> : <AppLink className="competition-primary" href={accountHref}>{t('登录参赛', 'Sign in to compete')}</AppLink>}
        </div> : <>
          <div className="weekly-stage-scramble">
            {nextAt !== null && nextNumber !== undefined && <ArenaCountdown at={nextAt} number={nextNumber} />}
            {(replaySource || advancing) && nextAt === null && <p className="weekly-stage-notice" role="status">
              {t('等待下一把打乱', 'Waiting for the next scramble')}
            </p>}
            {active && !advancing && <SmartScramble scramble={active.scramble} cube={cube} readout={readout} round={active.attemptNumber} smart />}
          </div>
          <ArenaLocalCube cube={cube} project={project} scramble={active?.scramble ?? ''} replay={replaySource} advance={advance} />
          <ArenaReadout plain value={readout} moves={cube.moves} project={project} />
          <div className="weekly-stage-actions">
            {canAbandon && <CompetitionDnfButton key={active.attemptId} disabled={busy} onConfirm={cube.abandon} />}
          </div>
        </>}
      </div>
      <div className="weekly-stage-footer">
        {canPlay && !timing && previous && <div className="weekly-feedback">
          <span role="status" className="weekly-last-result">
            {t('上一把', 'Last solve')} <strong>{weeklyAttemptTime(previous, project)}</strong>
            {previous.invalidated && <span>{t('已剔除，未计入榜单', 'Excluded from standings')}</span>}
            {previous.reviewRequired && <span>{t('待复核，暂未计入榜单', 'Under review, excluded from standings')}</span>}
          </span>
          {completed?.enteredTop20 && after?.qualified && <span className="weekly-result-gain">
            <Check size={14} aria-hidden />{t('计入我的最快 20 把', 'Counts toward your fastest 20')}
            {completed.replacedCs != null && <span>{t('替换原成绩', 'Replaced')} {weeklyTime(completed.replacedCs, project)}</span>}
            {after.top20MeanCs != null && <span>{t('最快 20 把均值', 'Fastest 20 average')} {weeklyTime(after.top20MeanCs, project, true)}
              {improvement < 0 && <> (−{weeklyTime(-improvement, project)})</>}</span>}
          </span>}
          {completed && !completed.attempt.reviewRequired && !completed.enteredTop20 && completed.attempt.effectiveCs != null && cutoff != null &&
            <span>{t('距门槛', 'From cutoff')} {weeklyTime(completed.attempt.effectiveCs - cutoff, project)}</span>}
          {rankDelta !== 0 && <span>{t(
            `${rankDelta > 0 ? '上升' : '下降'} ${places} 名`,
            `${rankDelta > 0 ? 'Up' : 'Down'} ${places} ${places === 1 ? 'place' : 'places'}`,
          )}</span>}
          {(replay || previous.hasReplay) && <button type="button" className="weekly-inline-link"
            onClick={() => replay ? onShowReplay(replay, previous.attemptNumber) : onReplay(previous.attemptId, previous.attemptNumber)}>
            <Play size={13} aria-hidden />{t('查看上一把复盘', 'Replay last solve')}
          </button>}
        </div>}
        {loggedIn && me && connected && !historical && !active && nextAt === null && !error && <p className="weekly-stage-notice" role="status">{t('正在加载打乱…', 'Loading scramble…')}</p>}
        {connected && confirmRestore && <p className="weekly-stage-notice">
          {t('本把的动作记录已中断。', 'The move recording for this attempt was interrupted.')}
          <button type="button" className="weekly-inline-link" disabled={busy} onClick={onEndInterrupted}>
            {t('结束本把', 'End this attempt')}
          </button>
        </p>}
        {showProgress && progressError}
        {error && <p className="weekly-error" role="alert">{error}</p>}
        {cube.syncError && canPlay && active && <p className="weekly-error" role="status">{t('等待同步成绩…', 'Waiting to sync the solve…')}</p>}
      </div>
      {canPlay && loggedIn && !timing && !advancing && <CompetitionGestureGuide weekly enabled />}
    </div>
    <div className="weekly-dock">
      <div className="weekly-dock-head">
        <fieldset disabled={timing} className="segment-fieldset">
          <LiquidGlassChips
            ariaLabel={t('成绩视图', 'Results view')}
            items={[
              { value: 'top', label: t('最好成绩', 'Best results') },
              { value: 'recent', label: t('最近记录', 'Recent solves') },
            ] as const}
            value={recent ? 'recent' : 'top'}
            onChange={next => setRecent(next === 'recent')}
          />
        </fieldset>
        <div className="weekly-dock-summary">
          {entry?.top20MeanCs != null && (entry.qualified || showProgress) && <span>{entry.qualified ? t('最快 20 把均值', 'Fastest 20 average') : t('预估均值', 'Provisional avg')} <strong>{weeklyTime(entry.top20MeanCs, project, true)}</strong></span>}
          {entry?.bestSingleCs != null && <span>{t('最快', 'Best')} <strong>{weeklyTime(entry.bestSingleCs, project)}</strong></span>}
          {cutoff != null && <span>{t('门槛', 'Cutoff')} <strong>≤ {weeklySeconds(cutoff, project)}</strong></span>}
          {entry?.qualified && <span>{t(`共 ${entry.totalAttempts} 把`, `${entry.totalAttempts} solves`)}</span>}
          {loggedIn && me && showProgress && !entry?.qualified &&
            <span>{t(`已完 ${entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} 把`, `${entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} valid solves`)}</span>}
        </div>
      </div>
      {recent && !slots.length ? <p className="weekly-board-empty">{t('暂无成绩', 'No solves yet')}</p>
        : <div className="weekly-slots">{Array.from({ length: recent ? slots.length : WEEKLY_ARENA_SLOTS }, (_, index) => slot(slots[index], index))}</div>}
    </div>
  </section>;
}
