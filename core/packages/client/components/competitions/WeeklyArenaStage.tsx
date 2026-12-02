'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { Bluetooth, Check, Play } from 'lucide-react';
import type { Solve } from '@cuberoot/shared/timer';
import { WEEKLY_ARENA_SLOTS, type WeeklyArenaActiveAttempt, type WeeklyArenaAttempt, type WeeklyArenaMe, type WeeklyArenaResult } from '@cuberoot/shared/weekly-arena';
import { useState } from 'react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { ArenaCountdown, ArenaLocalCube, ArenaReadout, SmartScramble, type ArenaCube, type Readout } from './CompetitionArenaParts';
import { CompetitionDnfButton } from './CompetitionPriority';
import { weeklyAttemptTime, weeklySeconds, weeklyTime } from './WeeklyArenaBoard';

export type WeeklyFeedback = { result: WeeklyArenaResult; replay: Solve | null };

export function WeeklyArenaStage({ cube, active, nextAt, nextNumber, readout, project, me, loggedIn, accountHref, showProgress, historical, inGrace, busy, error, feedback, onAbandon, onReplay, onShowReplay, confirmRestore }: {
  cube: ArenaCube; active: WeeklyArenaActiveAttempt | null; nextAt: number | null; nextNumber?: number; readout: Readout; project: string; me: WeeklyArenaMe | null;
  loggedIn: boolean; accountHref: string; showProgress: boolean; historical: boolean; inGrace: boolean; busy: boolean; error: string; feedback: WeeklyFeedback | null;
  onAbandon(): void; onReplay(id: string, number: number): void; onShowReplay(solve: Solve, number: number): void; confirmRestore: boolean;
}) {
  const t = useT();
  const [recent, setRecent] = useState(false);
  const connected = cube.cube.status.connected;
  const canPlay = !historical || inGrace;
  const entry = me?.entry;
  const slots = recent ? me?.recentAttempts ?? [] : me?.top20Attempts ?? [];
  const highlight = feedback?.result.enteredTop20 ? feedback.result.attempt.attemptId : null;
  const completed = feedback?.result;
  const previous = completed?.attempt ?? me?.recentAttempts[0];
  const replay = feedback?.replay;
  const immediateReplay = readout.stage === 'finished' ? cube.recap : null;
  const currentReplay = immediateReplay ?? replay;
  const replayAttempt = immediateReplay ? active : completed?.attempt;
  const replaySource = canPlay && readout.stage === 'finished' && currentReplay && replayAttempt
    ? { key: replayAttempt.attemptId, solve: currentReplay, number: replayAttempt.attemptNumber, nextAt }
    : null;
  const cutoff = entry?.qualified ? entry.top20CutoffCs : null;
  const improvement = completed?.deltaMeanCs ?? 0;
  const after = completed?.me.entry;
  const timing = readout.stage === 'running' || readout.stage === 'inspecting' || readout.stage === 'confirming';
  const canAbandon = active && loggedIn && canPlay && (readout.stage === 'scrambling' || confirmRestore || readout.stage === 'idle');

  function slot(attempt: WeeklyArenaAttempt | undefined, index: number) {
    const key = recent && attempt ? `recent-${attempt.attemptId}` : `top-${index}`;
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
      ? <button key={key} type="button" {...attrs} disabled={timing}
          aria-label={t(`复盘第 ${attempt.attemptNumber} 把`, `Replay solve ${attempt.attemptNumber}`)}
          onClick={() => onReplay(attempt.attemptId, attempt.attemptNumber)}>{content}</button>
      : <div key={key} {...attrs}>{content}</div>;
  }

  return <section className="weekly-stage" data-stage={readout.stage} aria-label={t('智能魔方赛台', 'Smart cube arena')}>
    <div className="weekly-stage-play">
      {connected && replaySource && nextAt === null && <p className="weekly-stage-notice weekly-stage-scramble" role="status">
        {t('等待下一把打乱', 'Waiting for the next scramble')}
      </p>}
      {canPlay && connected && nextAt !== null && nextNumber !== undefined &&
        <div className="weekly-stage-scramble"><ArenaCountdown at={nextAt} number={nextNumber} /></div>}
      {canPlay && connected && active && <div className="weekly-stage-scramble">
        <div className="weekly-scramble-heading">
          <span className="weekly-scramble-label">{readout.stage === 'scrambling' || readout.stage === 'idle'
            ? t('下一把打乱', 'Next scramble') : t('本把打乱', 'Current scramble')}</span>
          {canAbandon && <button type="button" className="weekly-inline-link" onClick={onAbandon} disabled={busy}>
            {t('放弃本把', 'Abandon solve')}
          </button>}
        </div>
        <SmartScramble scramble={active.scramble} cube={cube} readout={readout} round={active.attemptNumber} smart />
      </div>}
      <div className="weekly-stage-center">
        {!canPlay ? <div className="weekly-gate">
          <h2>{t('历史周次', 'Past week')}</h2>
          <p>{t('可查看所选周的成绩和 3D 复盘。', 'View the selected week’s results and 3D replays.')}</p>
        </div> : !loggedIn || !connected ? <div className="weekly-gate">
          <Bluetooth aria-hidden size={28} />
          <h2>{loggedIn ? t('连接蓝牙智能魔方即可开打', 'Connect a Bluetooth smart cube to play')
            : t('使用蓝牙智能魔方参赛', 'Compete with a Bluetooth smart cube')}</h2>
          <p>{t('对齐打乱后有 15 秒观察时间。首手起表，15 秒内未转动判 DNF。复原后自动停表并生成 3D 复盘。',
            'Once the scramble matches, you have 15 seconds to inspect. Your first turn starts the timer. No turn within 15 seconds is a DNF. Solving stops the timer and records a 3D replay.')}</p>
          {loggedIn ? <>
            <ul className="weekly-brands" aria-label={t('支持的品牌', 'Supported brands')}>
              {['GAN v2–v4', t('魔域 AI', 'MoYu AI'), t('奇艺智能', 'QiYi Smart'), 'GoCube', 'Giiker'].map(brand => <li key={brand}>{brand}</li>)}
            </ul>
            <button type="button" className="competition-primary" onClick={() => cube.openDevice(true)}>{t('连接智能魔方', 'Connect smart cube')}</button>
          </> : <AppLink className="competition-primary" href={accountHref}>{t('登录参赛', 'Sign in to compete')}</AppLink>}
        </div> : <>
          <ArenaLocalCube cube={cube} project={project} scramble={active?.scramble ?? ''} replay={replaySource} />
          <ArenaReadout plain value={readout} moves={cube.moves} project={project} firstTurnRequired />
          {canPlay && loggedIn && active && cube.phase?.kind === 'running' &&
            <CompetitionDnfButton key={active.attemptId} disabled={busy} onConfirm={cube.abandon} />}
        </>}
      </div>
      <div className="weekly-stage-footer">
        {canPlay && !timing && previous && <div className="weekly-feedback">
          <span role="status" className="weekly-last-result">
            {t('上一把', 'Last solve')} <strong>{weeklyAttemptTime(previous, project)}</strong>
          </span>
          {completed?.enteredTop20 && after?.qualified && <span className="weekly-result-gain">
            <Check size={14} aria-hidden />{t('计入我的最快 20 把', 'Counts toward your fastest 20')}
            {completed.replacedCs != null && <span>{t('替换原成绩', 'Replaced')} {weeklyTime(completed.replacedCs, project)}</span>}
            {after.top20MeanCs != null && <span>{t('最快 20 把均值', 'Fastest 20 average')} {weeklyTime(after.top20MeanCs, project, true)}
              {improvement < 0 && <> (−{weeklyTime(-improvement, project)})</>}</span>}
          </span>}
          {completed && !completed.enteredTop20 && completed.attempt.effectiveCs != null && cutoff != null &&
            <span>{t('距门槛', 'From cutoff')} {weeklyTime(completed.attempt.effectiveCs - cutoff, project)}</span>}
          {completed?.rankDelta != null && completed.rankDelta !== 0 && <span>{completed.rankDelta > 0
            ? t(`上升 ${completed.rankDelta} 名`, `Up ${completed.rankDelta} places`)
            : t(`下降 ${-completed.rankDelta} 名`, `Down ${-completed.rankDelta} places`)}</span>}
          {(replay || previous.hasReplay) && <button type="button" className="weekly-inline-link"
            onClick={() => replay ? onShowReplay(replay, previous.attemptNumber) : onReplay(previous.attemptId, previous.attemptNumber)}>
            <Play size={13} aria-hidden />{t('查看上一把复盘', 'Replay last solve')}
          </button>}
        </div>}
        {loggedIn && connected && !historical && !active && nextAt === null && !error && <p className="weekly-stage-notice" role="status">{t('正在加载打乱…', 'Loading scramble…')}</p>}
        {connected && confirmRestore && <p className="weekly-stage-notice">{t('打乱已保留。原设备的实时动作流已中断，可放弃本把后继续。',
          'Your scramble is saved. The original live move stream was interrupted. Abandon this solve to continue.')}</p>}
        {error && <p className="weekly-error" role="alert">{error}</p>}
        {cube.syncError && canPlay && active && <p className="weekly-error" role="status">{t('等待同步成绩…', 'Waiting to sync the solve…')}</p>}
      </div>
    </div>
    <div className="weekly-dock">
      <div className="weekly-dock-head">
        <fieldset disabled={timing} className="segment-fieldset">
          <LiquidGlassChips
            ariaLabel={t('成绩视图', 'Results view')}
            items={[
              { value: 'top', label: t('我的最快 20 把', 'My fastest 20 solves') },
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
          {loggedIn && showProgress && !entry?.qualified &&
            <span>{t(`已完 ${entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} 把`, `${entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} valid solves`)}</span>}
        </div>
      </div>
      {recent && !slots.length ? <p className="weekly-board-empty">{t('暂无成绩', 'No solves yet')}</p>
        : <div className="weekly-slots">{Array.from({ length: recent ? slots.length : WEEKLY_ARENA_SLOTS }, (_, index) => slot(slots[index], index))}</div>}
    </div>
  </section>;
}
