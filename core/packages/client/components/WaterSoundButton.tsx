'use client';

import { Volume2, VolumeX } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { useDropSound } from '@/hooks/useHomeBackgroundChoice';
import { Tooltip } from './Tooltip';

export default function WaterSoundButton() {
  const [enabled, toggle] = useDropSound('demo');
  const label = tr({ zh: '水滴声', en: 'Water drop sounds' });
  const Icon = enabled ? Volume2 : VolumeX;
  return <Tooltip content={label}>{tip =>
    <button {...tip} type="button" className="water-sound" aria-label={label} aria-pressed={enabled} onClick={() => toggle()}>
      <Icon size={18} aria-hidden />
    </button>}
  </Tooltip>;
}
