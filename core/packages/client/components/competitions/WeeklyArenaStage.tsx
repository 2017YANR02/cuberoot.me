'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Bluetooth, Check, Play } from 'lucide-react';
import type { Solve } from '@cuberoot/shared/timer';
import { WEEKLY_ARENA_SLOTS, type WeeklyArenaActiveAttempt, type WeeklyArenaAttempt, type WeeklyArenaMe, type WeeklyArenaResult } from '@cuberoot/shared/weekly-arena';
import { useState } from 'react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { nextQuery } from '@/lib/auth-store';
import { WEEKLY_ARENA_PATH } from '@/lib/competition-links';
import { ArenaLocalCube, ArenaReadout, SmartScramble, type ArenaCube, type Readout } from './CompetitionArenaParts';
import { CompetitionRecap } from './CompetitionReconstruction';
import { weeklyAttemptTime, weeklyTime } from './WeeklyArenaBoard';

export type WeeklyFeedback = { result: WeeklyArenaResult; replay: Solve | null };

export function WeeklyArenaStage({ cube, active, readout, project, me, loggedIn, historical, inGrace, busy, error, feedback, onAbandon, onReplay, onShowReplay, confirmRestore }: {
  cube: ArenaCube; active: WeeklyArenaActiveAttempt | null; readout: Readout; project: string; me: WeeklyArenaMe | null;
  loggedIn: boolean; historical: boolean; inGrace: boolean; busy: boolean; error: string; feedback: WeeklyFeedback | null;
  onAbandon(): void; onReplay(id: string): void; onShowReplay(solve: Solve): void; confirmRestore: boolean;
}) {
  const t = useT();
  const [recent, setRecent] = useState(false);
  const [dismissedRecap, setDismissedRecap] = useState<string | null>(null);
  const connected = cube.cube.status.connected;
  const canPlay = !historical || inGrace;
  const entry = me?.entry;
  const slots = recent ? me?.recentAttempts ?? [] : me?.top20Attempts ?? [];
  const highlight = feedback?.result.enteredTop20 ? feedback.result.attempt.attemptId : null;
  const completed = feedback?.result;
  const replay = feedback?.replay;
  const timerReadout: Readout = completed && readout.stage === 'scrambling'
    ? { stage: 'finished', result: { centiseconds: completed.attempt.centiseconds, penalty: completed.attempt.penalty } }
    : readout;
  const cutoff = entry?.qualified ? entry.top20CutoffCs : null;
  const improvement = completed?.deltaMeanCs ?? 0;
  const after = completed?.me.entry;
  const stowRecap = readout.stage === 'running' || readout.stage === 'inspecting' || readout.stage === 'confirming';
  const canAbandon = active && loggedIn && canPlay && (readout.stage === 'scrambling' || confirmRestore || readout.stage === 'idle');

  function slot(attempt: WeeklyArenaAttempt | undefined, index: number) {
    const key = attempt?.attemptId ?? index;
    const best = !recent && index === 0 && !!attempt;
    const threshold = !recent && index === WEEKLY_ARENA_SLOTS - 1;
    const mark = recent ? attempt?.attemptNumber : index + 1;
    const content = <><span>#{mark}{best && <span className="weekly-slot-hint"> {t('最快', 'Best')}</span>}
      {threshold && attempt && <span className="weekly-slot-hint"> {t('门槛', 'Cutoff')}</span>}</span>
      <strong>{attempt ? weeklyAttemptTime(attempt, project) : '—'}</strong></>;
    const attrs = {
      className: 'weekly-slot', 'data-best': best || undefined, 'data-cutoff': threshold && !!attempt || undefined,
      'data-hit': attempt?.attemptId === highlight || undefined, 'data-empty': !attempt || undefined,
    };
    return attempt?.hasReplay
      ? <button key={key} type="button" {...attrs} disabled={stowRecap}
          aria-label={t(`复盘第 ${attempt.attemptNumber} 把`, `Replay solve ${attempt.attemptNumber}`)} onClick={() => onReplay(attempt.attemptId)}>{content}</button>
      : <div key={key} {...attrs}>{content}</div>;
  }

  return <section className="weekly-stage" data-stage={readout.stage} aria-label={t('智能魔方赛台', 'Smart cube arena')}>
    <div className="weekly-stage-play">
      {canPlay && active && <SmartScramble scramble={active.scramble} cube={cube} readout={readout} round={active.attemptNumber} smart />}
      <div className="weekly-stage-center">
        {!canPlay ? <div className="weekly-gate">
          <h2>{t('历史周次', 'Past week')}</h2>
          <p>{t('可查看本周的成绩明细与 3D 复盘。', 'Explore the standings and 3D replays for this week.')}</p>
        </div> : !connected ? <div className="weekly-gate">
          <Bluetooth aria-hidden size={28} />
          <h2>{t('连接蓝牙智能魔方即可开打', 'Connect a Bluetooth smart cube to play')}</h2>
          <p>{t('对齐打乱后有 15 秒观察时间。首手自动起表，复原后自动停表并生成 3D 复盘。',
            'Match the scramble, then inspect for up to 15 seconds. Your first turn starts the timer. Solving stops it and records a 3D replay.')}</p>
          <ul className="weekly-brands" aria-label={t('支持的品牌', 'Supported brands')}>
            {['GAN v2–v4', t('魔域 AI', 'MoYu AI'), t('奇艺智能', 'QiYi Smart'), 'GoCube', 'Giiker'].map(brand => <li key={brand}>{brand}</li>)}
          </ul>
          <button type="button" className="competition-primary" onClick={() => cube.openDevice(true)}>{t('连接智能魔方', 'Connect smart cube')}</button>
        </div> : <>
          <ArenaLocalCube cube={cube} project={project} scramble={active?.scramble ?? ''} />
          <ArenaReadout plain value={timerReadout} moves={completed && timerReadout.stage === 'finished' ? replay?.moves?.length ?? cube.moves : cube.moves}
            project={project} firstTurnRequired />
          {!loggedIn && <AppLink className="competition-primary" href={`/account${nextQuery(WEEKLY_ARENA_PATH)}`} prefetch={false}>{t('登录参赛', 'Sign in to compete')}</AppLink>}
        </>}
        {loggedIn && !historical && !active && !error && <p className="weekly-stage-notice" role="status">{t('正在加载打乱…', 'Loading scramble…')}</p>}
        {confirmRestore && <p className="weekly-stage-notice">{t('打乱已保留。原设备的实时动作流已中断，可放弃本把后继续。',
          'Your scramble is saved. The original live move stream was interrupted. Abandon this solve to continue.')}</p>}
        {canAbandon && <button type="button" className="weekly-inline-link" onClick={onAbandon} disabled={busy}>
          {t('放弃本把', 'Abandon solve')}</button>}
        {!stowRecap && completed && <div className="weekly-feedback" data-hit={completed.enteredTop20 || undefined} role="status">
          {completed.enteredTop20 && <Check size={16} aria-hidden />}
          <span>{completed.enteredTop20 ? t('刷入 Top-20', 'Made your Top 20')
            : completed.attempt.penalty === 'DNF' ? 'DNF' : t('未进入 Top-20', 'Outside your Top 20')}
          {completed.replacedCs != null && <> · {t('顶掉', 'Replaced')} <strong>{weeklyTime(completed.replacedCs, project)}</strong></>}
          {completed.enteredTop20 && after?.top20MeanCs != null && <> · {t('均值', 'Avg')} <strong>{weeklyTime(after.top20MeanCs, project, true)}</strong>
            {improvement < 0 && <> (−{weeklyTime(-improvement, project)})</>}</>}
          {!completed.enteredTop20 && completed.attempt.effectiveCs != null && cutoff != null && <> · {t('距门槛', 'From cutoff')} {weeklyTime(completed.attempt.effectiveCs - cutoff, project)}</>}
          {completed.rankDelta != null && completed.rankDelta !== 0 && <> · {completed.rankDelta > 0
            ? t(`上升 ${completed.rankDelta} 名`, `Up ${completed.rankDelta} places`)
            : t(`下降 ${-completed.rankDelta} 名`, `Down ${-completed.rankDelta} places`)}</>}
          </span>
          {replay && <button type="button" className="weekly-inline-link" onClick={() => onShowReplay(replay)}><Play size={13} aria-hidden />
            {t('查看本把 3D 复盘', 'View 3D replay')}</button>}
        </div>}
        {error && <p className="weekly-error" role="alert">{error}</p>}
        {cube.syncError && canPlay && active && <p className="weekly-error" role="status">{t('等待同步成绩…', 'Waiting to sync the solve…')}</p>}
      </div>
      {replay && !stowRecap && dismissedRecap !== replay.id && <div className="weekly-recap">
        <CompetitionRecap solve={replay} onDismiss={() => setDismissedRecap(replay.id)} onFull={() => onShowReplay(replay)} />
      </div>}
    </div>
    <div className="weekly-dock">
      <div className="weekly-dock-head">
        <fieldset disabled={stowRecap} className="segment-fieldset">
          <LiquidGlassChips
            ariaLabel={t('成绩视图', 'Results view')}
            items={[
              { value: 'top', label: t('Top-20 计分槽位', 'Top-20 scoring slots') },
              { value: 'recent', label: t('最近记录', 'Recent solves') },
            ] as const}
            value={recent ? 'recent' : 'top'}
            onChange={next => setRecent(next === 'recent')}
          />
        </fieldset>
        <div className="weekly-dock-summary">
          {entry?.top20MeanCs != null && <span>{entry.qualified ? t('Top-20 均值', 'Top-20 avg') : t('预估均值', 'Provisional avg')} <strong>{weeklyTime(entry.top20MeanCs, project, true)}</strong></span>}
          {entry?.bestSingleCs != null && <span>{t('最快', 'Best')} <strong>{weeklyTime(entry.bestSingleCs, project)}</strong></span>}
          {cutoff != null && <span>{t('门槛线', 'Cutoff')} <strong>{weeklyTime(cutoff, project)}</strong></span>}
          {entry?.qualified ? <span>{t(`已拧 ${entry.totalAttempts} 把`, `${entry.totalAttempts} solves`)}</span>
            : <span>{t(`已完 ${entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} 把`, `${entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} valid solves`)}</span>}
        </div>
      </div>
      {recent && !slots.length ? <p className="weekly-board-empty">{t('暂无成绩', 'No solves yet')}</p>
        : <div className="weekly-slots">{Array.from({ length: recent ? slots.length : WEEKLY_ARENA_SLOTS }, (_, index) => slot(slots[index], index))}</div>}
    </div>
  </section>;
}
