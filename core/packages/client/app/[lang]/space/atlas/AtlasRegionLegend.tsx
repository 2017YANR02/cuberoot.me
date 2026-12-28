'use client';

import MoreToggle from '@/components/MoreToggle';
import { Glass } from '@cuberoot/app-ui/appearance';
import { trFor, useLang } from '@/i18n/tr';
import { atlasRegions, type AtlasRegionId } from './regions';

export function AtlasRegionLegend({ active }: { active?: AtlasRegionId }) {
  const t = trFor(useLang());
  const regions = atlasRegions.filter(region => region.kind === 'region');
  const scenes = atlasRegions.filter(region => region.kind === 'scene');
  const status = (value: NonNullable<(typeof scenes)[number]['status']>) => t({
    zh: value === 'complete' ? '已接入' : value === 'inProgress' ? '进行中' : '待复核',
    en: value === 'complete' ? 'Connected' : value === 'inProgress' ? 'In progress' : 'Review',
  });
  return <Glass className="atlas-region-legend" variant="regular" role="region"
    aria-label={t({ zh: '地图分区', en: 'Map regions' })}>
    <details open>
      <MoreToggle as="summary">{t({ zh: '地图分区', en: 'Map regions' })}</MoreToggle>
      <p className="atlas-region-heading">{t({ zh: '地理层级', en: 'Geographic levels' })}</p>
      <ul>
        {regions.map(region => <li key={region.id} data-active={region.id === active || undefined}>
          <span className="atlas-region-swatch" aria-hidden="true" />
          <span><strong>{t(region.label)}</strong><small>{t(region.detail)}</small></span>
        </li>)}
      </ul>
      <p className="atlas-region-heading">{t({ zh: '已接入真实场景', en: 'Connected real scenes' })}</p>
      <ul>
        {scenes.map(region => <li key={region.id} data-active={region.id === active || undefined}>
          <span className="atlas-region-swatch atlas-region-swatch-scene" aria-hidden="true" />
          <span><strong>{t(region.label)}</strong><small>{t(region.detail)}</small><small>{status(region.status ?? 'review')}</small></span>
        </li>)}
      </ul>
    </details>
  </Glass>;
}
