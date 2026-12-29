'use client';

import { Check, Plus } from '@app-foundation/icons/lucide';
import { MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { joinHint } from './contactText';
import type { growElbow } from './elbow';
import { describeMove, colorName, pieceColors, pieceName, place, side } from './explain';
import type { safeDrops } from './coach';
import type { Position, State } from './geometry';

/** Ask for an edge, not a move string. Keep the ordinary move pad live
 * so that a different correct idea can be played without selecting it. */
export function Carry({ pos, now, puzzle, picked, pick, previous, direction, blocked, add, growth, growing, grow }: {
  pos: Position; now: State; puzzle: NonNullable<ReturnType<typeof safeDrops>>;
  picked?: number; pick: (id: number) => void; previous: number[]; direction?: number; blocked: boolean;
  add?: () => void; growth?: ReturnType<typeof growElbow>; growing: boolean; grow: () => void;
}) {
  const t = useT();
  const { info, picks, aligned } = puzzle;
  const name = (id: number) => pieceName(pos, id, t);
  const option = picks.find(p => p.id === picked);
  const route = option?.landing;
  const part = option && name(option.id);
  const goal = t(`角上多出的${colorName(pos, info.extra, t)}色朝 ${info.face}。别拆开这两块，已经做好的也要留下。`,
    `The extra ${colorName(pos, info.extra, t)} sticker faces ${info.face}. Keep the block and anything already solved.`);
  const spacing = aligned ? t('排好顺序的棱也别打乱。', ' Preserve the order of the cross edges too.') : '';
  const together = route?.safe ? picks.filter(p => p.landing?.safe && p.landing.turn === route.turn).length : 0;
  const join = growing && growth;
  const title = join ? t('再接第三块', 'Add a third piece') : together > 1 ? t(`一次送回 ${together} 条`, `Bring ${together} home together`)
    : route?.safe ? t(`怎么把${part}送回家？`, `How can the ${part} get home?`)
    : !option && previous.length > 1 ? t(`${previous.length} 条棱一起到家了！`, `${previous.length} edges came home together!`)
    : !option && previous.length ? t(`${name(previous[0])}到家了！`, `The ${name(previous[0])} is home!`)
    : t('哪条棱一转就到家？', 'Which edge is one turn away?');
  const text = join ? t(`让${part}留在原地，把连好的两块带过去。`,
    `Keep the ${part} still. Bring the two connected pieces over to it. `) + joinHint(pos, now, join.next, t)
    : !option ? goal + spacing : !route
    ? t(`${part}在${place(now, option.id, t)}。只转一面，还没法把两种颜色都对上。试试另一条。`,
      `The ${part} at the ${place(now, option.id, t)} needs more than one turn to match both colours. Try another edge.`)
    : route.split ? t(`能放好，但要转 ${info.face}，会把角带走。换一条能保住这两块的棱。`,
      `This works, but turning ${info.face} would take the corner away. Try an edge that keeps the block together.`)
    : route.lost !== undefined ? t(`能放好，可这样会带走已经到家的${name(route.lost)}。再找一条。`,
      `It can go home, but it would displace the solved ${name(route.lost)}. Find another edge.`)
    : route.slot ? t(`能放好，可这样会拆开${side(route.slot.name, t)}槽。试试另一条。`,
      `That works, but it would disturb the ${side(route.slot.name, t)} slot. Try another edge.`)
    : route.broken !== undefined ? t('这条能先放好，但会打乱底层的顺序。试试留到最后一起对齐。',
      'That would disturb the spacing on the bottom. Save these for one final turn.')
    : together > 1 ? t(`这 ${together} 条棱都只差同一次底层转动。让${part}对上中心，看看另外的棱。`,
      `All ${together} need the same bottom turn. Line the ${part} up and watch the other edges.`)
    : t(`选对了！从${place(now, option.id, t)}转到${place(route.after, option.id, t)}，让${colorName(pos, 'D', t)}色朝下。`,
      `Yes! Move it from the ${place(now, option.id, t)} to the ${place(route.after, option.id, t)} with ${colorName(pos, 'D', t)} facing down.`);
  return <div className="xc-body xc-practice xc-carry" aria-live="polite">
    <h2>{title}</h2>
    {previous.length > 0 && !option && <p className="xc-small">{t('再找一条能一转回家的棱。', 'Find another edge one turn from home.')}</p>}
    <p>{text}</p>
    {!join && <div className="xc-corners" role="group" aria-label={t('选择十字棱', 'Pick a cross edge')}>
      {picks.map(p => <button type="button" className="xc-quiet" key={p.id} aria-pressed={picked === p.id}
        aria-label={name(p.id)} onClick={() => pick(p.id)}>
        <CubeColorChip colors={pieceColors(pos, p.id)} title="" />
        {picked === p.id && p.landing?.safe && <Check size={16} />}
      </button>)}
    </div>}
    {growth && !join && <button type="button" className="xc-quiet xc-more-edge" onClick={grow}>
      <Plus size={16} />{t('先把角接过来', 'Catch the corner first')}
    </button>}
    {!join && add && <button type="button" className="xc-quiet xc-more-edge" onClick={add}>
      <Plus size={16} />{t('还能多带一条', 'Bring one more along')}
    </button>}
    {direction !== undefined && <p className="xc-tip"><strong>{MOVE_NAMES[direction]}</strong>{describeMove(direction, t)}</p>}
    {blocked && <p role="status" className="xc-notice">{t('这道题只转外层。', 'Use outer turns for this exercise.')}</p>}
  </div>;
}
