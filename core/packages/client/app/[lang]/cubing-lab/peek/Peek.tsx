'use client';

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCw } from '@app-foundation/icons/lucide';
import { displayPllName } from '@cuberoot/shared/recon/alg-case-display';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { useTrainingStats } from '@/hooks/useTrainingStats';
import Board, { coordinate, useRelationName, useSideName } from './Board';
import Solution from './AngleSolution';
import PairReview from './PairReview';
import ClueCheck from './ClueCheck';
import { question, type Question } from './judgment';
import { useMisses } from './progress';
import ClearPractice from '../ClearPractice';
import {
  draw, drillForCases, findPosition, frontRightSlots, matching, names, possible, positions, recommend, remember, repeatedCorner,
  retry, review, sideRelation, slots, withoutClue, type Comparison, type Pll, type Position,
} from './positions';
import s from './Peek.module.css';

type View = 'proof' | 'seen' | 'other';
const PairPicker = lazy(() => import('./PairPicker'));

export default function Peek({ initialPair, angle }: { initialPair: string; angle: string }) {
  const t = useT();
  const color = useSideName();
  const describe = useRelationName();
  const { stats, record, unsaved } = useTrainingStats('lab:pll-peek');
  const { data: misses, saved, write } = useMisses();
  const [target, setTarget] = useState(positions[0]);
  const [shown, setShown] = useState<number[]>([]);
  const [guide, setGuide] = useState(true);
  const [frontRight, setFrontRight] = useState(false);
  const available = frontRight ? frontRightSlots : slots;
  const [hint, setHint] = useState<ReturnType<typeof recommend> | null>(null);
  const [guess, setGuess] = useState<Pll | null>(null);
  const [view, setView] = useState<View>('proof');
  const [covered, setCovered] = useState<number | null>(null);
  const [contrast, setContrast] = useState<Position>();
  const [original, setOriginal] = useState<Comparison>();
  const [revisit, setRevisit] = useState<Comparison>();
  const [choosing, setChoosing] = useState(false);
  const [flash, setFlash] = useState(false);
  const [check, setCheck] = useState<Question | null>(null);
  const checkButton = useRef<HTMLButtonElement>(null);
  const [bests, setBests] = useState<Record<number, number>>({});
  const best = bests[available.length];
  const board = useRef<HTMLDivElement>(null);
  const quiz = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const pair = contrast ? names.filter(name => name === target.name || name === contrast.name) : [];
  const states = useMemo(() => {
    const all = matching(target, shown);
    return contrast ? all.filter(p => p.name === target.name || p.name === contrast.name) : all;
  }, [target, shown, contrast]);
  const remaining = useMemo(() => possible(states), [states]);
  const result = useMemo(() => guess ? review(target, shown, guess, contrast, available) : null,
    [guess, target, shown, contrast, available]);
  const right = guess === target.name;
  const possibleMiss = !!guess && !right && remaining.has(guess);
  const comparing = result && view === 'other';
  const current = comparing ? result.near.p : target;
  const { copy, copied, feedback } = useCopy({ scope: current.setup });
  const highlights = result && view === 'proof' ? result.proof
    : result && view === 'other' ? result.near.changes : result ? [...shown, ...result.extra] : shown;
  const missing = result && view === 'proof' && covered !== null
    ? { ...withoutClue(target, highlights, covered, contrast), slot: coordinate(covered) } : null;

  useEffect(() => {
    const drill = drillForCases(initialPair, angle);
    setTarget(drill?.target ?? draw());
    setContrast(drill?.other);
    setOriginal(drill?.original);
  }, [initialPair, angle]);
  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(false), 520);
    return () => window.clearTimeout(timer);
  }, [flash]);

  function reveal(i: number) {
    if (result && view === 'proof' && highlights.includes(i)) {
      setCovered(covered === i ? null : i);
      return;
    }
    if (guess || !available.includes(i) || shown.includes(i)) return;
    setHint(null);
    setShown([...shown, i]);
  }

  function answer(name: Pll) {
    if (!shown.length || guess) return;
    setGuess(name);
    setView(remaining.size === 1 ? 'proof' : 'seen');
    setFlash(true);
    record(name === target.name);
    // With too few revealed stickers, several choices can still fit.
    // A guess must not displace an earlier pair with a diagnostic error.
    if (name !== target.name && !remaining.has(name)) {
      const mistaken = review(target, shown, name, contrast, available).near.p;
      write(remember(misses, target, mistaken));
    }
    if (name === target.name && remaining.size === 1 && !pair.length) {
      setBests(prev => ({ ...prev, [available.length]: Math.min(prev[available.length] ?? available.length, shown.length) }));
    }
    requestAnimationFrame(() => nextButton.current?.focus({ preventScroll: true }));
  }

  function next(duel: boolean, repeat?: Comparison, keepFocus = false) {
    const rival = result?.near.p ?? contrast;
    const drill = repeat ? retry(repeat.target, repeat.other)
      : duel && rival ? retry(target, rival) : null;
    setRevisit(undefined);
    setChoosing(false);
    setTarget(drill?.target ?? draw(target));
    setShown([]);
    setContrast(drill?.other);
    setGuess(null);
    setCovered(null);
    setHint(null);
    setFlash(false);
    setView('proof');
    if (keepFocus) return;
    requestAnimationFrame(() => {
      board.current?.querySelector('button')?.focus({ preventScroll: true });
      board.current?.scrollIntoView({ block: 'nearest' });
    });
  }

  function changeView(enabled: boolean) {
    // A fresh position prevents clues from a previous angle carrying over.
    setFrontRight(enabled);
    next(!!contrast, undefined, true);
  }

  const showHint = () => setHint(recommend(states, shown, available));
  const heading = pair.length ? t('易混二选一', 'Spot the difference') : t('这是哪个 PLL？', 'Which PLL is it?');
  const options = pair.length ? pair : names;
  const revealed = shown.length;
  const count = remaining.size;
  const corner = repeatedCorner(shown);
  const alternate = result?.near.p.name;
  function savedAngle(a: Position, b: Position) {
    const stored = misses.find(item => item.every(key => {
      const name = findPosition(key)!.name;
      return name === a.name || name === b.name;
    }));
    if (!stored) return 'absent';
    return stored.includes(a.stickers.join('')) && stored.includes(b.stickers.join('')) ? 'same' : 'different';
  }
  function saveAction(a: Position, b: Position) {
    const match = savedAngle(a, b);
    return <button type="button" className={`${s.buttonControl} ${s.copy}`} aria-disabled={match === 'same'} aria-live="polite"
      onClick={() => { if (match !== 'same') write(remember(misses, a, b)); }}>
      {match === 'same' ? t('已保留这组对比', 'Pair saved')
        : match === 'different' ? t('替换已存角度', 'Replace saved angle') : t('保留这组对比', 'Save this pair')}
    </button>;
  }
  // The default link must not disclose the current unsolved case.
  const checkPair: Pll[] = alternate ? [target.name, alternate] : pair.length ? pair
    : misses[0]?.map(item => findPosition(item)!.name) ?? ['Aa', 'Ga'];
  function explainMissing() {
    if (!missing || covered === null) return null;
    if (contrast && highlights.length === 2) {
      const anchor = highlights.find(i => i !== covered)!;
      const ref = target.stickers[anchor];
      const actual = describe(sideRelation(ref, target.stickers[covered]));
      const other = new Set(missing.colors.map(c => describe(sideRelation(ref, c))));
      if (other.size === 1 && !other.has(actual)) {
        const [a, b] = highlights.map(coordinate);
        const [alternative] = other;
        return t(`盖住 ${missing.slot} 后，${contrast.name} 也有可能。看 ${a} 和 ${b}，这道 ${target.name} 是${actual}，若是 ${contrast.name} 就会是${alternative}。`,
          `Without ${missing.slot}, ${contrast.name} also fits. Compare ${a} and ${b}. This ${target.name} has ${actual}, while ${contrast.name} would have ${alternative}.`);
      }
    }
    return t(
      `盖住 ${missing.slot} 后，${missing.names.join('、')} 也符合其他亮格。这时 ${missing.slot} 除了${color(target.stickers[covered])}，还可能是${missing.colors.map(color).join('、')}。`,
      `Without ${missing.slot}, ${missing.names.join(', ')} would also fit. Those cases could show ${missing.colors.map(color).join(' or ')} at ${missing.slot}.`);
  }

  function closeReview() {
    const id = choosing ? 'picker' : !revisit || revisit === original ? 'original'
      : [revisit.target.name, revisit.other.name].sort().join('-');
    setChoosing(false);
    setRevisit(undefined);
    requestAnimationFrame(() => (quiz.current?.querySelector<HTMLButtonElement>(`[data-review="${id}"]`)
      ?? checkButton.current)?.focus());
  }
  if (revisit) return <PairReview pair={revisit} frontRight={frontRight}
    source={choosing ? 'picked' : revisit === original ? 'trainer'
      : savedAngle(revisit.target, revisit.other) === 'same' ? 'saved' : 'stale'}
    practice={twoSides => { setFrontRight(twoSides); next(true, revisit); }} exit={closeReview}>
    {choosing && <button type="button" className={`${s.buttonControl} ${s.copy}`} onClick={() => setRevisit(undefined)}>
      {t('重新选', 'Choose again')}
    </button>}
    {saveAction(revisit.target, revisit.other)}
    {!saved && <span role="alert">{t('对比仅本页保留，刷新后可能丢失。',
      'Pairs are only in this tab. Reloading may lose them.')}</span>}
  </PairReview>;
  if (choosing) return <Suspense fallback={<ClientLoadStatus />}>
    <PairPicker choose={setRevisit} exit={closeReview} />
  </Suspense>;
  if (check) return <ClueCheck first={check} frontRight={frontRight} exit={() => {
    setCheck(null);
    requestAnimationFrame(() => checkButton.current?.focus({ preventScroll: true }));
  }} />;
  return (
    <div ref={quiz} className={s.quiz}>
      <div className={s.game}>
        <Board key={Number(frontRight)} boardRef={board} frontRight={frontRight} position={current}
          visible={missing ? highlights.filter(i => i !== covered) : result ? available : shown}
          highlights={result ? highlights : undefined} extra={view === 'seen' ? result?.extra : undefined}
          hint={!result ? hint?.i : undefined} covered={covered}
          onReveal={!result ? reveal : undefined} onCover={result && view === 'proof' ? reveal : undefined}>
            <span>{missing ? t('暂时盖住', 'Covered') : result ? (comparing ? t('对比', 'Compare') : t('答案', 'Answer'))
              : t('已看贴纸', 'Revealed')}</span>
            <strong>{missing ? missing.slot : result ? current.name : revealed}</strong>
            <span>{missing ? t(`剩 ${missing.names.length + 1} 种可能`, `${missing.names.length + 1} possible`)
              : result ? t(`亮起 ${highlights.length} 格`, `${highlights.length} highlighted`)
              : t(`剩 ${count} 种可能`, `${count} possible`)}</span>
            {flash && <div className={s.flash}>
              <TrainingFeedbackOverlay kind={right ? 'correct' : 'wrong'}
                correctLabel={count === 1 ? t('答对了', 'Correct') : t('猜对了', 'Correct guess')}
                wrongLabel={possibleMiss ? t('猜错了', 'Wrong guess') : t('答错了', 'Incorrect')} />
            </div>}
        </Board>
        <div className={s.controls}>
          <div className={s.toolbar}>
            {result ? <h2 role="status">
              {right ? count === 1 ? t('答对了', 'Correct') : t('猜对了', 'Correct guess')
                : possibleMiss ? t(`猜错了，${guess} 也符合线索。答案是`, `Wrong guess. ${guess} also fits. Answer`)
                : t(`你选了 ${guess}，答案是`, `You chose ${guess}. Answer`)}
              <span className={s.answer}>{displayPllName(target.name)}</span>
            </h2> : <h2>{heading}</h2>}
            <BoolToggle value={frontRight} onChange={changeView} label={t('只看前右两面', 'Front and right only')} />
          </div>
          {!result ? <>
            <div className={s.keys} data-pair={!!pair.length || undefined}>
              {options.map(name => {
                const ruledOut = guide && !pair.length && !remaining.has(name);
                return <button className={s.buttonControl} type="button" key={name} onClick={() => answer(name)}
                  disabled={!shown.length || ruledOut} data-out={ruledOut || undefined}
                  aria-label={displayPllName(name)}>{name}</button>;
              })}
            </div>
            <div className={s.actions}>
              <button type="button" className={`${s.buttonControl} btn-secondary`} disabled={count === 1 || !!hint}
                onClick={showHint}><Lightbulb size={17} aria-hidden />{t('下一格看哪？', 'Suggest a sticker')}</button>
              {!pair.length && <BoolToggle value={guide} onChange={setGuide} label={t('排除候选', 'Filter cases')} />}
              {!!pair.length && <button type="button" className={`${s.buttonControl} btn-secondary`} onClick={() => next(false)}>
                {t('退出加练', 'End drill')}
              </button>}
            </div>
            <p role="status" className={s.note}>
              {hint ? (hint.worst < count
                ? t(`看 ${coordinate(hint.i)}，无论什么颜色，最多剩 ${hint.worst} 种。`,
                    `Reveal ${coordinate(hint.i)}. Any color leaves at most ${hint.worst} possible cases.`)
                : t(`先看 ${coordinate(hint.i)}，再对比其他格的颜色。`,
                    `Try ${coordinate(hint.i)}, then compare colors with the next sticker.`))
                : !revealed ? t('点开一格开始。黄顶绿前，不含跳P。', 'Tap a sticker to start. Yellow up, green front. No PLL skips.')
                : count === 1 ? t('线索已经足够，选出答案。', 'You have enough clues to be sure.')
                : corner ? t(`${coordinate(corner[0])} 和 ${coordinate(corner[1])} 属于同一角块。黄顶已完成，看一格就能推出另一格。`,
                  `${coordinate(corner[0])} and ${coordinate(corner[1])} share a corner. With yellow on top, either sticker tells you the other.`)
                : revealed === 1 ? t('每种情况都可能出现这个颜色。再看一格，找颜色之间的关系。',
                  'Any case can have this color here. Reveal one more sticker to compare colors.')
                : t('可以直接选答案，也可以再看一格。', 'Choose a case or reveal another sticker.')}
            </p>
          </> : <>
            <LiquidGlassChips<View> ariaLabel={t('观察对比', 'Compare clues')}
              value={view} onChange={nextView => { setCovered(null); setView(nextView); }} items={[
                { value: 'proof', label: t('最少线索', 'Minimum') },
                { value: 'seen', label: t('我看的格', 'Your picks') },
                { value: 'other', label: t(`对比 ${alternate}`, `Vs ${alternate}`) },
              ]} />
            <p className={s.explanation} aria-live="polite">
              {missing && explainMissing()}
              {view === 'proof' && !missing && (contrast ? t(
                `你看了 ${revealed} 格。只看这 ${result.proof.length} 格就能确定是 ${target.name}，排除 ${contrast.name} 的所有角度。`,
                `You revealed ${revealed}. These ${result.proof.length} stickers identify ${target.name} and rule out every angle of ${contrast.name}.`) : t(
                `你看了 ${revealed} 格。只看这 ${result.proof.length} 格，就能从 21 种里确定是 ${target.name}。`,
                `You revealed ${revealed}. Just the ${result.proof.length} highlighted stickers identify ${target.name} among all 21 cases.`))}
              {view === 'proof' && (missing ? <button type="button" className={`${s.buttonControl} ${s.copy}`} onClick={() => setCovered(null)}>
                {t(`恢复 ${missing.slot}`, `Restore ${missing.slot}`)}
              </button> : <span className={s.note}>{t('点一格亮色盖住它，看看还可能是哪种。', ' Cover a highlighted sticker to see what else would fit.')}</span>)}
              {view === 'seen' && (count === 1
                ? t('你看的格子已排除其他选项。', 'Your picks ruled out the other choices.')
                : t(`只看你选的格子，还有 ${count} 种可能。最少再看 ${result.extra.length} 格就够了。虚线标出了 ${result.extra.map(coordinate).join('、')}。`,
                  `Your picks left ${count} cases. You need at least ${result.extra.length} more ${result.extra.length === 1 ? 'sticker' : 'stickers'}. Dashed outlines show ${result.extra.map(coordinate).join(', ')}.`))}
              {view === 'other' && (result.near.seen === 0
                ? t(`${alternate} 也符合你看到的所有颜色。亮起的是两题不同的格子。`,
                  `${alternate} also fits every clue you saw. The highlighted stickers differ between these two positions.`)
                : t(`亮起的是与原题不同的格子。其中 ${result.near.seen} 格你已经看过。`,
                  `These stickers differ from the original. You saw ${result.near.seen} of them.`))}
            </p>
            {view === 'other' && <div className={s.differences}>
              {result.near.changes.map(i => <span key={i}>{coordinate(i)} {color(target.stickers[i])} → {color(current.stickers[i])}</span>)}
            </div>}
            <div className={s.actions}>
              <button ref={nextButton} className={`${s.buttonControl} btn-primary`} type="button" onClick={() => next(false)}>{t('下一题', 'Next')}</button>
              <button className={`${s.buttonControl} btn-secondary`} type="button" onClick={() => next(true)}>
                <RotateCw size={16} aria-hidden />{t(`加练 ${target.name} / ${alternate}`, `Drill ${target.name} / ${alternate}`)}
              </button>
              {saveAction(target, result.near.p)}
            </div>
            <p className={s.note}>{t('黄顶绿前打乱', 'Setup with yellow up, green front')} <code>{current.setup}</code>{' '}
              <button className={`${s.buttonControl} ${s.copy}`} type="button" onClick={() => void copy(current.setup)}>
                {copied ? t('已复制', 'Copied') : t('复制', 'Copy')}
              </button>
              {feedback && !feedback.copied && <span role="alert">{t('复制失败，请手动选择打乱。', 'Select the setup to copy it manually.')}</span>}
            </p>
            <Solution key={current.setup} current={current} />
          </>}
          <div className={s.shortcuts}>
            <button className={`${s.buttonControl} ${s.copy}`} type="button" data-review="picker" onClick={() => setChoosing(true)}>
              {t('自选两种 PLL', 'Pick two PLLs')}
            </button>
            {original && pair.includes(original.target.name) && pair.includes(original.other.name)
              && <button type="button" data-review="original" className={`${s.buttonControl} ${s.copy}`} onClick={() => setRevisit(original)}>
                {t('回看识别题', 'Original recognition angle')}
              </button>}
            <button type="button" ref={checkButton} className={`${s.buttonControl} ${s.copy}`}
              onClick={() => setCheck(question(checkPair[0], checkPair[1], frontRight))}>
              {t('另开小测', 'Separate quiz')} {checkPair.join(' / ')}
            </button>
          </div>
        </div>
      </div>
      <div className={s.stats}>
        <span>{t('累计答对（含猜中）', 'Correct, including guesses')} <b>{stats.correct} / {stats.total}</b></span>
        {!contrast && <span>{t('本页当前视角最少用（含提示）', 'Best for this view, including hints')} <b>{best === undefined ? '—' : t(`${best} 格`, `${best} stickers`)}</b></span>}
        {(unsaved || !saved) && <span role="alert">{t('暂时只能保留本页成绩。', 'Results can only be kept in this tab.')}</span>}
      </div>
      {misses.length > 0 && <div className={s.misses}>
        <span>{t('已保留的 PLL 对比', 'Saved PLL pairs')}</span>
        {misses.map(item => {
          const [a, b] = item.map(key => findPosition(key)!);
          const savedPair = { target: a, other: b };
          const labels = [a.name, b.name].sort();
          const cases = labels.join(' / ');
          return <div key={cases} className={s.savedPair}>
            <button type="button" className={`${s.buttonControl} btn-secondary`} onClick={() => next(true, savedPair)}
              aria-label={t(`换角度复练 ${cases}`, `Retry ${cases} from a new angle`)}>
              <RotateCw size={15} aria-hidden />{cases}
            </button>
            <button type="button" className={`${s.buttonControl} ${s.copy}`} data-review={labels.join('-')} onClick={() => setRevisit(savedPair)}
              aria-label={t(`回看 ${cases} 原角度`, `Review saved angles for ${cases}`)}>{t('回看', 'Review')}</button>
          </div>;
        })}
        <ClearPractice records={misses} label={t('清空对比', 'Clear pairs')}
          message={t('清空保留的 PLL 对比？累计成绩会保留。', 'Clear saved PLL pairs? Your totals will stay.')}
          clear={() => write([])} />
      </div>}
    </div>
  );
}
