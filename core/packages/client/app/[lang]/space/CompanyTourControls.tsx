import { useTourControls } from '@app-foundation/space-viewer/controls';
import { Footprints, Pause, Play, RotateCcw, Volume2, VolumeX, X } from '@app-foundation/icons/lucide';
import { GlassButton, GlassSlider } from '@cuberoot/app-ui/appearance';
import { tr } from '@/i18n/tr';
import type { CompanyTour } from './space-company-tour';
import type { SoundSettings } from './space-travel-audio';

export function CompanyTourControls({ tour, exit, sound, changeSound }: {
  tour: CompanyTour; exit: (walk: boolean) => void;
  sound: SoundSettings; changeSound: (next: SoundSettings) => void;
}) {
  const { speed, playing, ended, elapsed, duration, toggle: play, seek, changeSpeed, timeline } = useTourControls(tour);
  const label = ended ? tr({ zh: '重新导览', en: 'Replay tour' }) : playing
    ? tr({ zh: '暂停导览', en: 'Pause tour' }) : tr({ zh: '继续导览', en: 'Resume tour' });
  const walk = tr({ zh: '从这里步行', en: 'Walk from here' });
  const close = tr({ zh: '退出导览', en: 'Exit tour' });
  const muted = !sound.enabled || tour.awaitingGesture;
  const toggle = muted ? tr({ zh: '开启导览声音', en: 'Enable tour sound' }) : tr({ zh: '静音', en: 'Mute tour sound' });
  return <div className="space-travel-choices space-company-tour" role="group" aria-label={tr({ zh: '公司导览', en: 'Office tour' })}>
    <GlassButton className="touch-target" size="lg" aria-label={label} title={label} onClick={play}
      icon={ended ? <RotateCcw/> : playing ? <Pause/> : <Play/>}/>
    <div className="space-company-timeline">
      <span aria-hidden="true">{elapsed}</span>
      <GlassSlider {...timeline} onValueChange={seek}
        aria-label={tr({ zh: '导览进度', en: 'Tour progress' })}/>
      <span aria-hidden="true">{duration}</span>
    </div>
    <GlassButton className="touch-target space-tour-audio" size="lg" aria-label={toggle} title={toggle}
      icon={muted ? <VolumeX/> : <Volume2/>} onClick={() => {
        tour.acceptGesture();
        changeSound({ ...sound, enabled: muted });
      }}/>
    <GlassButton className="touch-target" size="lg" aria-label={tr({ zh: `导览速度 ${speed} 倍`, en: `Tour speed ${speed}×` })}
      onClick={changeSpeed}>{speed}×</GlassButton>
    <GlassButton className="touch-target" size="lg" aria-label={walk} title={walk}
      icon={<Footprints/>} onClick={() => exit(true)}><span>{walk}</span></GlassButton>
    <GlassButton className="touch-target" size="lg" aria-label={close} title={close}
      icon={<X/>} onClick={() => exit(false)}/>
  </div>;
}
