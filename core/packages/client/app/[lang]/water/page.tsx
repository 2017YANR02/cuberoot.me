'use client';

import { useState } from 'react';
import { Pause, Play } from '@app-foundation/icons/lucide';
import { SceneCanvas } from '@/components/HomeBackground';
import PageBackLink from '@/components/PageBackLink';
import { Tooltip } from '@/components/Tooltip';
import WaterSoundButton from '@/components/WaterSoundButton';
import { useMediaQuery } from '@/hooks/useIsMobile';
import { tr } from '@/i18n/tr';
import './water.css';

export default function WaterPage() {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [manualPause, setPaused] = useState<boolean>();
  const paused = manualPause ?? reduced;
  const label = tr(paused ? { zh: '播放', en: 'Play' } : { zh: '暂停', en: 'Pause' });
  const Icon = paused ? Play : Pause;
  return <main className="water-view" aria-label={tr({ zh: '水波双源干涉', en: 'Two-source water wave interference' })}>
    <SceneCanvas scene="tide" demo paused={paused} />
    <div className="water-controls">
      <PageBackLink label={tr({ zh: '返回', en: 'Back' })} />
      <WaterSoundButton />
      <Tooltip content={label}>{tip =>
        <button {...tip} type="button" aria-label={label} onClick={() => setPaused(!paused)}>
          <Icon size={18} aria-hidden />
        </button>}
      </Tooltip>
    </div>
  </main>;
}
