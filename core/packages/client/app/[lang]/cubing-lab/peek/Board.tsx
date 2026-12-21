import type { ReactNode, Ref } from 'react';
import { EyeOff, Lightbulb } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { trFor, useLang } from '@/i18n/tr';
import { CUBE_COLOR_NAMES, CUBE_FILL, CUBE_ON_FILL, type CubeFace } from '@/lib/cube-colors';
import { faces, frontRightSlots, slots, type Position, type Side, type SideRelation } from './positions';
import s from './Peek.module.css';

// Top view with yellow on U, green on F. Rotating the standard scheme by
// z2 swaps left and right. F1 is the left sticker on F viewed head-on.
const palette: Record<Side, CubeFace> = { F: 'F', R: 'L', B: 'B', L: 'R' };
const grid = [[5, 2], [5, 3], [5, 4], [4, 5], [3, 5], [2, 5], [1, 4], [1, 3], [1, 2], [2, 1], [3, 1], [4, 1]];
export const coordinate = (i: number) => faces[Math.floor(i / 3)] + (i % 3 + 1);
export function stickerStyle(side: Side) {
  const face = palette[side];
  return { backgroundColor: CUBE_FILL[face], color: CUBE_ON_FILL[face] };
}
export function useSideName() {
  const translate = trFor(useLang());
  return (side: Side) => translate(CUBE_COLOR_NAMES[palette[side]]);
}
export function useRelationName() {
  const t = useT();
  return (relation: SideRelation) => relation === 'same' ? t('同色', 'matching colors')
    : relation === 'opposite' ? t('对色', 'opposite colors') : t('邻色', 'adjacent colors');
}

type Props = {
  boardRef?: Ref<HTMLDivElement>; children: ReactNode;
  position: Position; frontRight: boolean; visible: number[];
  highlights?: number[]; extra?: number[]; hint?: number;
  onReveal?: (i: number) => void; onCover?: (i: number) => void; covered?: number | null;
  comparison?: { changes: number[]; selected: number | null; toggle: (i: number) => void };
};

export default function Board({ position, frontRight, visible, children, boardRef, highlights,
  hint, extra, onReveal, onCover, covered, comparison }: Props) {
  const t = useT();
  const color = useSideName();
  const available = frontRight ? frontRightSlots : slots;
  const description = frontRight ? t('只看前右两面，前面在下方', 'Front and right only, front at the bottom')
    : t('顶层俯视图，前面在下方', 'Top view, front at the bottom');
  return <div className={s.board} ref={boardRef} role="group"
    aria-label={comparison ? `${position.name} ${description}` : description}>
    <div className={s.center} aria-live="polite" aria-atomic="true">
      {faces.slice(0, available.length / 3).map(side => (
        <span key={side} className={s.face} data-face={side} aria-hidden="true"
          style={stickerStyle(side)}>{side}</span>
      ))}
      {children}
    </div>
    {slots.map(i => {
      const cell = { gridRow: grid[i][0], gridColumn: grid[i][1] };
      if (!available.includes(i)) return <span key={i} style={cell} className={s.covered} aria-hidden="true">
        {i % 3 === 1 && <EyeOff size={17} />}
      </span>;
      const accent = highlights?.includes(i);
      const canCover = !!onCover && accent;
      const open = visible.includes(i);
      const side = position.stickers[i];
      const suggested = hint === i;
      const added = extra?.includes(i);
      const label = covered === i ? t('恢复这一格', 'Restore sticker') : open ? color(side)
        : !onReveal ? t('未使用', 'Unused') : suggested ? t('建议先看', 'Recommended') : t('揭开', 'Reveal');
      const compare = comparison && comparison.changes.length > 1 && comparison.changes.includes(i);
      const action = compare ? comparison.toggle : canCover ? onCover : open ? undefined : onReveal;
      const detail = canCover && open ? t(' 盖住这一格', ' Cover sticker')
        : added ? comparison ? t(' 对照格', ' reference sticker') : t(' 补充线索', ' missing clue')
        : accent ? t(' 已标出', ' highlighted') : '';
      return (
        <button type="button" key={i} className={`${s.buttonControl} ${s.sticker}`}
          data-hint={suggested || undefined}
          data-dim={!!highlights && !accent || undefined}
          data-extra={added || undefined}
          data-compare={compare || undefined}
          aria-label={`${coordinate(i)} ${label}${detail}${compare ? t(' 对比这格', ' Compare sticker') : ''}${comparison ? ' ' + position.name : ''}`}
          aria-pressed={compare ? comparison.selected === i : canCover ? covered === i : undefined}
          aria-disabled={!action} tabIndex={action ? 0 : -1} onClick={action && (() => action(i))}
          style={open ? { ...cell, ...stickerStyle(side) } : cell}>
          {open ? <span>{color(side)}{comparison && accent && <small>{coordinate(i)}</small>}</span>
            : suggested ? <Lightbulb size={21} aria-hidden /> : coordinate(i)}
        </button>
      );
    })}
  </div>;
}
