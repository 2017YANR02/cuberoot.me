import type { FactorySurface } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { tr } from '@/i18n/tr';
import { localized } from './events';
import type { Pair } from './wca-types';

// These are estimated model pigments. Never infer an unobserved core color
// from the adjacent shell, center well or magnetic inserts.
export function MaterialColors({ surface }: { surface?: FactorySurface }) {
  if (!surface) return null;
  const swatch = (label: Pair, tint?: number, clear?: boolean) => {
    if (tint == null && !clear) return null;
    const hex = tint == null ? undefined : '#' + tint.toString(16).padStart(6, '0').toUpperCase();
    const part = tr(localized(label));
    const title = hex && tr({ zh: part + '模拟色 ' + hex, en: part + ' simulated color ' + hex });
    return <span title={title} style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
      {clear ? tr({ zh: '透明' + part, en: 'Clear ' + part.toLowerCase() }) : part}
      {hex && <span role="img" aria-label={title} style={{
        width: '1.25em', height: '1em', borderRadius: 3,
        backgroundColor: hex,
        ...(clear && {
          backgroundImage: 'linear-gradient(132deg, transparent 25%, #fff9 35%, transparent 51%), repeating-conic-gradient(#20263222 0 25%, #ffffff33 0 50%)',
          backgroundSize: '100% 100%, .65em .65em',
        }),
        boxShadow: 'inset 0 0 0 1px color-mix(in srgb, currentColor 36%, transparent)',
      }} />}
    </span>;
  };
  return <>
    {surface.faceClear && <span>{tr({ zh: '透光面片', en: 'Translucent faceplates' })}</span>}
    {swatch((surface.form === 'sticker' && !surface.stickerKit) || surface.form === 'paint'
      ? ['底色', 'Base'] : ['内件', 'Body'], surface.frame, surface.frameClear)}
    {swatch(surface.shaft != null ? ['球壳', 'Ball shell'] : ['轴心', 'Core'], surface.core, surface.coreClear)}
    {surface.shaft === 'faces'
      ? <span>{tr({ zh: '六色轴杆', en: 'Face-colored shafts' })}</span>
      : swatch(['轴杆', 'Shafts'], surface.shaft, surface.shaftClear)}
  </>;
}
