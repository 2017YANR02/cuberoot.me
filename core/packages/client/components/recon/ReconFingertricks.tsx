'use client';

import { useMemo, type ComponentProps } from 'react';
import { invertAlg } from '@cuberoot/shared/recon/cube3';
import { resolveStageMaskFn } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import { useT } from '@/hooks/useT';
import { Stage } from '@/app/[lang]/sim/fingertricks/Stage';
import { resolvePlans } from '@/app/[lang]/sim/fingertricks/plans';
import { at } from '@/app/[lang]/sim/fingertricks/sequence';
import { colorSide, label } from '@/app/[lang]/sim/fingertricks/labels';
import '@/app/[lang]/sim/fingertricks/fingertricks.css';

type Props = Pick<ComponentProps<typeof Stage>, 'position' | 'playbackRun' | 'onAdvance' | 'onReady' | 'hint' | 'mask'> & {
  alg: string;
  scramble: string;
  anchorAtEnd?: boolean;
  playing: boolean;
  stage: string;
  orientation: string;
};

export default function ReconFingertricks({ alg, scramble, anchorAtEnd, playing, stage, orientation, mask, ...controls }: Props) {
  const t = useT();
  const plan = useMemo(() => {
    const result = resolvePlans(alg, { L: 'auto', R: 'auto' }, {});
    if (typeof result === 'string' || result.moves.length !== alg.split(' ').length) return null;
    return result.plans[0];
  }, [alg]);
  const initialAlg = useMemo(() => anchorAtEnd ? scramble + ' ' + invertAlg(alg) : scramble,
    [scramble, anchorAtEnd, alg]);
  const stickers = useMemo(() => mask === undefined ? resolveStageMaskFn(3, stage, orientation) : mask,
    [mask, stage, orientation]);
  if (!plan) return <div role="status" className="ft-loading">
    {t('这条解法暂不支持指法演示，请关闭指法继续复盘。', 'Finger tricks unavailable for this solution. Turn them off to continue.')}
  </div>;
  const { step } = at(plan, controls.position);
  return <div className="recon-fingertricks">
    <Stage {...controls} plan={plan} initialAlg={initialAlg} speed={playing ? 1 : 0} mask={stickers} />
    <div className="ft-readout" data-side={colorSide(step)}>
      <strong>{step.notation}</strong><span>{label(step, t)}</span>
    </div>
  </div>;
}
