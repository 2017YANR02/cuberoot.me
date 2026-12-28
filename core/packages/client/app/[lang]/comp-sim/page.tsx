'use client';

import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { CUBING_TERMS } from '@cuberoot/shared/site-directory';
import MoreToggle from '@/components/MoreToggle';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, CircleAlert, History, Target } from '@app-foundation/icons/lucide';
import {
  fromWcaSpelling,
  parseTimerEntry,
  formatMs,
  roundResult,
  type RoundConfig,
  type Solve,
} from '@cuberoot/shared/timer';
import BackHome from '@/components/BackHome';
import BoolToggle from '@/components/BoolToggle';
import { ClearButton } from '@/components/ClearButton';
import { CompPicker } from '@/components/CompPicker';
import { CompCell } from '@/components/CompCell/CompCell';
import { Flag } from '@/components/Flag';
import PersonLink from '@/components/PersonLink';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import HeaderToggles from '@/components/HeaderToggles';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useT } from '@/hooks/useT';
import { RoundReview, displayMs, targetLabel } from './RoundReview';
import dynamic from 'next/dynamic';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { AttemptNotes } from './AttemptNotes';
import { TimerPenaltyActions } from '@cuberoot/timer-ui';
import '@cuberoot/timer-ui/timer-penalty-actions.css';
import { generateRound, PracticePreparationError } from './generateRound';

import { HistoricalComparison } from './HistoricalComparison';
import { useAuthUser, authActions } from '@/lib/auth-store';
import { loadFlagData } from '@/lib/country-flags';
import type { Comp } from '@/lib/comp-search';
import { roundTypeName } from '@/lib/comp-schedule';
import { fetchCompWcif } from '@/lib/comp-wcif';
import { fetchWcaResults, fetchWcaScrambles } from '@/lib/wca-results-api';
import { fetchWcaPerson } from '@/lib/wca-person-api';
import { eventDisplayName, toWcaEventId } from '@/lib/wca-events';
import { formatWcaResult } from '@/lib/wca-format-result';
import { persistItem } from '@/lib/safe-storage';
import {
  expectedAttemptCount,
  hasCrossRoundCumulativeLimit,
  isPracticeRecord,
  isPracticeSession,
  makeCompSimSolve,
  matchPublishedCompSimRounds,
  PRACTICE_ISSUES,
  PRACTICE_VERSION,
  practiceRecord,
  roundConfigFromWcif,
  selectPlayableScrambleGroup,
  SUPPORTED_COMP_SIM_EVENTS,
  type PracticeIssue,
  type PracticeRecord,
  type PracticeRound,
  type PracticeSession,
} from '@/lib/comp-sim';
import { tr, useLang } from '@/i18n/tr';
import './comp-sim.css';

const PracticeClock = dynamic(() => import('./PracticeClock'), {
  ssr: false,
  loading: () => <ClientLoadStatus />,
});

