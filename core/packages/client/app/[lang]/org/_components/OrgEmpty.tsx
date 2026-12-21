'use client';

import { OrgGlyph, type OrgGlyphName } from '@/components/platform/OrgGlyph';
import { useT } from '@/hooks/useT';
import './org-creation.css';

export default function OrgEmpty({ icon, title, detail, onReset }: {
  icon: OrgGlyphName;
  title: string;
  detail?: string;
  onReset?: () => void;
}) {
  const t = useT();

  return <div className="org-list-empty">
    <OrgGlyph name={icon} size={56} />
    <div role="status">
      <strong>{title}</strong>
      {detail && <p>{detail}</p>}
    </div>
    {onReset && <button type="button" className="btn-secondary" onClick={onReset}>
      {t('清除筛选', 'Clear filters')}
    </button>}
  </div>;
}
