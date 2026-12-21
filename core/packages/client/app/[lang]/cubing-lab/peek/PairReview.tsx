import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RotateCw } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import Solution from './AngleSolution';
import Board, { coordinate, useSideName } from './Board';
import TwoClues from './TwoClues';
import { compareSticker, frontRightSlots, slots, type Comparison } from './positions';
import ReviewPanel from './ReviewPanel';
import s from './Peek.module.css';

export default function PairReview({ pair: { target, other }, source, frontRight, exit, practice, children }: {
  pair: Comparison; source: 'picked' | 'trainer' | 'stale' | 'saved'; frontRight: boolean;
  exit: () => void; practice: (twoSides: boolean) => void; children?: ReactNode;
}) {
  const t = useT();
  const color = useSideName();
  const [twoSides, setTwoSides] = useState(source === 'trainer' || source === 'picked' || frontRight);
  const [selected, select] = useState<number | null>(null);
  const toggle = (index: number) => select(selected === index ? null : index);
  const visible = twoSides ? frontRightSlots : slots;
  const changes = visible.filter(i => target.stickers[i] !== other.stickers[i]);
  const focus = changes.length === 1 ? changes[0] : selected;
  const reference = focus === null ? null : compareSticker(target, other, focus, visible);
  const highlighted = focus === null ? changes : reference ? [focus, reference.j] : [focus];
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return <ReviewPanel exit={exit}>
    <div className={s.revisit}>
      <div className={s.toolbar}>
        <h2 tabIndex={-1} ref={heading}>{source === 'picked' ? t('最像的角度', 'Closest angles')
          : source === 'trainer' ? t('回看识别题', 'Original recognition angle')
          : source === 'stale' ? t('打开时的角度', 'Angles when opened') : t('已保留的角度', 'Saved angles')}</h2>
        <button className={`${s.buttonControl} ${s.copy}`} type="button" onClick={exit}>{t('回到练习', 'Back to practice')}</button>
      </div>
      <p className={s.explanation} role="status">{source === 'picked' ? t(
        `在 ${target.name} 和 ${other.name} 的所有角度中，这两张图的前右两面差异最少。黄顶绿前。`,
        `These views of ${target.name} and ${other.name} differ in the fewest front and right stickers. Yellow up, green front.`)
        : source === 'trainer' ? t(`左图是识别题的 ${target.name}，右图是前右两面最像它的 ${other.name}。两图都按黄顶绿前显示。`,
          `The original ${target.name} is on the left. On the right is a ${other.name} with the closest front and right faces. Both use yellow up and green front.`)
        : source === 'stale' ? t('另一页已更换或清空这组对比。下方仍显示打开时的角度，黄顶绿前。',
          'Another tab changed or cleared this pair. These are the original views with yellow up and green front.')
        : t('两图都是上次保留的角度。黄顶绿前，前面在下方。',
          'Both angles are shown as saved. Yellow on top, green front at the bottom.')}</p>
      <div className={s.twins}>
        {[target, other].map(position => <Board key={position.name} position={position}
          frontRight={twoSides} visible={visible} highlights={highlighted} extra={reference ? [reference.j] : undefined}
          comparison={{ changes, selected, toggle }}>
          <strong>{position.name}</strong>
        </Board>)}
      </div>
      <div className={s.toolbar}>
        <span aria-live="polite">{changes.length === 1 ? t(
          `只有 ${coordinate(changes[0])} 不同，左图是${color(target.stickers[changes[0]])}，右图是${color(other.stickers[changes[0]])}。`,
          `Only ${coordinate(changes[0])} differs. Left is ${color(target.stickers[changes[0]])}, right is ${color(other.stickers[changes[0]])}.`)
          : t(`有 ${changes.length} 格不同，点色块或坐标细看。`, `${changes.length} stickers differ. Tap a sticker or coordinate to compare.`)}</span>
        <BoolToggle value={twoSides} onChange={on => { select(null); setTwoSides(on); }}
          label={t('只看前右两面', 'Front and right only')} />
      </div>
      {changes.length > 1 && <div className={s.changes}>
        {changes.map(i => <button className={s.buttonControl} type="button" key={i} aria-pressed={selected === i}
          onClick={() => toggle(i)}>
          {coordinate(i)} {color(target.stickers[i])} → {color(other.stickers[i])}
        </button>)}
      </div>}
      {focus !== null && reference && <TwoClues key={`${twoSides}-${focus}`} focus={focus} reference={reference}
        target={target} other={other} visible={visible} />}
      <div className={s.actions}>
        <button type="button" className={`${s.buttonControl} btn-primary`} onClick={() => practice(twoSides)}>
          <RotateCw size={16} aria-hidden />{t('换角度复练', 'Retry from a new angle')}
        </button>
        {children}
      </div>
      <Solution current={target} />
      <Solution current={other} />
    </div>
  </ReviewPanel>;
}
