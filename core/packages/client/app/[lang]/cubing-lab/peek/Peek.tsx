'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCw } from '@app-foundation/icons/lucide';
import { displayPllName } from '@cuberoot/shared/recon/alg-case-display';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { useTrainingStats } from '@/hooks/useTrainingStats';
import Board, { coordinate, useSideName } from './Board';
import ClueCheck from './ClueCheck';
import { question, type Question } from './judgment';
import { practiceStore } from '../practiceStore';
import {
  draw, drillForCases, faces, findPosition, frontRightSlots, matching, names, possible, positions, recommend, remember, repeatedCorner,
  retry, review, slots, validConfusions, withoutClue, type Confusion, type Pll, type Position, type Side,
} from './positions';
import s from './Peek.module.css';

type View = 'proof' | 'seen' | 'other';
const useMisses = practiceStore<Confusion[]>('peek', [], validConfusions);

function Solution({ current }: { current: Position }) {
  const t = useT();
  const [result, setResult] = useState<'idle' | 'loading' | 'failed' | { text: string; href: string }>('idle');
  useEffect(() => {
    if (result !== 'loading') return;
    let live = true;
    const timeout = window.setTimeout(() => setResult('failed'), 10_000);
    void import('./solution').then(m => m.solutionFor(current)).then(match => {
      if (live) setResult(match ?? 'failed');
    }).catch(() => { if (live) setResult('failed'); });
    return () => { live = false; window.clearTimeout(timeout); };
  }, [current, result]);
  if (typeof result !== 'string') return <div className={s.solution} role="status">
    <p className={s.note}>
      <AppLink href={result.href} target="_blank" rel="noopener noreferrer" className={s.copy}>
        {t(`${current.name} 解法`, `${current.name} solution`)}
      </AppLink>{' '}<code>{result.text}</code>
    </p>
    <AppLink className="btn-secondary" target="_blank" rel="noopener noreferrer"
      href={`/cubing-lab/echo?${new URLSearchParams({ alg: result.text })}`}>
      {t(`按这个角度练 ${current.name}`, `Practice ${current.name} from this angle`)}
    </AppLink>
  </div>;
  return <div className={s.solution} aria-live="polite">
    {result === 'failed' && <span>{t('暂时没找到匹配的解法。', 'No matching solution available.')}</span>}
    <button className={s.copy} type="button" onClick={() => setResult(result === 'loading' ? 'idle' : 'loading')}>
      {result === 'loading' ? t('正在匹配解法，点此取消', 'Matching a solution. Cancel')
        : result === 'failed' ? t('重试', 'Retry') : t(`查看这个角度的 ${current.name} 解法`, `Show the ${current.name} solution for this angle`)}
    </button>
  </div>;
}