type Source = 'generated' | 'planned' | 'historical';
const HISTORY_KEY = 'cuberoot-competition-practice-history-v2';
const ACTIVE_PREFIX = 'cuberoot-competition-practice-active-v2:';
const LOCAL_CONFIG: RoundConfig = {
  on: true,
  format: 'ao5',
  cutoffMs: null,
  cutoffAttempts: 0,
  limitMs: null,
  cumulative: false,
};

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function readHistory(): PracticeRecord[] {
  const value = readJson(HISTORY_KEY);
  return Array.isArray(value) ? value.filter(isPracticeRecord) : [];
}
export default function CompSimPage() {
  const isZh = useLang() === 'zh';
  const user = useAuthUser();
  const t = useT();
  const loginWithWca = authActions.loginWithWca;
  const owner = user?.wcaId || 'guest';
  const [source, setSource] = useState<Source>('generated');
  const [competitionInput, setCompetitionInput] = useState('');
  const [competition, setCompetition] = useState<Comp | null>(null);
  const [eventId, setEventId] = useState('333');
  const [target, setTarget] = useState('');
  const [voice, setVoice] = useState(false);
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [resume, setResume] = useState<PracticeSession | null>(null);
  const [history, setHistory] = useState<PracticeRecord[]>([]);
  const [legacy, setLegacy] = useState<
    { key: string; competition: string; event: string; round: string; result: string }[]
  >([]);
  const [review, setReview] = useState<PracticeRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [storageWarning, setStorageWarning] = useState(false);

  const requestId = useRef(0);
  const historyRef = useRef<PracticeRecord[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const submitLock = useRef(false);
  const entryRef = useRef<HTMLInputElement>(null);
  const liveHeadingRef = useRef<HTMLHeadingElement>(null);
  const reviewRef = useRef<HTMLElement>(null);
  const round = session?.rounds[session.roundIndex];
  const result = useMemo(
    () => (session && round ? roundResult(session.solves, round.config) : null),
    [session?.solves, round],
  );
  const completed = session?.stage === 'results' ? practiceRecord(session) : null;
  const currentScramble = round?.group.scrambles[session?.solves.length ?? 0]?.scramble ?? '';
  const availableEvents =
    source !== 'generated'
      ? (competition?.events ?? []).map(toWcaEventId).filter((id) => SUPPORTED_COMP_SIM_EVENTS.has(id))
      : [...SUPPORTED_COMP_SIM_EVENTS];

  const format = eventId === '666' || eventId === '777' ? 'mo3' : 'ao5';
  const [cutoff, setCutoff] = useState('');
  const [limit, setLimit] = useState('');
  const [rules, setRules] = useState<PracticeRound['detail'][]>([]);
  const [ruleIndex, setRuleIndex] = useState(0);
  const [loadingRules, setLoadingRules] = useState(false);
  const rule = rules[ruleIndex];
  useEffect(() => {
    setRules([]);
    setRuleIndex(0);
    setLoadingRules(false);
    if (source !== 'planned' || !competition || !eventId) return;
    let cancelled = false;
    setLoadingRules(true);
    fetchCompWcif(competition.id)
      .then((data) => {
        if (!cancelled) setRules(data.roundDetails[eventId] ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingRules(false);
      });
    return () => {
      cancelled = true;
    };
  }, [competition, eventId, source]);
  const recent = history
    .filter((item) => item.eventId === eventId && item.config.format === format)
    .slice(0, 10);
  const recentTimes = recent.map((item) => roundResult(item.solves, item.config).official);
  const goal = parseTimerEntry(target);
  const hits =
    goal && goal.penalty === 'ok' && goal.ms > 0
      ? recentTimes.filter((ms) => ms !== null && ms <= goal.ms).length
      : null;
  const best = Math.min(...recentTimes.filter((ms): ms is number => ms !== null && Number.isFinite(ms)));
  useEffect(() => {
    void loadFlagData();
    const old = readJson('cuberoot-comp-sim-results-v1');
    if (Array.isArray(old))
      setLegacy(
        old.filter(
          (row) =>
            row &&
            ['key', 'competition', 'event', 'round', 'result'].every((key) => typeof row[key] === 'string'),
        ),
      );
    return () => {
      requestId.current += 1;
    };
  }, []);
  useEffect(() => {
    requestId.current += 1;
    setBusy(false);
    setReview(null);
    historyRef.current = readHistory();
    setHistory(historyRef.current.filter((record) => record.owner === owner));
    const saved = readJson(ACTIVE_PREFIX + owner);
    setResume(isPracticeSession(saved) && saved.owner === owner ? saved : null);
  }, [owner]);
  useEffect(() => {
    if (!session) return;
    if (session.owner !== owner) {
      setSession(null);
      return;
    }
    let saved = persistItem(ACTIVE_PREFIX + session.owner, JSON.stringify(session));
    if (session.stage === 'results') {
      const record = practiceRecord(session);
      const merged = new Map([...readHistory(), ...historyRef.current].map((item) => [item.id, item]));
      merged.set(record.id, record);
      const records = [...merged.values()].sort((a, b) => b.at - a.at);
      historyRef.current = records;
      saved = persistItem(HISTORY_KEY, JSON.stringify(records)) && saved;
      setHistory(records.filter((item) => item.owner === owner));
    }
    setStorageWarning(!saved);
  }, [session, owner]);
  useEffect(() => {
    submitLock.current = false;
    if (session?.stage === 'entry' && !session.measured) entryRef.current?.focus();
    else if (session) liveHeadingRef.current?.focus();
  }, [session?.stage, session?.solves.length]);
  useEffect(() => {
    if (review) reviewRef.current?.focus();
  }, [review]);

  const updateSession = (patch: Partial<PracticeSession>) =>
    setSession((previous) => (previous ? { ...previous, ...patch } : previous));
  const changeSource = (value: Source) => {
    setSource(value);
    setTarget('');
    setCompetition(null);
    setCompetitionInput('');
    setEventId(value === 'generated' ? '333' : '');
    setError('');
  };
  const start = async () => {
    if (busy || !eventId || (source !== 'generated' && !competition)) return;
    const parsedTarget = target.trim() ? parseTimerEntry(target) : null;
    if (target.trim() && (!parsedTarget || parsedTarget.penalty !== 'ok' || parsedTarget.ms <= 0)) {
      setError(tr({ zh: '目标请输入有效时间，例如 20.00。', en: 'Enter a target time such as 20.00.' }));
      return;
    }

    const readTime = (value: string) => {
      if (!value.trim()) return null;
      const time = parseTimerEntry(value);
      return time?.penalty === 'ok' && time.ms >= 10 ? time.ms : NaN;
    };
    const cutoffMs = readTime(cutoff);
    const limitMs = readTime(limit);
    if (
      source === 'generated' &&
      (Number.isNaN(cutoffMs) || Number.isNaN(limitMs) || (cutoffMs && limitMs && cutoffMs > limitMs))
    ) {
      setError(
        t(
          '请输入有效时间，及格线不能大于时限。',
          'Enter valid times with a cutoff no higher than the limit.',
        ),
      );
      return;
    }
    if (
      resume &&
      resume.stage !== 'results' &&
      !window.confirm(
        t('开始新训练会替换尚未完成的一轮，继续吗？', 'Replace the unfinished round with a new one?'),
      )
    )
      return;
    const token = ++requestId.current;
    setBusy(true);
    setError('');
    setReview(null);
    try {
      const loaded: PracticeRound[] = [];
      let records: PracticeSession['personalRecords'] = { single: null, average: null };

      if (source !== 'historical') {
        const config =
          source === 'planned'
            ? rule && !hasCrossRoundCumulativeLimit(rule) && roundConfigFromWcif(rule)
            : ({
                ...LOCAL_CONFIG,
                format,
                cutoffMs,
                limitMs,
                cutoffAttempts: cutoffMs ? (format === 'ao5' ? 2 : 1) : 0,
              } satisfies RoundConfig);
        if (!config)
          throw new PracticePreparationError(t('暂不支持该赛制或跨轮累计时限。', 'Unsupported format or shared time limit.'));
        const generated = await generateRound(eventId, config, () => token !== requestId.current);
        if (!generated || token !== requestId.current) return;
        if (source === 'planned') {
          generated.detail = rule;
          generated.roundTypeId = rules.length === ruleIndex + 1 ? 'f' : String(ruleIndex + 1);
        }
        loaded.push(generated);
      } else if (competition) {
        const [data, scrambles, wcif] = await Promise.all([
          fetchWcaResults(competition.id, eventId),
          fetchWcaScrambles(competition.id),
          fetchCompWcif(competition.id),
        ]);
        if (!data?.rounds.length || !scrambles?.length)
          throw new PracticePreparationError(
            tr({
              zh: '该项目尚无完整的已发布成绩和打乱，请选择另一场比赛。',
              en: 'Published results and scrambles are missing. Choose another competition.',
            }),
          );
        const matched = matchPublishedCompSimRounds(wcif.roundDetails[eventId] ?? [], data.rounds);
        if (!matched)
          throw new PracticePreparationError(
            tr({
              zh: '比赛规则与成绩轮次无法对应。',
              en: 'Round rules could not be matched to published results.',
            }),
          );
        for (const { detail, officialRound } of matched) {
          const config = roundConfigFromWcif(detail);
          const attempts = expectedAttemptCount(detail.format);
          if (!config || !attempts || hasCrossRoundCumulativeLimit(detail))
            throw new PracticePreparationError(
              tr({
                zh: '这场比赛包含暂不支持的赛制或跨轮累计时限。',
                en: 'This competition includes an unsupported format or a cumulative limit shared across rounds.',
              }),
            );
          const group = selectPlayableScrambleGroup(scrambles, eventId, officialRound.roundTypeId, attempts);
          if (!group)
            throw new PracticePreparationError(
              tr({
                zh: '部分轮次缺少完整打乱，请选择另一场比赛。',
                en: 'A round is missing a complete scramble set. Choose another competition.',
              }),
            );
          loaded.push({
            detail,
            config,
            roundTypeId: officialRound.roundTypeId,
            officialRows: officialRound.results,
            group,
          });
        }
      }
      if (token !== requestId.current) return;
      if (user?.wcaId) {
        const person = await fetchWcaPerson(user.wcaId).catch(() => null);
        const personal = person?.personal_records[eventId];
        records = { single: personal?.single?.best ?? null, average: personal?.average?.best ?? null };
      }
      if (token !== requestId.current) return;
      if (!loaded.length) throw new PracticePreparationError(tr({ zh: '没有可用轮次。', en: 'No rounds are available.' }));
      setSession({
        version: PRACTICE_VERSION,
        id: crypto.randomUUID(),
        owner,
        eventId,
        competition:
          source !== 'generated' && competition
            ? { id: competition.id, name: competition.name, country: competition.country }
            : null,
        rounds: loaded,
        roundIndex: 0,
        solves: [],
        issues: [],
        targetMs: parsedTarget?.ms ?? null,
        voice,
        stage: 'ready',
        inspectionAt: null,
        entry: '',
        plusTwo: false,
        note: '',
        issue: 'none',
        personalRecords: records,
      });
      setResume(null);
    } catch (caught) {
      if (token === requestId.current)
        setError(
          caught instanceof PracticePreparationError
            ? caught.message
            : tr({ zh: '训练准备失败，请重试。', en: 'Could not prepare this practice. Try again.' }),
        );
    } finally {
      if (token === requestId.current) setBusy(false);
    }
  };
  const submit = (dnf = false) => {
    if (!session || !round || session.stage !== 'entry' || submitLock.current) return;
    const input = parseTimerEntry(session.entry);
    const parsed =
      dnf || session.measured?.autoPenalty === 'DNF'
        ? { ms: input?.ms ?? 0, penalty: 'DNF' as const }
        : input;
    if (!parsed || parsed.penalty === 'DNS' || (parsed.penalty !== 'DNF' && parsed.ms <= 0)) {
      setError(
        tr({
          zh: '请输入有效成绩，例如 12.34、1:23.45 或 DNF。',
          en: 'Enter a valid result such as 12.34, 1:23.45, or DNF.',
        }),
      );
      return;
    }
    submitLock.current = true;
    const solve = makeCompSimSolve(
      fromWcaSpelling(session.eventId),
      currentScramble,
      parsed.ms,
      parsed.penalty === 'DNF'
        ? 'DNF'
        : session.measured?.autoPenalty === '+2' || session.plusTwo || parsed.penalty === '+2'
          ? '+2'
          : 'ok',
    );
    if (session.measured) solve.inspectionMs = session.measured.inspectionMs;
    solve.comment = session.note.trim();
    recordAttempt(solve);
  };
  const recordAttempt = (solve: Solve) => {
    if (!round || !session) return;
    const solves = [...session.solves, solve];
    updateSession({
      solves,
      issues: [...session.issues, session.issue],
      measured: undefined,
      entry: '',
      plusTwo: false,
      note: '',
      issue: 'none',
      inspectionAt: null,
      stage: roundResult(solves, round.config).complete ? 'results' : 'ready',
    });
    setError('');
  };
  const editAttempt = (index: number, patch: Partial<Solve>, issue?: PracticeIssue) => {
    if (!session || !round) return;
    const solves = session.solves.map((solve, i) => (i === index ? { ...solve, ...patch } : solve));
    const issues = session.issues.map((value, i) => (i === index && issue ? issue : value));
    const complete = roundResult(solves, round.config).complete;
    if (!complete && session.stage === 'results') {
      const id = practiceRecord(session).id;
      historyRef.current = historyRef.current.filter((row) => row.id !== id);
      setHistory(historyRef.current.filter((row) => row.owner === owner));
      persistItem(HISTORY_KEY, JSON.stringify(historyRef.current));
    }
    updateSession({ solves, issues, stage: complete ? 'results' : 'ready' });
  };
  const leave = () => {
    if (session?.stage === 'results') {
      try {
        localStorage.removeItem(ACTIVE_PREFIX + session.owner);
      } catch {
        setStorageWarning(true);
      }
      setResume(null);
    } else setResume(session);
    setSession(null);
    setError('');
  };
  const exportHistory = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cuberoot-practice.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const sourceName = (record: { competition: PracticeSession['competition'] }) =>
    record.competition ? (
      <CompCell
        compId={record.competition.id}
        compName={record.competition.name}
        isZh={isZh}
        country={record.competition.country}
        date={null}
      />
    ) : (
      tr({ zh: '自主练习', en: 'Personal practice' })
    );
  const messages = (
    <>
      {error && (
        <p className="practice-alert" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          {error}
        </p>
      )}
      {storageWarning && (
        <p className="practice-alert" role="alert">
          {tr({
            zh: '本机存储不可用，记录仅保留在当前页面。请在离开前导出训练历史。',
            en: 'Local storage is unavailable. Records remain in this page only. Export your history before leaving.',
          })}
        </p>
      )}
    </>
  );

  if (session && round && result && session.stage === 'ready') {
    return (
      <PracticeClock
        key={session.id + ':' + session.roundIndex}
        session={session}
        result={result}
        onRecord={recordAttempt}
        onEdit={editAttempt}
        onLeave={leave}
        messages={messages}
      />
    );
  }
  const last = session?.solves.at(-1);
  if (session && round && result)
    return (
      <main className="practice-page">
        <header className="practice-topbar">
          <div>
            <h1 ref={liveHeadingRef} tabIndex={-1}>
              {session.stage === 'results'
                ? tr({ zh: '本轮复盘', en: 'Round review' })
                : eventDisplayName(session.eventId, isZh)}
            </h1>
            <p>
              {session.competition ? sourceName(session) : t('随机打乱', 'Fresh scrambles')}{' '}
              {session.competition
                ? roundTypeName(round.roundTypeId, isZh)
                : session.stage === 'results'
                  ? eventDisplayName(session.eventId, isZh)
                  : null}
            </p>
          </div>
        </header>
        {messages}
        {completed ? (
          <section className="practice-card">
            <RoundReview record={completed} onAttempt={setEditing} />
            {editing !== null && (
              <AttemptNotes
                session={session}
                index={editing}
                onEdit={editAttempt}
                onClose={() => setEditing(null)}
              />
            )}
            {last && last.penalty !== 'DNS' && last.timeMs > 0 && (
              <div className="practice-actions">
                <span>{t('最后一把', 'Final attempt')}</span>
                <TimerPenaltyActions
                  language={isZh ? 'zh' : 'en'}
                  value={last.penalty === 'DNF' ? 'dnf' : last.penalty}
                  onChange={(v) =>
                    editAttempt(session.solves.length - 1, { penalty: v === 'dnf' ? 'DNF' : v })
                  }
                />
              </div>
            )}
            {(session.personalRecords.average !== null || session.personalRecords.single !== null) && (
              <p className="practice-personal-records">
                {tr({ zh: 'WCA 个人纪录参考', en: 'WCA personal record reference' })}:{' '}
                {tr({ zh: '单次', en: 'Single' })}{' '}
                {formatWcaResult(session.personalRecords.single ?? 0, session.eventId, 'single', {
                  zero: 'empty',
                }) || '—'}{' '}
                {tr({ zh: '平均', en: 'Average' })}{' '}
                {formatWcaResult(session.personalRecords.average ?? 0, session.eventId, 'average', {
                  zero: 'empty',
                }) || '—'}
              </p>
            )}
            {round.officialRows.length > 0 && (
              <HistoricalComparison key={completed.id} session={session} result={result} />
            )}
            {!session.competition && (
              <button
                className="practice-primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    const next = await generateRound(session.eventId, round.config, () => false);
                    if (next)
                      setSession({
                        ...session,
                        id: crypto.randomUUID(),
                        rounds: [next],
                        solves: [],
                        issues: [],
                        stage: 'ready',
                      });
                  } catch {
                    setError(t('生成失败，请重试。', 'Could not prepare the next round.'));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? t('正在准备…', 'Preparing…') : t('再练一轮', 'New round')} <ArrowRight size={18} />
              </button>
            )}
            <div className="practice-actions">
              {session.roundIndex + 1 < session.rounds.length && (
                <button
                  type="button"
                  className="practice-primary"
                  onClick={() =>
                    updateSession({
                      roundIndex: session.roundIndex + 1,
                      solves: [],
                      issues: [],
                      stage: 'ready',
                      entry: '',
                      plusTwo: false,
                      note: '',
                      issue: 'none',
                      inspectionAt: null,
                    })
                  }
                >
                  {tr({ zh: '练习下一轮', en: 'Practice next round' })}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
              <button type="button" className="practice-secondary" disabled={busy} onClick={leave}>
                {tr({ zh: '完成训练', en: 'Finish practice' })}
              </button>
              <button type="button" className="practice-secondary" onClick={exportHistory}>
                {tr({ zh: '导出训练历史', en: 'Export practice history' })}
              </button>
            </div>
          </section>
        ) : (
          /* Recover an unconfirmed result stored by the previous practice screen. */
          <div className="practice-entry">
            <h2>{session.measured ? t('确认成绩', 'Confirm result') : t('手动录入', 'Enter result')}</h2>
            {session.measured && (
              <p>
                {t(CUBING_TERMS.inspection.zh, CUBING_TERMS.inspection.en)} {formatMs(session.measured.inspectionMs, 2)}s
                {session.measured.autoPenalty !== 'ok' && ' / ' + session.measured.autoPenalty}
              </p>
            )}
            <label htmlFor="practice-result">{tr({ zh: '本把成绩', en: 'Attempt result' })}</label>
            <div className="practice-input-wrap">
              <input
                className="practice-input"
                id="practice-result"
                ref={entryRef}
                inputMode="decimal"
                autoComplete="off"
                maxLength={16}
                value={session.entry}
                placeholder="12.34"
                onChange={(event) => updateSession({ entry: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    submit();
                  }
                }}
              />
              {session.entry && <ClearButton onClick={() => updateSession({ entry: '' })} />}
            </div>
            <BoolToggle
              disabled={!!session.measured && session.measured.autoPenalty !== 'ok'}
              value={session.plusTwo}
              onChange={(plusTwo) => updateSession({ plusTwo })}
              label={tr({ zh: '加罚 2 秒', en: 'Add a 2-second penalty' })}
            />
            <label htmlFor="practice-issue">
              {tr({ zh: '本把失误（可选）', en: 'Issue (optional)' })}
            </label>
            <select
              className="practice-select"
              id="practice-issue"
              value={session.issue}
              onChange={(event) => updateSession({ issue: event.target.value as PracticeIssue })}
            >
              {Object.entries(PRACTICE_ISSUES).map(([value, label]) => (
                <option key={value} value={value}>
                  {tr(label)}
                </option>
              ))}
            </select>
            <label htmlFor="practice-note">
              {tr({ zh: '给下次的提醒（可选）', en: 'Note for next time (optional)' })}
            </label>
            <textarea
              autoComplete="off"
              className="practice-textarea"
              id="practice-note"
              rows={2}
              maxLength={500}
              value={session.note}
              onChange={(event) => updateSession({ note: event.target.value })}
              placeholder={tr({
                zh: '例如：第一组还原后停顿，下一把注意衔接。',
                en: 'For example: paused after the first pair; work on the transition.',
              })}
            />

            <div className="practice-actions">
              <button
                className="practice-primary"
                onClick={() => submit(session.measured?.autoPenalty === 'DNF')}
              >
                <Check size={18} />
                {session.measured?.autoPenalty === 'DNF'
                  ? t('确认 DNF', 'Confirm DNF')
                  : t('确认成绩', 'Confirm result')}
              </button>
              {session.measured?.autoPenalty !== 'DNF' && (
                <button className="practice-secondary" onClick={() => submit(true)}>
                  {t('记为 DNF', 'Record DNF')}
                </button>
              )}
              <button
                className="practice-secondary"
                onClick={() => {
                  setError('');
                  updateSession({
                    stage: 'ready',
                    measured: undefined,
                    entry: '',
                    plusTwo: false,
                    note: '',
                    issue: 'none',
                  });
                }}
              >
                {t('重新计时', 'Retry')}
              </button>
            </div>
          </div>
        )}
      </main>
    );
  return (
    <main className="practice-page">
      <header className="practice-topbar">
        <BackHome />
        <h1>{t('赛前训练', 'Competition practice')}</h1>
        <HeaderToggles />
      </header>
      {messages}
      {resume && (
        <section className="practice-resume">
          <History size={22} aria-hidden="true" />
          <div>
            <strong>
              {resume.stage === 'results'
                ? tr({ zh: '上次训练已完成', en: 'Your last round is complete' })
                : tr({ zh: '接着上次练', en: 'Pick up where you left off' })}
            </strong>
            <p>
              {eventDisplayName(resume.eventId, isZh)}{' '}
              {tr({
                zh: `已记录 ${resume.solves.length} 把`,
                en: `${resume.solves.length} attempts recorded`,
              })}
            </p>
          </div>
          <button
            type="button"
            className="practice-primary"
            disabled={busy}
            onClick={() => {
              setSession(
                resume.stage === 'inspection' ? { ...resume, stage: 'ready', inspectionAt: null } : resume,
              );
              setReview(null);
            }}
          >
            {resume.stage === 'results'
              ? tr({ zh: '查看复盘', en: 'Review round' })
              : tr({ zh: '继续训练', en: 'Resume practice' })}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </section>
      )}

      <section className="practice-plan">
        <fieldset disabled={busy}>
          <LiquidGlassChips<Source>
            ariaLabel={t('训练模式', 'Practice mode')}
            value={source}
            onChange={changeSource}
            items={[
              { value: 'generated', label: t('快速模拟', 'Quick round') },
              { value: 'planned', label: t('按比赛练', 'Event rules') },
              { value: 'historical', label: t('历届真题', 'Past rounds') },
            ]}
          />
          {source !== 'generated' && (
            <p>
              {source === 'planned'
                ? t(
                    '使用所选比赛的轮次规则，随机生成新打乱。',
                    'Practice with published round rules and fresh scrambles.',
                  )
                : t(
                    '使用已公布的比赛打乱，轮末对照当场排名。',
                    'Solve published scrambles and compare your rank with the original field.',
                  )}
            </p>
          )}
          {source !== 'generated' && (
            <div className="practice-field">
              <label>{tr({ zh: '比赛资料', en: 'Competition archive' })}</label>
              <CompPicker
                value={competitionInput}
                onChange={(value) => {
                  setCompetitionInput(value);
                  if (value !== competition?.name) {
                    setCompetition(null);
                    setEventId('');
                  }
                }}
                onPick={(picked) => {
                  setTarget('');
                  setCompetition(picked);
                  setCompetitionInput(picked.name);
                  setEventId(
                    (picked.events ?? []).map(toWcaEventId).find((id) => SUPPORTED_COMP_SIM_EVENTS.has(id)) ??
                      '',
                  );
                }}
                placeholder={
                  source === 'planned'
                    ? t('搜索比赛', 'Search competitions')
                    : tr({ zh: '搜索已结束的比赛', en: 'Search completed competitions' })
                }
                isZh={isZh}
                hideFuture={source === 'historical'}
                hideNotEnded={source === 'historical'}
                hideCancelled
              />
            </div>
          )}

          {availableEvents.length > 0 && (
            <>
              <div className="practice-events">
                {availableEvents.map((id) => (
                  <button
                    key={id}
                    className="practice-event"
                    aria-pressed={eventId === id}
                    onClick={() => {
                      setEventId(id);
                      setTarget('');
                      setCutoff('');
                      setLimit('');
                      setError('');
                    }}
                  >
                    <EventIcon event={id} />
                    <span>{eventDisplayName(id, isZh)}</span>
                  </button>
                ))}
              </div>
              {source === 'planned' &&
                (rules.length ? (
                  <label className="practice-row">
                    {t('轮次', 'Round')}
                    <select
                      className="practice-select"
                      value={ruleIndex}
                      onChange={(e) => setRuleIndex(Number(e.target.value))}
                    >
                      {rules.map((r, i) => (
                        <option value={i} key={r.id}>
                          {t(`第 ${i + 1} 轮`, `Round ${i + 1}`)}{' '}
                          {roundConfigFromWcif(r)?.format.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p>
                    {loadingRules
                      ? t('正在读取赛程…', 'Loading rules…')
                      : t('该项目暂无公开轮次规则。', 'No published rounds for this event.')}
                  </p>
                ))}
              {source === 'planned' && rule && (
                <div className="practice-meta">
                  {rule.cutoff && (
                    <span>
                      {t(
                        `前 ${rule.cutoff.numberOfAttempts} 把至少一次快于`,
                        `One of first ${rule.cutoff.numberOfAttempts} under`,
                      )}{' '}
                      {formatMs(rule.cutoff.attemptResult * 10)}
                    </span>
                  )}
                  {rule.timeLimitCs !== null && (
                    <span>
                      {rule.cumulative ? t('累计时限', 'Cumulative limit') : t('单次时限', 'Time limit')}{' '}
                      {formatMs(rule.timeLimitCs * 10)}
                    </span>
                  )}
                  {(!roundConfigFromWcif(rule) || hasCrossRoundCumulativeLimit(rule)) && (
                    <p>{t('暂不支持该赛制或跨轮累计时限。', 'Unsupported format or shared time limit.')}</p>
                  )}
                </div>
              )}
              {source === 'generated' && (
                <div className="practice-meta">
                  <strong>{eventDisplayName(eventId, isZh)}</strong>
                  <span>
                    {format === 'ao5' ? t('五次去尾平均', 'Average of 5') : t('三次平均', 'Mean of 3')}
                  </span>
                  <span>{t('观察 15 秒', '15s inspection')}</span>
                </div>
              )}
              <div className="practice-row">
                <label htmlFor="practice-target">
                  {tr({ zh: '目标成绩（可选）', en: 'Target result (optional)' })}
                </label>
                <div className="practice-input-wrap">
                  <input
                    autoComplete="off"
                    className="practice-input"
                    id="practice-target"
                    inputMode="decimal"
                    maxLength={16}
                    value={target}
                    onChange={(event) => setTarget(event.target.value)}
                    placeholder="20.00"
                  />
                  {target && <ClearButton onClick={() => setTarget('')} />}
                </div>
              </div>
              {source === 'generated' && (
                <details>
                  <MoreToggle as="summary">{t('及格线与时限', 'Cutoff and time limit')}</MoreToggle>
                  <label className="practice-row">
                    {format === 'ao5'
                      ? t('前两把至少一次快于', 'One of the first two under')
                      : t('首把快于', 'First attempt under')}
                    <input
                      className="practice-input"
                      inputMode="decimal"
                      value={cutoff}
                      placeholder={t('不限', 'None')}
                      onChange={(e) => setCutoff(e.target.value)}
                    />
                  </label>
                  <label className="practice-row">
                    {t('单次时限', 'Time limit')}
                    <input
                      className="practice-input"
                      inputMode="decimal"
                      value={limit}
                      placeholder={t('不限', 'None')}
                      onChange={(e) => setLimit(e.target.value)}
                    />
                  </label>
                </details>
              )}
              <div className="practice-row">
                <BoolToggle
                  value={voice}
                  onChange={setVoice}
                  label={t('观察 8 秒、12 秒语音提示', 'Voice cues at 8 and 12 seconds')}
                />
              </div>
              {source === 'generated' && hits !== null && recent.length > 0 && (
                <p>
                  {t(
                    `最近 ${recent.length} 轮有 ${hits} 轮达到这个目标。`,
                    `You met this target in ${hits} of your last ${recent.length} rounds.`,
                  )}
                </p>
              )}
              {source === 'generated' && Number.isFinite(best) && (
                <button className="practice-secondary" onClick={() => setTarget(formatMs(best))}>
                  <Target size={16} />
                  {t(
                    `用最近 ${recent.length} 轮最佳成绩 ${formatMs(best)} 作为目标`,
                    `Target your best of the last ${recent.length} rounds: ${formatMs(best)}`,
                  )}
                </button>
              )}
            </>
          )}
          {competition && !availableEvents.length && (
            <p>{t('本场暂无支持的项目。', 'No supported events for this competition.')}</p>
          )}
          <button
            type="button"
            className="practice-primary practice-start"
            disabled={
              !eventId ||
              (source === 'planned' &&
                (!rule || !roundConfigFromWcif(rule) || hasCrossRoundCumulativeLimit(rule)))
            }
            onClick={start}
          >
            {busy
              ? tr({ zh: '正在准备打乱与轮次…', en: 'Preparing scrambles and rounds…' })
              : tr({ zh: '开始训练', en: 'Start round' })}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </fieldset>
        {busy && (
          <button
            type="button"
            className="practice-secondary"
            onClick={() => {
              requestId.current += 1;
              setBusy(false);
            }}
          >
            {tr({ zh: '取消准备', en: 'Cancel preparation' })}
          </button>
        )}
      </section>
      <section className="practice-card practice-history">
        <div className="practice-section-title">
          <History size={22} aria-hidden="true" />
          <h2>{tr({ zh: '训练历史', en: 'Practice history' })}</h2>
          {history.length > 0 && (
            <button type="button" className="practice-secondary" onClick={exportHistory}>
              {tr({ zh: '导出', en: 'Export' })}
            </button>
          )}
        </div>
        {history.length ? (
          <ul>
            {history.map((record) => (
              <li key={record.id}>
                <button type="button" className="practice-history-button" onClick={() => setReview(record)}>
                  <span>
                    <strong>{eventDisplayName(record.eventId, isZh)}</strong>&ensp;
                    {sourceName(record)}
                    <small>
                      {toLocalIsoDateTime(record.at)}{' '}
                      {record.competition
                        ? roundTypeName(record.roundTypeId, isZh)
                        : tr({ zh: '一轮练习', en: 'Practice round' })}
                    </small>
                  </span>
                  <span>
                    <strong>
                      {displayMs(
                        roundResult(record.solves, record.config).official,
                        record.eventId,
                        record.config.format === 'ao5' || record.config.format === 'mo3',
                      )}
                    </strong>
                    <small>{targetLabel(record)}</small>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {t(
              '完成一轮后，可在这里查看成绩、打乱和失误。',
              'Finish a round to review your times, scrambles and mistakes here.',
            )}
          </p>
        )}
        {legacy.length > 0 && (
          <details>
            <MoreToggle as="summary">
              {tr({ zh: '旧版历史摘要', en: 'Earlier history summaries' })}
            </MoreToggle>
            <ul>
              {legacy.map((record) => (
                <li key={record.key}>
                  {record.competition}&ensp;{record.event}&ensp;{record.round}&ensp;{record.result}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
      {review && (
        <section ref={reviewRef} tabIndex={-1} className="practice-card practice-history-review">
          <div className="practice-section-title">
            <h2>{tr({ zh: '历史复盘', en: 'Past round review' })}</h2>
            <button type="button" className="practice-secondary" onClick={() => setReview(null)}>
              {tr({ zh: '收起复盘', en: 'Close review' })}
            </button>
          </div>
          <p>
            {eventDisplayName(review.eventId, isZh)}&ensp;{sourceName(review)}
          </p>
          <RoundReview record={review} />
        </section>
      )}
      <section className="practice-account">
        <p>
          {tr({
            zh: '训练记录保存在当前浏览器。',
            en: 'Training records stay in this browser.',
          })}
        </p>
        {!user?.wcaId && (
          <button type="button" className="practice-secondary" onClick={() => loginWithWca()}>
            {tr({ zh: '关联 WCA 个人纪录', en: 'Connect WCA personal records' })}
          </button>
        )}
        {user?.wcaId && (
          <p>
            <PersonLink
              flag={
                <>
                  <Flag iso2={user.country} />
                </>
              }
              wcaId={user.wcaId}
              name={user.name}
              isZh={isZh}
            />
          </p>
        )}
      </section>
    </main>
  );
}
