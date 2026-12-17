'use client';

import { useMemo } from 'react';
import type { SpeedAttempt } from '@cuberoot/shared/teaching';
import { solution, turnGoal, type Question } from '@cuberoot/shared/speed-training';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { edgeToCheck, turnFeedback } from '@/lib/speed-training/feedback';
import { rhythmText } from '@/lib/speed-training/rhythm';
import { QuestionDiagram } from './QuestionDiagram';
import { reviewPosition, simulatorLink } from './mask';
import { LESSONS, practicePath } from './lessons';
import './attempt-review.css';

function EndPositions({ q, moves }: { q: Question; moves: string }) {
  const t = useT();
  const side = edgeToCheck(q, moves)?.home;
  const slot = q.slots?.[0];
  const view = side ?? (slot === 'BL' ? 'BL' : slot === 'FL' ? 'L' : slot === 'BR' ? 'B'
    : q.goal === 'cross' || slot === 'FR' ? 'F' : undefined);
  return <div className="sc-outcomes">
    {[moves, solution(q)].map((route, i) => <AppLink key={i} href={simulatorLink(q, route)} prefetch={false}>
      <QuestionDiagram q={q} size={104} from={view} setup={q.setup + ' ' + route} />
      {i ? t('示范结果', 'Example') : t('这次结果', 'This attempt')}
    </AppLink>)}
  </div>;
}

export default function AttemptReview({ attempt, onOpen }: { attempt: SpeedAttempt; onOpen?: () => void }) {
  const t = useT();
  const { choice, moves, speedTrack, questionId, hinted, correct } = attempt;
  const q = LESSONS[speedTrack].find(item => item.id === questionId);
  const answer = choice === null ? null : q?.answers[choice];
  const attempted = answer?.moves || moves;
  const frame = useMemo(() => q && !correct && attempted ? reviewPosition(q, attempted) : q, [q, correct, attempted]);
  const why = useMemo(() => answer?.why ?? (q && turnFeedback(q, moves)), [answer, q, moves]);
  const rhythm = rhythmText(attempt);
  if (!q || !frame || !why) return <span>{t('题目已更新', 'Question updated')}</span>;
  return <div className="sc-review-copy">
    <div className="sc-explanation">
      <strong>{tr(choice === null ? turnGoal(q) : q.ask)}</strong>
      <p>{choice === null ? t('实际转动', 'Moves') : t('选择', 'Choice')}　{answer ? tr(answer.label) : <code>{moves}</code>}
        {hinted && <em>　{t('用过提示', 'With a hint')}</em>}</p>
      {rhythm && <p>{tr(rhythm)}</p>}
      {(!correct || hinted) && <p>{tr(why)}</p>}
      {!correct && answer && <p>{t('参考答案', 'Answer')}　{tr(q.answers[0].label)}</p>}
      <p>{t('示范', 'Example')}　<code>{solution(q)}</code></p>
      <div className="sc-review-links">
        {onOpen ? <button className="sc-link" type="button" onClick={onOpen}>{t('打开原题', 'Open question')}</button>
          : <AppLink href={practicePath(speedTrack, q.id, choice === null)} prefetch={false}>{t('打开原题', 'Open question')}</AppLink>}
        {attempted && <AppLink href={simulatorLink(frame, attempted)} prefetch={false}>{t('回放这次走法', 'Replay attempt')}</AppLink>}
      </div>
    </div>
    {!correct && attempted && <EndPositions q={frame} moves={attempted} />}
  </div>;
}