export default function Peek({ initialPair }: { initialPair: string }) {
  const t = useT();
  const color = useSideName();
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
  const [flash, setFlash] = useState(false);
  const [check, setCheck] = useState<Question | null>(null);
  const checkButton = useRef<HTMLButtonElement>(null);
  const [bests, setBests] = useState<Record<number, number>>({});
  const best = bests[available.length];
  const board = useRef<HTMLDivElement>(null);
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
    const drill = drillForCases(initialPair);
    setTarget(drill?.target ?? draw());
    setContrast(drill?.other);
  }, [initialPair]);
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

  function next(duel: boolean, repeat?: Confusion, keepFocus = false) {
    const rival = result?.near.p ?? contrast;
    const drill = repeat ? retry(findPosition(repeat[0])!, findPosition(repeat[1])!)
      : duel && rival ? retry(target, rival) : null;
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
  const stored = result && misses.find(item => item.every(key => {
    const name = findPosition(key)!.name;
    return name === target.name || name === alternate;
  }));
  const thisAngle = result && stored?.includes(target.stickers.join(''))
    && stored.includes(result.near.p.stickers.join(''));
  // The default link must not disclose the current unsolved case.
  const checkPair: Pll[] = alternate ? [target.name, alternate] : pair.length ? pair
    : misses[0]?.map(item => findPosition(item)!.name) ?? ['Aa', 'Ga'];
  function explainMissing() {
    if (!missing || covered === null) return null;
    if (contrast && highlights.length === 2) {
      const anchor = highlights.find(i => i !== covered)!;
      const ref = target.stickers[anchor];
      const relation = (side: Side) => Math.abs(faces.indexOf(ref) - faces.indexOf(side));
      const describe = (distance: number) => distance === 0 ? t('同色', 'matching colors')
        : distance === 2 ? t('对色', 'opposite colors') : t('邻色', 'adjacent colors');
      const actual = describe(relation(target.stickers[covered]));
      const other = new Set(missing.colors.map(c => describe(relation(c))));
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

  if (check) return <ClueCheck first={check} frontRight={frontRight} exit={() => {
    setCheck(null);
    requestAnimationFrame(() => checkButton.current?.focus({ preventScroll: true }));
  }} />;
  return (
    <div className={s.quiz}>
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
                return <button type="button" key={name} onClick={() => answer(name)}
                  disabled={!shown.length || ruledOut} data-out={ruledOut || undefined}
                  aria-label={displayPllName(name)}>{name}</button>;
              })}
            </div>
            <div className={s.actions}>
              <button type="button" className="btn-secondary" disabled={count === 1 || !!hint}
                onClick={showHint}><Lightbulb size={17} aria-hidden />{t('下一格看哪？', 'Suggest a sticker')}</button>
              {!pair.length && <BoolToggle value={guide} onChange={setGuide} label={t('排除候选', 'Filter cases')} />}
              {!!pair.length && <button type="button" className="btn-secondary" onClick={() => next(false)}>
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
              {view === 'proof' && (missing ? <button type="button" className={s.copy} onClick={() => setCovered(null)}>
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
              <button ref={nextButton} className="btn-primary" type="button" onClick={() => next(false)}>{t('下一题', 'Next')}</button>
              <button className="btn-secondary" type="button" onClick={() => next(true)}>
                <RotateCw size={16} aria-hidden />{t(`加练 ${target.name} / ${alternate}`, `Drill ${target.name} / ${alternate}`)}
              </button>
              {thisAngle ? <span className={s.note} role="status">{t('已保留这组对比', 'Pair saved')}</span>
                : <button type="button" className={s.copy} onClick={() => write(remember(misses, target, result.near.p))}>
                  {stored ? t('替换已存角度', 'Replace saved angle') : t('保留这组对比', 'Save this pair')}
                </button>}
            </div>
            <p className={s.note}>{t('黄顶绿前打乱', 'Setup with yellow up, green front')} <code>{current.setup}</code>{' '}
              <button className={s.copy} type="button" onClick={() => void copy(current.setup)}>
                {copied ? t('已复制', 'Copied') : t('复制', 'Copy')}
              </button>
              {feedback && !feedback.copied && <span role="alert">{t('复制失败，请手动选择打乱。', 'Select the setup to copy it manually.')}</span>}
            </p>
            <Solution key={current.setup} current={current} />
          </>}
          <button type="button" ref={checkButton} className={s.copy}
            onClick={() => setCheck(question(checkPair[0], checkPair[1], frontRight))}>
            {t('线索够吗？', 'Enough clues?')} {checkPair.join(' / ')}
          </button>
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
          const cases = item.map(key => findPosition(key)!.name).sort().join(' / ');
          return <button key={cases} type="button" className="btn-secondary" onClick={() => next(true, item)}
            aria-label={t(`换角度复练 ${cases}`, `Retry ${cases} from a new angle`)}>
            <RotateCw size={15} aria-hidden />{cases}
          </button>;
        })}
        <button type="button" className={s.clear} onClick={() => write([])}>{t('清空对比', 'Clear pairs')}</button>
      </div>}
    </div>
  );
}
