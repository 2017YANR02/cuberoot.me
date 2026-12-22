import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import type { HandStatus } from '@/lib/video-recon/engine/hand-skeleton';

export function HandSkeletonToggle({ status, onChange, disabled }: {
  status: HandStatus;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const label = t('手指骨架', 'Hand skeleton');
  const active = status === 'ready' || typeof status === 'number';
  return <>
    <BoolToggle value={active} onChange={onChange} disabled={disabled} ariaLabel={label}
      label={<span className="video-hand-label">{label}
        {typeof status === 'number' && <small>{status}%</small>}
      </span>} />
    {status === 'error' && <span role="alert" className="video-recon-muted">
      {t('手指识别失败，请重新开启或更换视频。', 'Hand tracking failed. Turn it on again or try another video.')}
    </span>}
  </>;
}
