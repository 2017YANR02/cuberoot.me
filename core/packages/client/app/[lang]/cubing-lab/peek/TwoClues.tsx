import { Fragment, useId, useState } from 'react';
import { ChevronDown } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { coordinate, stickerStyle, useRelationName, useSideName } from './Board';
import { sharedClues } from './judgment';
import type { compareSticker, Comparison, Side, SideRelation } from './positions';
import s from './Peek.module.css';

type Reference = NonNullable<ReturnType<typeof compareSticker>>;

export default function TwoClues({ target, other, focus, reference, visible }: Comparison & {
  focus: number; reference: Reference; visible: number[];
}) {
  const t = useT();
  const color = useSideName();
  const relation = useRelationName();
  const [open, setOpen] = useState<SideRelation | null>(null);
  const id = useId();
  // Name the physical stickers as seen from above. On a narrow screen the
  // two small diagrams only have room for a single color initial per cell.
  const locations = [
    t('前面靠左', 'front by L'), t('前面中间', 'front middle'), t('前面靠右', 'front by R'),
    t('右面靠前', 'right by F'), t('右面中间', 'right middle'), t('右面靠后', 'right by B'),
    t('后面靠右', 'back by R'), t('后面中间', 'back middle'), t('后面靠左', 'back by L'),
    t('左面靠后', 'left by B'), t('左面中间', 'left middle'), t('左面靠前', 'left by F'),
  ];
  const describe = (i: number) => t(`${coordinate(i)}（${locations[i]}）`, `${coordinate(i)} (${locations[i]})`);
  const key = coordinate(focus), anchor = coordinate(reference.j);
  const a = target.name, b = other.name;
  const left = relation(reference.left), right = relation(reference.right);
  const rows = reference.outcomes.map(item => ({
    ...item,
    proof: item.cases.length === 2 && sharedClues(target, other, focus, reference.j, item.relation, visible),
  }));
  const proof = rows.find(row => row.relation === open)?.proof;

  function possibilities(name: string, variants: Side[][]) {
    return <div className={s.possibilities}>
      <strong>{name}</strong>
      <div>
        {variants.map((group, n) => <span key={group.join('')} className={s.pattern}>
          {n > 0 && t('或', 'or')}
          {group.map((side, i) => <Fragment key={i}>
            {i > 0 && ' → '}
            <span style={stickerStyle(side)}>{color(side)}</span>
          </Fragment>)}
        </span>)}
      </div>
    </div>;
  }

  return <div>
    <p className={s.explanation} aria-live="polite">{t(
      `把 ${describe(focus)}和虚线框里的 ${describe(reference.j)}对比。左图 ${a} 是${left}，右图 ${b} 是${right}。`,
      `Compare ${describe(focus)} with the outlined ${describe(reference.j)}. This ${a} has ${left} and this ${b} has ${right}.`)}</p>
    <p className={s.note}>{t(
      `只比较 ${a} 和 ${b} 时，换角度后再看这两格`,
      `What these two stickers tell you at any angle, for ${a} and ${b} only`)}</p>
    <dl className={s.outcomes}>
      {rows.map(item => <div key={item.relation}>
        <dt>{relation(item.relation)}</dt>
        <dd>{item.proof ? <button className={`${s.buttonControl} ${s.copy}`} type="button" aria-expanded={open === item.relation}
          aria-controls={id} aria-label={t(`两种都可能，${relation(item.relation)}的例子`, `Either case, example with ${relation(item.relation)}`)}
          onClick={() => setOpen(open === item.relation ? null : item.relation)}>
          {t('两种都可能', 'Either case')} <ChevronDown size={14} aria-hidden />
        </button> : item.cases.length === 2 ? t('两种都可能', 'Either case')
          : item.cases[0] ?? t('两种都不符', 'Neither case')}</dd>
      </div>)}
    </dl>
    <div id={id} aria-live="polite">
      {proof && <div className={s.example}>
        <p className={s.note}>{t(
          `例如 ${key} 是${color(proof.example.stickers[focus])}、${anchor} 是${color(proof.example.stickers[reference.j])}，两种都符合。再看 ${proof.extra.map(describe).join(' → ')}就能分清。`,
          `For example, both fit ${color(proof.example.stickers[focus])} at ${key} and ${color(proof.example.stickers[reference.j])} at ${anchor}. Check ${proof.extra.map(describe).join(' → ')} to tell them apart.`)}</p>
        {possibilities(a, proof.left)}
        {possibilities(b, proof.right)}
      </div>}
    </div>
  </div>;
}
