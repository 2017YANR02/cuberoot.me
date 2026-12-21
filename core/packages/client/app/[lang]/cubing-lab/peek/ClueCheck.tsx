import { useEffect, useRef, useState } from 'react';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { randomElement as pick } from '@/lib/pll-helpers';
import Board, { coordinate, useSideName } from './Board';
import { frontRightSlots, names, slots, type Pll } from './positions';
import { question, type Question, type Verdict } from './judgment';
import ReviewPanel from './ReviewPanel';
import s from './Peek.module.css';

export default function ClueCheck({ first, frontRight, exit }: {
  first: Question; frontRight: boolean; exit: () => void;
}) {
  const t = useT();
  const color = useSideName();
  const [item, setItem] = useState(first);
  const [choice, setChoice] = useState<Verdict | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [view, setView] = useState<'original' | Pll>('original');
  const { pair, shown, answer, prompt, examples, at, colors } = item;
  const board = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const visible = frontRight ? frontRightSlots : slots;
  const current = view === 'original' ? prompt : examples[view === pair[0] ? 0 : 1];
  const slot = coordinate(at);
  const comparison = answer === 'both' ? [...shown, at] : shown;
  const other = answer === pair[0] ? 1 : 0;
  const possibilities = (index: number) => colors[index].map(color).join(t('或', ' or '));
  const label = (name: Verdict) => name === 'both' ? t('两种都可能', 'Both fit') : name;

  useEffect(() => {
    start.current?.focus({ preventScroll: true });
    board.current?.scrollIntoView({ block: 'nearest' });
  }, [item]);

  function submit(value: Verdict) {
    if (choice) return;
    setChoice(value);
    setScore({ right: score.right + Number(value === answer), total: score.total + 1 });
    requestAnimationFrame(() => nextButton.current?.focus({ preventScroll: true }));
  }

  function next(changePair: boolean) {
    const a = changePair ? pick(names.filter(n => !pair.includes(n))) : pair[0];
    const b = changePair ? pick(names.filter(n => n !== a)) : pair[1];
    setItem(question(a, b, frontRight, undefined, item));
    setChoice(null);
    setView('original');
  }

  return <ReviewPanel exit={exit}>
    <div className={s.game}>
      <Board boardRef={board} frontRight={frontRight} position={current}
        visible={view === 'original' ? shown : visible}
        highlights={view === 'original' ? undefined : comparison}
        extra={choice ? [at] : undefined}>
        {view === 'original' ? <>
          <span>{t('已知贴纸', 'Given stickers')}</span>
          <strong>{shown.length}</strong>
          <span>{pair.join(' / ')}</span>
        </> : <>
          <span>{t('示例', 'Example')}</span>
          <strong>{current.name}</strong>
          <span>{slot} {color(current.stickers[at])}</span>
        </>}
      </Board>
      <div className={s.controls}>
        <div className={s.toolbar}>
          <h2>{t('线索够吗？', 'Enough clues?')}</h2>
          <button type="button" className={`${s.buttonControl} ${s.copy}`} onClick={exit}>{t('退出小测', 'Exit check')}</button>
        </div>
        {!choice ? <>
          <p className={s.explanation}>{t('只考虑下面两种 PLL 的所有角度。如果两种都符合，就选「两种都可能」。',
            'Consider all angles of these two PLLs. Choose “Both fit” if the clues still allow either one.')}</p>
          <div className={s.keys} data-pair="true">
            {pair.map((n, i) => <button className={s.buttonControl} key={n} ref={i === 0 ? start : undefined} type="button" onClick={() => submit(n)}>{n}</button>)}
            <button type="button" className={`${s.buttonControl} ${s.both}`} onClick={() => submit('both')}>{label('both')}</button>
          </div>
        </> : <>
          <h2 role="status">{choice === answer ? t('判断正确', 'Correct') : t(`你选了「${label(choice)}」，答案是`, `You chose “${label(choice)}”. Answer`)}
            <span className={s.answer}>{label(answer)}</span>
          </h2>
          <LiquidGlassChips<'original' | Pll> value={view} onChange={setView} ariaLabel={t('核对线索', 'Check the clues')}
            items={[
              { value: 'original', label: t('原题', 'Clues') },
              ...pair.map(value => ({ value, label: t(`${value} 示例`, `${value} example`) })),
            ]} />
          <p className={s.explanation} aria-live="polite">{answer === 'both'
            ? t(`两种示例都符合已知的 ${shown.length} 格。再看虚线框里的 ${slot} 就能分开。若是 ${pair[0]}，它会是${possibilities(0)}。若是 ${pair[1]}，它会是${possibilities(1)}。`,
              `Both examples match all ${shown.length} clues. The outlined ${slot} would decide it. For ${pair[0]} it must be ${possibilities(0)}. For ${pair[1]} it must be ${possibilities(1)}.`)
            : t(`盖住 ${slot} 时两种都可能。保持其他线索不变，若是 ${pair[other]}，${slot} 只能是${possibilities(other)}。原题是${color(prompt.stickers[at])}，所以只能是 ${answer}。`,
              `Both fit without ${slot}. Keeping the other clues, ${pair[other]} would require ${possibilities(other)} at ${slot}. The given ${color(prompt.stickers[at])} leaves only ${answer}.`)}
          </p>
          <div className={s.actions}>
            <button ref={nextButton} type="button" className={`${s.buttonControl} btn-primary`} onClick={() => next(false)}>{t('再测这组', 'Same pair')}</button>
            <button type="button" className={`${s.buttonControl} btn-secondary`} onClick={() => next(true)}>{t('换一组', 'New pair')}</button>
          </div>
        </>}
      </div>
    </div>
    <div className={s.stats}>
      <span>{t('本轮独立判断', 'This unaided check')} <b>{score.right} / {score.total}</b></span>
      <span>{t('小测单独计分，退出后回到原题。', 'Scored separately. Exit to resume your exercise.')}</span>
    </div>
  </ReviewPanel>;
}
