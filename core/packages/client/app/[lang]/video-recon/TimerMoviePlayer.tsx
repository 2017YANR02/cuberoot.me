import type { ComponentProps } from 'react';
import { TimerMoviePlayer as SharedMoviePlayer } from '@cuberoot/timer-ui/video/movie-player';
import { useT } from '@/hooks/useT';

export function TimerMoviePlayer(props: Omit<ComponentProps<typeof SharedMoviePlayer>, 'label'>) {
  const t = useT();
  return <SharedMoviePlayer {...props} label={t('录像回放', 'Recording playback')} />;
}
