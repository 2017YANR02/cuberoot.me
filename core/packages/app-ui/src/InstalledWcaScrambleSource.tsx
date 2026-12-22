import { useEffect, useState } from 'react';
import { TimerWcaScrambleSource, type TimerWcaScrambleSourceProps } from '@cuberoot/timer-ui';
import { displayMobileWcaCompetitionName, loadMobileWcaSource } from './data/wca-source-adapter';

type Props = Omit<TimerWcaScrambleSourceProps, 'country'> & {
  competitionId: string;
  language: 'en' | 'zh';
};

/** Solo and local multiplayer share the same lightweight source lookup. */
export function InstalledWcaScrambleSource({ competitionId, competitionName, language, ...props }: Props) {
  const [resolved, setResolved] = useState<Awaited<ReturnType<typeof loadMobileWcaSource>> & {
    language: Props['language'];
    canonicalName: string;
  }>();
  useEffect(() => {
    let active = true;
    void loadMobileWcaSource(competitionId, competitionName, language).then(source => {
      if (active) setResolved({ ...source, language, canonicalName: competitionName });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [competitionId, competitionName, language]);

  const current = resolved?.id === competitionId && resolved.language === language
    && resolved.canonicalName === competitionName ? resolved : undefined;
  return <TimerWcaScrambleSource
    {...props}
    competitionName={current?.selectedDisplayName ?? displayMobileWcaCompetitionName(competitionId, competitionName, language)}
    country={current?.country}
  />;
}
