import type { ComponentProps } from 'react';
import { SolveRange as SharedSolveRange } from '@cuberoot/timer-ui/video/review';
import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';

export function SolveRange(props: Omit<ComponentProps<typeof SharedSolveRange>, 't'>) {
  return <SharedSolveRange {...props} t={useT()} />;
}

export function ReviewRecoveryOptions({ scramble, enabled, onChange }: {
  scramble: string; enabled: boolean; onChange: (enabled: boolean) => void;
}) {
  const t = useT();
  const given = !!scramble.trim();
  return <>
    <BoolToggle label={t('跳过问题帧（实验）', 'Skip problem frames (experimental)')}
      value={enabled && !given} disabled={given} onChange={onChange} />
    {(given || enabled) && <p className="video-recon-muted">
      {given
        ? t('已填写打乱，直接使用原片复盘。', 'With a scramble, reconstruction uses the original video directly.')
        : t('倒推失败时，跳过连续无法确认的画面重算，再用原片逐帧复核。', 'If inference fails, retry without consecutive unconfirmed frames, then verify against the original video.')}
    </p>}
  </>;
}
