import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { TimerMoviePlayer } from '../../video-recon/TimerMoviePlayer';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import type { TimerReplay as ReplayClip } from '@/lib/video-recon/engine/timer-replay';

const TimerReplay = dynamic(() => import('../../video-recon/TimerReplay').then(module => module.TimerReplay), { ssr: false });
const ignorePosition = () => {};

export default function CameraSourceReplay({ clip, movie }: { clip?: ReplayClip; movie?: File }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  if (!movie && (!clip?.reconstruction || clip.missingImages === clip.frames.length)) return null;
  return <details data-no-timer onToggle={event => setOpen(event.currentTarget.open)}>
    <MoreToggle as="summary">{t('查看相机画面', 'View camera footage')}</MoreToggle>
    {open && movie && <TimerMoviePlayer file={movie} playerRef={player} onPosition={ignorePosition} start={0} autoPlay={false} />}
    {open && !movie && clip?.reconstruction && <TimerReplay clip={clip} reconstruction={clip.reconstruction} onPosition={ignorePosition} sourceOnly />}
  </details>;
}
