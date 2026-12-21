import { useEffect, useRef, useState } from 'react';
import { displayPllName } from '@cuberoot/shared/recon/alg-case-display';
import { VisualCube } from '@/components/VisualCube';
import { useT } from '@/hooks/useT';
import { visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import { closestPair, names, positions, type Comparison, type Pll } from './positions';
import ReviewPanel from './ReviewPanel';
import s from './Peek.module.css';

const scheme = visualCubeSchemeForOrientation('z2');
const examples = names.map(name => positions.find(p => p.name === name)!);

export default function PairPicker({ choose, exit }: { choose: (pair: Comparison) => void; exit: () => void }) {
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  const [first, setFirst] = useState<Pll>();
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  function pick(name: Pll) {
    if (!first || first === name) setFirst(first ? undefined : name);
    else choose(closestPair(first, name));
  }

  return <ReviewPanel exit={exit}>
    <div className={s.revisit}>
      <div className={s.toolbar}>
        <h2 ref={heading} tabIndex={-1}>{t('自选两种 PLL', 'Pick two PLLs')}</h2>
        <button type="button" className={`${s.buttonControl} ${s.copy}`} onClick={exit}>{t('回到练习', 'Back to practice')}</button>
      </div>
      <p role="status" className={s.note}>{first
        ? t(`已选 ${first}。再选一种与它对比，或再点一次取消。`, `${first} selected. Pick another to compare, or tap again to deselect.`)
        : t('点两种容易混淆的情况，看看前右两面最像时差在哪几格。', 'Pick two cases you mix up. See where their closest front and right views differ.')}</p>
      <div className={s.picker}>
        {examples.map(({ name, setup }) => <button className={s.buttonControl} key={name} type="button" aria-pressed={first === name}
          aria-label={displayPllName(name)} onClick={() => pick(name)}>
          <VisualCube local view="pll" size={68} loading="lazy" setup={setup} scheme={scheme} alt="" />
          {name}
        </button>)}
      </div>
    </div>
  </ReviewPanel>;
}
