'use client';

import type { CaptureGroup } from '@cuberoot/shared/timing-review';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';

/**
 * Shared screenshot group switcher (video screenshots vs full-page screenshots)
 * reused across Editor, PublicReports, and PhotoSharing so only one pair shows at a time.
 */
export default function CaptureSelect({
  value,
  hasFrames,
  hasPages,
  onChange,
}: {
  value: CaptureGroup;
  hasFrames: boolean;
  hasPages: boolean;
  onChange: (next: CaptureGroup) => void;
}) {
  const t = useT();
  const active: CaptureGroup = value === 'pages' && hasPages ? 'pages' : hasFrames ? 'frames' : 'pages';
  const label = active === 'frames' ? t('视频截图', 'Video screenshots') : t('屏幕截图', 'Screenshots');
  if (hasFrames && hasPages) {
    return (
      <div className="trv-bar trv-capture-bar">
        <CompactSelect
          className="trv-capture-select"
          showArrow
          ariaLabel={t('截图类型', 'Screenshot type')}
          label={label}
          value={active}
          items={[
            { value: 'frames', label: t('视频截图', 'Video screenshots') },
            { value: 'pages', label: t('屏幕截图', 'Screenshots') },
          ]}
          onChange={onChange}
        />
      </div>
    );
  }
  return <div className="trv-bar trv-capture-bar"><strong>{label}</strong></div>;
}
