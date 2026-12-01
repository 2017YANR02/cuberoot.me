import './review-notation-controls.css';
import type { ComponentType, AnchorHTMLAttributes } from 'react';
import { ExternalLink } from 'lucide-react';
import CubeOrientationSelect from '../CubeOrientationSelect';
import { CompactSelect } from '../CompactSelect';

type Language = 'zh' | 'en';
export type CrossMode = 'original' | 'rewrite' | 'single';

export function ReviewCrossControl({ language, value, onChange, rewrite, single }: {
  language: Language; value: CrossMode; onChange(mode: CrossMode): void; rewrite: boolean; single: boolean;
}) {
  const items = [
    {value: 'original' as const, label: {zh: '原始', en: 'Original'}[language]},
    {value: 'rewrite' as const, label: {zh: '改写', en: 'Equivalent rewrite'}[language], disabled: !rewrite},
    {value: 'single' as const, label: {zh: '单层', en: 'Single-layer notation'}[language], disabled: !single},
  ];
  return <CompactSelect<CrossMode> ariaLabel={{zh: '十字记法', en: 'Cross notation'}[language]}
    value={value} showArrow={false} keyboardListNavigation unstyledTrigger triggerClassName="recon-annotation-badge"
    items={items} label={items.find(item => item.value === value)?.label} onChange={onChange} />;
}

export function ReviewOpeningControl({ language, value, colors, onChange, onRotate }: {
  language: Language; value: string; colors?: string; onChange(value: string): void; onRotate(): void;
}) {
  return <span className="video-recon-grip-controls">
    <CubeOrientationSelect value={value} triggerColors={colors} variant="plain" layout="grid"
      localize={labels => labels[language]} ariaLabel={{zh: '起手朝向', en: 'Opening orientation'}[language]} onChange={onChange} />
    <button type="button" className="recon-annotation-badge" aria-label={{zh: '转体 90°（y）', en: 'Rotate 90° (y)'}[language]}
      onClick={onRotate}>y</button>
  </span>;
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
export function ReviewEditorLink({ language, href, Link = 'a' }: {language: Language; href: string; Link?: ComponentType<LinkProps> | 'a'}) {
  return <Link className="btn-secondary" href={href} target="_blank" rel="noopener noreferrer">
    <ExternalLink size={15} aria-hidden />{{zh: '在复盘中编辑', en: 'Edit in Reconstruction'}[language]}
  </Link>;
}
