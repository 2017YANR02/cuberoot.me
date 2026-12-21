import type { ReactNode, Ref } from 'react';
import { EyeOff, Lightbulb } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { trFor, useLang } from '@/i18n/tr';
import { CUBE_COLOR_NAMES, CUBE_FILL, CUBE_ON_FILL, type CubeFace } from '@/lib/cube-colors';
import { faces, frontRightSlots, slots, type Position, type Side } from './positions';
import s from './Peek.module.css';

// Top view with yellow on U, green on F. Rotating the standard scheme by
// z2 swaps left and right. F1 is the left sticker on F viewed head-on.
const palette: Record<Side, CubeFace> = { F: 'F', R: 'L', B: 'B', L: 'R' };
const grid = [[5, 2], [5, 3], [5, 4], [4, 5], [3, 5], [2, 5], [1, 4], [1, 3], [1, 2], [2, 1], [3, 1], [4, 1]];
export const coordinate = (i: number) => faces[Math.floor(i / 3)] + (i % 3 + 1);
export function useSideName() {
  const translate = trFor(useLang());
  return (side: Side) => translate(CUBE_COLOR_NAMES[palette[side]]);
}

type Props = {
  boardRef?: Ref<HTMLDivElement>; children: ReactNode;
  position: Position; frontRight: boolean; visible: number[];
  highlights?: number[]; extra?: number[]; hint?: number;
  onReveal?: (i: number) => void; onCover?: (i: number) => void; covered?: number | null;
};

export default function Board({ position, frontRight, visible, children, boardRef, highlights,
  hint, extra, onReveal, onCover, covered }: Props) {
  const t = useT();
  const color = useSideName();
  const available = frontRight ? frontRightSlots : slots;
  return <div className={s.board} ref={boardRef} role="group"
    aria-label={frontRight ? t('只看前右两面，前面在下方', 'Front and right only, front at the bottom')
      : t('顶层俯视图，前面在下方', 'Top view, front at the bottom')}>
    <div className={s.center} aria-live="polite" aria-atomic="true">
      {faces.slice(0, available.length / 3).map(side => (
        <span key={side} className={s.face} data-face={side} aria-hidden="true"
          style={{ backgroundColor: CUBE_FILL[palette[side]], color: CUBE_ON_FILL[palette[side]] }}>{side}</span>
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
      const face = palette[side];
      const suggested = hint === i;
      const added = extra?.includes(i);
      const label = covered === i ? t('恢复这一格', 'Restore sticker') : open ? color(side)
        : !onReveal ? t('未使用', 'Unused') : suggested ? t('建议先看', 'Recommended') : t('揭开', 'Reveal');
      const action = canCover ? onCover : open ? undefined : onReveal;
      return (
        <button type="button" key={i} className={s.sticker}
          data-hint={suggested || undefined}
          data-dim={!!highlights && !accent || undefined}
          data-extra={added || undefined}
          aria-label={`${coordinate(i)} ${label}${canCover && open ? t(' 盖住这一格', ' Cover sticker')
            : added ? t(' 补充线索', ' missing clue') : accent ? t(' 已标出', ' highlighted') : ''}`}
          aria-pressed={canCover ? covered === i : undefined}
          aria-disabled={!action} tabIndex={action ? 0 : -1} onClick={action && (() => action(i))}
          style={{
            ...cell,
            backgroundColor: open ? CUBE_FILL[face] : undefined,
            color: open ? CUBE_ON_FILL[face] : undefined,
          }}>
          {open ? color(side) : suggested ? <Lightbulb size={21} aria-hidden /> : coordinate(i)}
        </button>
      );
    })}
  </div>;
}
