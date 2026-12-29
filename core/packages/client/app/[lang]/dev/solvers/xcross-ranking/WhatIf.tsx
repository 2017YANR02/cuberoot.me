'use client';

import { useState } from 'react';
import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { useT } from '@/hooks/useT';
import { Diagram, sharedView } from './Diagram';
import type { Consequence, Fork } from './consequence';
import { contact } from './contacts';
import { colorName, difference, landingLabel, pieceName, type Translate } from './explain';
import { joined, trace, type Position, type State } from './geometry';

type Props = { pos: Position; from: State; to: State } & (
  | { proof: Consequence; explanation: string; move?: string; fork?: never }
  | { fork: Fork; alternative: string; move: string; proof?: never }
);

function outcome(pos: Position, fork: Fork, state: State, t: Translate) {
  const { slot, edge } = fork.link;
  const ids = [slot.corner, edge].map(id => pieceName(pos, id, t));
  if (joined(state, slot, edge)) {
    const { extra, face } = contact(state, fork.link);
    return t(`左图角上多出的${colorName(pos, extra, t)}色朝 ${face}。这一转只带走了${ids[0]}，${ids[1]}没动。`,
      `On the left, the extra ${colorName(pos, extra, t)} sticker faced ${face}. That turn moved the ${ids[0]} away and left the ${ids[1]} behind.`);
  }
  return t(`右边的${ids[0]}又接上了${ids[1]}。左边落点不同，可以另找一条路。`,
    `The ${ids[0]} and ${ids[1]} meet on the right. The other landing needs a different continuation.`);
}

/** One camera for each pair of snapshots. Walk the two timelines in
 * lockstep without changing the cube the learner is about to turn. */
export function WhatIf(props: Props) {
  const { pos, from, to, move, fork } = props;
  const t = useT();
  const { suffix } = fork ?? props.proof;
  const ids = fork ? [fork.link.slot.corner, fork.link.edge] : props.proof.ids;
  const [step, setStep] = useState(fork ? 0 : suffix.length);
  const left = trace(from, suffix), right = trace(to, suffix);
  const a = left[step], b = right[step];
  const view = sharedView(a, b, ids);
  const focus = ids[0];
  const reason = fork ? outcome(pos, fork, left[suffix.length - 1], t) : difference(pos, props.proof, t);
  const turns = formatMoves(suffix.slice(0, step));
  const compare = fork
    ? joined(from, fork.link.slot, fork.link.edge)
      ? t(`${props.alternative} 也能接上。接着转 ${formatMoves(suffix)}，哪边会散开？`,
        `${props.alternative} also works. Which side will come apart after ${formatMoves(suffix)}?`)
      : t(`开头都能接上。再转 ${formatMoves(suffix)}，哪边还能多接住${pieceName(pos, fork.link.edge, t)}？`,
        `Both starts work. Which one can also pick up the ${pieceName(pos, fork.link.edge, t)} after ${formatMoves(suffix)}?`)
    : t('还没接着转，先看两种起点', 'Compare the two starts before continuing');
  return <div className="xc-what-if">
    <p className="xc-sync">{step ? t(`两边接着转 ${turns}`, `Both continue with ${turns}`) : compare}</p>
    <div className="xc-contrast" role="group" aria-label={fork ? compare : t('省掉这步会怎样？', 'What if we skip this turn?')}>
      {[a, b].map((state, i) => {
        const label = fork ? i ? move : props.alternative
          : i ? move ? t(`先转 ${move}`, `${move} first`) : t('先准备', 'Set up') : t('省掉这步', 'Skip it');
        const status = fork ? joined(state, fork.link.slot, fork.link.edge) ? t('相连', 'Joined') : t('分开', 'Apart')
          : landingLabel(pos, state, i ? a : b, focus, t);
        return <div key={i}>
          <Diagram pos={pos} state={state} pieces={ids} focus={focus} view={view} size={90} />
          <span><b>{label}</b>{status}</span>
        </div>;
      })}
    </div>
    <div className="xc-sequence" role="group" aria-label={t('两边同步转动', 'Step both routes together')}>
      <button type="button" data-xc-control="" aria-current={!step ? 'step' : undefined} onClick={() => setStep(0)}>{t('起点', 'Start')}</button>
      {suffix.map((m, i) => <button type="button" data-xc-control="" key={i}
        aria-current={step === i + 1 ? 'step' : undefined} onClick={() => setStep(i + 1)}>{MOVE_NAMES[m]}</button>)}
    </div>
    {step === suffix.length && (fork || props.explanation !== reason) && <p>{reason}</p>}
  </div>;
}
