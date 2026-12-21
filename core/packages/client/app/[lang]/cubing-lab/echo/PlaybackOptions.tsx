import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import c from '../controls.module.css';
import s from './Echo.module.css';

export type PlaybackOptionsProps = {
  speed: number; setSpeed: (speed: number) => void;
  sound: boolean; setSound: (sound: boolean) => void;
};

export default function PlaybackOptions({ speed, setSpeed, sound, setSound, busy }: PlaybackOptionsProps & { busy: boolean }) {
  const t = useT();
  return <div className={c.actions}>
    <select aria-label={t('播放速度', 'Playback speed')} className={s.select} disabled={busy}
      value={speed} onChange={e => setSpeed(Number(e.target.value))}>
      {[0.5,0.75,1,1.25,1.5].map(n => <option key={n} value={n}>{n}×</option>)}
    </select>
    <BoolToggle label={t('节拍音', 'Sound')} disabled={busy} value={sound} onChange={setSound} />
  </div>;
}
