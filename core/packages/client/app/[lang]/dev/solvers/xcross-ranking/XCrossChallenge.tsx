'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, RotateCcw, Shuffle, Star } from '@app-foundation/icons/lucide';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { challengeSet } from './challenge';
import { ElbowRound } from './ElbowRound';
import { Diagram } from './Diagram';
import type { Bottom, Slot } from './geometry';
import { remainingScramble } from './insertions';
import { OrderLesson } from './OrderLesson';
import { ScrambleInfo } from './ScrambleTools';
import { SpotRound } from './Spot';

export function Challenge({ seed, bottom, fresh, learn, open }: {
  seed: number; bottom: Bottom; fresh: () => void; learn: (id: string) => void; open: (scramble: string, slot?: Slot) => void;
}) {
  const t = useT();
  const deck = useMemo(() => challengeSet(seed, bottom), [seed, bottom]);
  const [answers, answer] = useState<boolean[]>([]);
  const { copied, copy, feedback } = useCopy({ scope: String(seed) });
  const index = answers.length;
  const round = deck[index];
  const total = deck.length;
  const score = answers.filter(Boolean).length;
  const next = (ok: boolean) => answer(old => [...old, ok]);
  const close = () => learn('free');
  const labels = [t('一步成对', 'Pair'), t('搭柱块', 'Block'), t('直角', 'The L'), t('借位判断', 'Keyhole'), t('对齐时机', 'Timing')];
  const firstTry = t('一次成功', 'First try');
  return <>
    <div className="xc-lesson-head xc-game-head">
      <strong>{t('XCross 五关挑战', 'XCross challenge')}</strong>
      <button type="button" className="xc-quiet" onClick={() => void copy(window.location.href)}>
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? t('已复制', 'Copied') : feedback ? t('复制失败', 'Copy failed') : t('复制同组题链接', 'Copy challenge link')}
      </button>
    </div>
    {round ? <>
      {'spot' in round ? <SpotRound key={index} pos={round.pos} q={round.spot} index={index} stars={score} total={total}
        next={next} close={close} retry={fresh} practice={(moves, slot) => open(remainingScramble(round.pos, moves), slot)} />
        : 'elbow' in round ? <ElbowRound key={index} pos={round.pos} elbow={round.elbow} index={index}
          total={total} score={score} next={next} close={close} />
        : <OrderLesson key={index} pos={round.pos} puzzle={round.order} close={close} quiz={{ index, total, score, next }} />}
      <footer className="xc-footer">
        <ScrambleInfo key={index} lesson={{ pos: round.pos, stage: 1 }} />
      </footer>
    </> : <section className="xc-graduation" aria-live="polite">
      <Image width={96} height={96} unoptimized src="/deskpet/rootbeast-3d/catch-star.webp?v=1" alt="" />
      <h2>{t('五关都过了！', 'All five solved!')}</h2>
      <p className="xc-star"><Star size={18} fill="currentColor" />{firstTry} {score} / {total}</p>
      <p>{score === total
        ? t('换一组新题，看看还能不能在转动前就想好。', 'Try fresh positions. Can you plan each answer before turning?')
        : t('点下面的小图，回课堂看看这一招。', 'Pick a picture to practise that idea in the classroom.')}</p>
      <div className="xc-recap">
        {deck.map((item, i) => {
          const lesson = 'spot' in item ? item.spot.aim === 'pair' ? 'make' : 'pillar'
            : 'elbow' in item ? 'pillar' : item.order.kind === 'wait' ? 'pretend'
            : item.order.kind === 'borrow' ? item.order.kept === item.order.slot.edge ? 'key2' : 'key' : 'free';
          const slot = 'order' in item ? item.order.slot : undefined;
          const chosen = 'spot' in item && item.spot.picks.find(p => p.moves.length);
          const ids = 'elbow' in item ? item.elbow.ids : slot ? [slot.corner, slot.edge] : chosen ? [chosen.piece, chosen.moves[0].partner!] : [];
          return <button type="button" className="xc-quiet" key={i} onClick={() => 'elbow' in item ? open(item.pos.scramble, item.elbow.slot) : learn(lesson)}>
            <Diagram pos={item.pos} state={item.pos.start} pieces={ids} focus={ids[0]} size={74} />
            {labels[i]}
            {answers[i] ? <Star size={15} fill="currentColor" aria-label={firstTry} />
              : <ArrowRight size={15} aria-label={t('再学一遍', 'Revisit')} />}
          </button>;
        })}
      </div>
      <div className="xc-actions">
        <button type="button" className="xc-primary" onClick={fresh}><Shuffle size={16} />{t('换一组题', 'New set')}</button>
        <button type="button" className="xc-quiet" onClick={() => answer([])}><RotateCcw size={16} />{t('重玩这组', 'Replay')}</button>
      </div>
    </section>}
  </>;
}
